const test = require('node:test');
const assert = require('node:assert/strict');
const { callCompatibleProvider } = require('../server');

test('OpenAI adapter uses Responses API and extracts structured output without a real API call', async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  const previousFetch = global.fetch;
  let request;
  process.env.OPENAI_API_KEY = 'test-only-api-key';
  process.env.OPENAI_MODEL = 'gpt-6.3-astra';
  global.fetch = async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'output_text', text: '{"answer":"mock response","alternatives":[]}' }] }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const result = await callCompatibleProvider('openai', 'system prompt', 'user prompt');
    assert.equal(request.url, 'https://api.openai.com/v1/responses');
    assert.equal(request.options.headers.Authorization, 'Bearer test-only-api-key');
    assert.equal(request.body.model, 'gpt-6.3-astra');
    assert.deepEqual(request.body.reasoning, { effort: 'high' });
    assert.deepEqual(request.body.text, { format: { type: 'json_object' } });
    assert.equal(request.body.input[0].role, 'system');
    assert.equal(request.body.input[1].role, 'user');
    assert.equal(result.answer, 'mock response');
    assert.equal(result.provider, 'openai');
  } finally {
    global.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = previousModel;
  }
});

test('OpenAI response parser supports both SDK output_text and REST output items', () => {
  const { extractOpenAiResponseText } = require('../server');
  assert.equal(extractOpenAiResponseText({ output_text: 'plain' }), 'plain');
  assert.equal(extractOpenAiResponseText({ output: [{ content: [{ type: 'output_text', text: 'first' }, { type: 'refusal', refusal: 'x' }] }, { content: [{ type: 'output_text', text: 'second' }] }] }), 'first\nsecond');
});
