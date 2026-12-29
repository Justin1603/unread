# Sarvam API spike — three independent live checks

Status: live recap connectivity and structured generation confirmed with synthetic data; output quality iteration pending. Voice and photo live checks are pending. Use [official docs](https://docs.sarvam.ai) to confirm limits/availability for the actual account, pricing and quota before making calls.

| Capability | API | Expected output |
|---|---|---|
| Voice reflection | [REST speech-to-text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe), model saaras:v4, transcribe, max 30 sec | Editable transcript, original meaning preserved |
| Photo highlight | [Document AI parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse) then status and [results](https://docs.sarvam.ai/api-reference/doc-ai/job/results) | Text blocks in reading order; review and trim to selected passage |
| Monthly Wrapped | [Chat v2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2), sarvam-105b | Short JSON insights with valid evidence IDs and cautious identity |

Authentication: api-subscription-key header, server only. Never commit a filled .env file. Obtain the key from Sarvam's dashboard and place it in .env.local via the user's editor or approved secret store. Do not share the key in chat. Node 22+ required.

```sh
cp .env.example .env.local
# Open .env.local locally and fill SARVAM_API_KEY.
npm test
npm run sarvam:recap
# Supply your own consented <=30-second voice clip and a safe original or public-domain page photo.
npm run sarvam:voice -- ./private-samples/voice.wav en-IN
npm run sarvam:photo -- ./private-samples/page.png en-IN
```

Windows PowerShell: use `Copy-Item .env.example .env.local`. Store uploads in ignored private-samples/; outputs are printed to local terminal only. Live commands intentionally send the specified sample to Sarvam; don't use someone else's private data or protected excerpts for testing. Recap uses fictional records only. Voice must be <=30 seconds (provider limit); live CLI checks file type and size, not duration. OCR polls a finite number of times; partial results flag need for review, failed/timeout results do not save anything.

If recap falls back to `ai_unavailable`, inspect its `diagnostic` object. It distinguishes provider HTTP errors and timeouts from invalid identity/insight data and unexpected errors. Run `npm run sarvam:recap -- --debug` only to inspect the raw model response for the built-in fictional fixture; it does not print request credentials. Production must never log raw real user data or display diagnostic metadata on a share card. Each debug run still makes one live request.

Editorial quality: target titles of 60 characters or fewer, descriptions of 180 or fewer. Bounded longer copy is kept whole as a candidate for review, with `editorialWarnings`; hard caps are 120/480. It must be revised or explicitly approved for fit before generating a share card. Evidence validation and metadata checks still apply; do not silently truncate or assume evidence IDs prove faithfulness.

### Quality rubric (score each 0–2, record outcomes)

- **Faithfulness**: 0 invented facts; 1 meaningful but weak or broad evidence; 2 all claims trace to evidence, exact numbers computed from sessions.
- **Personal resonance**: 0 generic motivation; 1 specific but obvious; 2 useful, unexpected connections across genuine patterns.
- **Shareability**: 0 sensitive or verbose; 1 readable but bland; 2 concise identity/theme and a meaningful insight that can be shared without raw private notes.

Require valid evidence IDs, no unsafe inferred traits or quotes, and reviewer approval; reject fabrication rather than quietly correcting it. Evidence IDs belong in internal metadata, not share-card prose. Obvious meta commentary, invalid titles and leaked IDs are filtered: a valid identity and at least one publishable candidate are required, otherwise the CLI falls back to verified stats. Discarded-insight count is debug metadata, never UI copy. Unicode is valid. No AI output claim is trusted without review. Limit each request and polling; caps/quotas and retention must be determined from live account. App production must cap uploads, validate duration and MIME, use rate limiting, store user-reviewed captures only, separate private and public, and fall back to stats on sparse/failed AI. Spike only: no app UI, no persistence, no actual card exports.

Recap generation uses Sarvam chat v2 strict JSON schema mode, restored after a JSON object mode live run returned an unparseable response. The revised content-first prompt and local shape validation remain. The token budget is bounded at 2400. Debug prints response finish reason, content type and character count before parsing, never raw unparsed content or reasoning. Specific diagnostic codes distinguish missing choices/content, truncation, malformed model JSON and invalid provider envelopes. A complete fenced JSON response is accepted; incomplete or mixed prose is rejected. The prompt asks for concrete observed reading habits and connections across notes, not reading pace. Obvious instruction echoes, duplicate titles/descriptions and unsupported fast/slow-reader labels are rejected. These checks are heuristic; they do not establish truth or guarantee meaningful insights, so editorial review and a fresh live test remain required.


## App integration (private demo)

The app now uses the same client via the local Node server (see README). Audio is locally normalized to canonical PCM WAV (16 kHz, mono, 16-bit) and the server validates its structure/duration (at most 30 seconds). Photos are reduced to a bounded single JPEG and checked for size/signature; Doc AI polling is finite. Wrapped sends only bounded month-specific records and reviewed text with remapped evidence IDs after the user chooses Generate. It reuses the existing structured validation and requires user review before export. Same-origin nonce, local/private host checks, fixed upstream origin, one in-flight inference and a 20-call process limit prevent accidental public access/overspending during a local demo; these are not production authentication or permanent quota controls. No keys, raw media or captures in the frontend bundle or server logs. Live app calls require an actual configured key and have not yet been verified; the public GitHub Pages build cannot invoke the server. Use synthetic media on trusted HTTP LAN only.
