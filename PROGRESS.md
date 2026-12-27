# Progress

## 2026-12-27

- Public repository created with README and Node .gitignore.
- Product and high-fi design decisions captured; 84 screens in the original project Figma, reference only. Designs are not app implementation.
- Added product, design, engineering and milestone docs.
- Prepared dependency-free Node API spike for Saaras v4, Document AI parse and Sarvam chat v2 recap using synthetic records.
- Ran `npm test` (9 passed, 0 failed). Mock calls verify request shape, evidence IDs, stats, OCR ordering, sparse and failure cases. Not live API evidence.
- Live recap request succeeded on the developer's Windows machine with synthetic data (terminal screenshot reviewed). The visible output contained an evidence-referenced attention insight but leaked an internal evidence ID into prose and included an irrelevant self-correction card. Connectivity/structured generation confirmed; editorial quality not yet accepted. No key or private data recorded.
- Tightened the recap prompt and validation to reject meta commentary, placeholder titles, evidence ID leakage and all-invalid cards; discard invalid optional insights while retaining valid candidates for review. Regression suite: 12 passed, 0 failed. Updated prompt/validator still needs a new live run.
- **Remaining live checks:** user reruns recap, records latency and evaluates output; then voice and photo with consented original test files, account limits and cost. No real reader validation yet.
- The next live rerun returned accurate fixture totals and `ai_unavailable`. Fallback is confirmed, but the cause was hidden by the catch-all. Added credential-safe diagnostic codes, per-card validation reasons, and explicit `--debug` mode only for fictional fixture output. 13 offline tests passed. One further diagnostic live run is needed before judging output quality.
- The diagnostic live run confirmed that the two insights were rejected for description length alone (`description_too_long`); provider response parsed, identity passed the structural checks. Changed the prompt to target one short sentence, and separated length warnings (60/180 share-card targets) from invalid-content rejection (120/480 hard caps). Preserve long copy for review without auto-sharing or truncation. 15 offline tests passed; new live run and editorial review still pending.
- No live deployment, application UI, authentication, database, user validation or traction yet.
- The subsequent live run returned structurally valid cards but copied prompt instructions into descriptions, repeated the same insight description, and assigned an unsupported reading-speed label. API connectivity remains confirmed; recap quality remains unaccepted. Switched to JSON object mode with a simpler content-first prompt, and added regression checks for instruction echo, duplicate copy and unsupported speed labels. 18 offline tests passed; live retest required.
- JSON object mode live retest returned provider_response_invalid; the old parser hid whether the content was missing or malformed. Restored strict JSON schema mode (previously parsed successfully), kept improved prompt and validation, raised the bounded token budget and added pre-parse metadata and specific error codes. 22 offline tests passed. Live quality remains pending; voice/photo checks can proceed independently.
