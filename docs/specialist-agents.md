# ChemLab Pro — specialist agents (v133)

## Runtime
`CHEMLAB_SPECIALIST_AGENTS=true` enables independent OpenAI panels on the OpenAI factory expert route and its technical follow-up advisor. Four separate model calls cover up to twelve roles; extraction, emulsion, and drying are selected for applicable requests. The existing recipe generation and technical review follow. Results expose completed/incomplete/unavailable statuses; no successful role is fabricated. Recipes remain pilot hypotheses and the previous deterministic quality gate stays enabled.

## Read-only research connectors
- Consensus: public anonymous MCP search; optional `CHEMLAB_CONSENSUS_TOKEN` if a separately authorized account token/key and the plan permit it. Anonymous results may be limited.
- Chemical Century CC INDEX: public REST chemical identity lookup, CC BY 4.0 attribution; not a food-additive approval source.
- Scholar Sidekick: anonymous REST batch citation identity/retraction check; a matched reference does not establish support for a technical claim. Mismatches and retractions are excluded from model evidence.
- Elicit: configured read-only MCP search; requires a valid OAuth bearer access token in `CHEMLAB_ELICIT_TOKEN` and an eligible plan. No automatic upgrade, OAuth token harvesting or paid plan creation.
- Wiley: configured read-only MCP search; requires a separately authorized OAuth bearer token in `CHEMLAB_WILEY_TOKEN`. OAuth authorization/refresh must be obtained from the provider; a ChatGPT app authorization is not reusable.
- ScholarGPT: underlying OpenAlex/Europe PMC data retrieval, not the branded connector.
- Chymia: equivalent local engineering calculations, not direct remote simulator access.

Set secrets only in Render Environment, never GitHub or chat. The app does not copy ChatGPT session tokens. External queries include only public technical terminology, not customer names, private formulation rows, or archive keys. All third-party endpoints are fixed and read-only. No provider account is created, and no paid subscription/autoreload is enabled.

## Verification
Run `node --test test/specialist-agents.test.js` and full CI. Operator-only `CHEMLAB_STARTUP_PROBE=agents-diagnostic` performs connector and authenticated advisor smoke queries, using existing OpenAI credits, logging only aggregate statuses. Reset the probe flag to false after deployment. API health shows configuration, not proof of an individual provider's successful data retrieval.