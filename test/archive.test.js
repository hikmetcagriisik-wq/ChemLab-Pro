const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app } = require('../server');

function postJson(port, body, token) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      host: '127.0.0.1', port, path: '/api/archive', method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    }, response => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { text += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(text) }));
    });
    request.on('error', reject);
    request.end(JSON.stringify(body));
  });
}

function getJson(port, path, token) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      host:'127.0.0.1', port, path, method:'GET',
      headers: token ? { Authorization:`Bearer ${token}` } : {}
    }, response => {
      let text=''; response.setEncoding('utf8');
      response.on('data', chunk => { text += chunk; });
      response.on('end', () => resolve({ status:response.statusCode, body:JSON.parse(text) }));
    });
    request.on('error', reject); request.end();
  });
}

test('archive proxy enforces app auth and keeps its upstream token server-side', async () => {
  const previousAppToken = process.env.CHEMLAB_ACCESS_TOKEN;
  const previousArchiveToken = process.env.CHEMLAB_ARCHIVE_TOKEN;
  const previousFetch = global.fetch;
  const observed = [];
  process.env.CHEMLAB_ACCESS_TOKEN = 'app-test-token';
  process.env.CHEMLAB_ARCHIVE_TOKEN = 'archive-test-token';
  global.fetch = async (url, options) => {
    observed.push({ url, headers: options.headers, body: JSON.parse(options.body) });
    return new Response(JSON.stringify({ connected: true, workbookCount: 352, results: [] }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    });
  };
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening', resolve));
    const port = server.address().port;
    const denied = await postJson(port, { action: 'status' });
    assert.equal(denied.status, 401);
    const ok = await postJson(port, { action: 'status' }, 'app-test-token');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.workbookCount, 352);
    assert.equal(observed.length, 1);
    assert.equal(observed[0].headers['x-chemlab-archive-token'], 'archive-test-token');
    assert.match(observed[0].url, /\/functions\/v1\/chemlab-archive-search$/);
    assert.equal((await postJson(port, { query: '' }, 'app-test-token')).status, 400);
    delete process.env.CHEMLAB_ARCHIVE_TOKEN;
    assert.equal((await postJson(port, { action: 'status' }, 'app-test-token')).status, 503);
  } finally {
    server.close();
    global.fetch = previousFetch;
    if (previousAppToken === undefined) delete process.env.CHEMLAB_ACCESS_TOKEN;
    else process.env.CHEMLAB_ACCESS_TOKEN = previousAppToken;
    if (previousArchiveToken === undefined) delete process.env.CHEMLAB_ARCHIVE_TOKEN;
    else process.env.CHEMLAB_ARCHIVE_TOKEN = previousArchiveToken;
  }
});

test('AI usage report is access-token protected and labels its in-memory scope', async () => {
  const previous = process.env.CHEMLAB_ACCESS_TOKEN;
  process.env.CHEMLAB_ACCESS_TOKEN='usage-test-token';
  const server=app.listen(0,'127.0.0.1');
  try {
    await new Promise(resolve => server.once('listening',resolve));
    const port=server.address().port;
    assert.equal((await getJson(port,'/api/ai/usage')).status,401);
    const response=await getJson(port,'/api/ai/usage','usage-test-token');
    assert.equal(response.status,200);
    assert.equal(response.body.scope,'process_memory');
    assert.ok(response.body.startedAt);
    assert.equal(typeof response.body.providers.gemini.requests,'number');
  } finally {
    server.close();
    if(previous===undefined)delete process.env.CHEMLAB_ACCESS_TOKEN;else process.env.CHEMLAB_ACCESS_TOKEN=previous;
  }
});
