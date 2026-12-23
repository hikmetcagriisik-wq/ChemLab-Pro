# ChemLab Pro v134 — key-free public scientific sources

The factory recipe and technical advisor workflows query these sources through the existing server-side expert connector pipeline:
- Crossref: public publisher DOI metadata and available abstracts, never a substitute for reading the paper.
- DOAJ: open-access journal article records and abstracts where provided.
- Europe PMC: open-access discovery, selective extraction of numerical method/results passages from author/publisher XML only when a compatible CC BY, CC BY-SA or CC0 licence is explicitly present. Noncommercial/no-derivatives/unknown licences are not extracted. Results are not a plant validation.
- PubChem PUG REST: exact-name pure-compound records; ambiguous names are not collapsed to a single identity. No claims of commercial ingredient grade, permitted dosage, or authorisation.
- Existing OpenAlex, official regulation sources, OpenAI web research, Chemical Century and Scholar Sidekick remain. DOI audit includes the newly retrieved research, prioritising actual experiment passages.
- The literature search endpoint also receives the new public paper records, deduplicates on canonical DOI URL, and labels origin and depth.
- Only fixed technical topic and material names travel to public APIs. No raw request, customer name, company archive data, credentials, actual batch amount, or formula.
- Retrieval is bounded to relevant records with provider timeout, deduplication and 30-minute in-process caching; provider errors/empty results are shown explicitly. No new billing account or automated payments.
- Optional existing Elicit/Wiley/Consensus credentials remain untouched; unavailable providers do not prevent expert work.

Official documentation:
- https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- https://doaj.org/api/docs
- https://europepmc.org/RestfulWebService
- https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest

Operator smoke: set CHEMLAB_STARTUP_PROBE=open-research-diagnostic for one deployment; inspect aggregate CHEMLAB_OPEN_RESEARCH_DIAGNOSTIC status. No OpenAI credit consumption in this probe. Reset the flag after starting.
