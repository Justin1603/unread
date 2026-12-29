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
- Strict-schema live retest returned two readable, distinct insights (morning consistency and calm/focus themes), with zero discarded insights and zero editorial warnings. Five of six morning sessions is correct. The calm/focus insight should cite n2 for distraction removal; the identity is cropped in the screenshot, so full editorial approval and evidence completeness are still pending. Recap connectivity and usable candidate generation are demonstrated. Proceed to the independent voice and photo live checks rather than blocking on editorial polish.

## 2026-12-28

The following entries record the state at the time; later entries supersede earlier pending items.

- Added a first local-only React/TypeScript reading demo: Home, manual book title and duration setup, start/pause/resume/finish timer, local session history and a weekly reading-day strip. Other tabs are placeholders. The demo explicitly does not provide sign-in, cloud sync, XP or scheduled streaks.
- Session records are stored in browser local storage when available. Active timers are not restored after a reload; local data can be cleared by the browser. No captures, network requests, or Sarvam calls are made by the app.
- `npm.cmd test`: 25 offline tests passed, including the existing Sarvam tests and three timer/date tests. These do not verify a browser or real integrations.
- React, React DOM, TypeScript, Vite and their React type packages are declared in package.json but were not installed, as requested. No lockfile was generated. Build and phone/browser inspection remain unverified. No authentication, Convex backend, real book search, rewards, card export, deployment or user testing has been completed.
- Next: with permission to install dependencies, run `npm install`, `npm run build`, and `npm run dev`, then inspect the complete flow at phone width and on a phone. Configure Convex and Google authentication separately before storing real accounts or claiming authoritative rewards.

## 2026-12-28 — local demo visual and timer revision

- Reworked the local Home and reading session layouts around the documented high-fi structure. The weekly strip shows local reading days, not scheduled streaks; annual goals and other unsupported areas remain unavailable.
- The session goal defaults to 15 minutes and is independent of the fixed 20-minute demo daily target. Active timers are stored locally and restored after reload; running time uses the device clock, and paused time is excluded. Finishing uses a session ID to avoid duplicate records when a save is retried. Storage errors are shown and existing records are retained where possible.
- `npm.cmd test`: 29 offline tests passed, including timer restoration, pause, duplicate finish, goal separation and storage failures; Sarvam tests remain intact. `npm.cmd run build` could not run because TypeScript and the app dependencies are not installed. No installation was performed.
- Browser and phone visual inspection, app build, live integrations and multi-tab timer coordination remain unverified. Browser storage can be cleared, and changing the device clock affects elapsed time. No deployment or user testing was performed.


## 2026-12-28 - QA and deployment preparation

- A separate preinstalled Vite 8 preview at 390 x 844 exercised start, reload, pause, reload, and finish. Setup navigation, labels, timer controls and Home spacing were subsequently adjusted; the revised layout still needs visual verification.
- A manual-only GitHub Pages workflow was added locally. It has not run or deployed; the first push containing it was later rejected because the existing GitHub OAuth token lacks workflow scope. Branch-based deployment is now pending.
- Vite frontend environment loading is isolated from the root `.env.local`; Sarvam's server-side setup remains unchanged. The declared project build and physical phone test remain pending. No account configuration or user testing was performed.
- `npm.cmd test`: 29 offline tests passed.

## 2026-12-28 - revised preview QA

- Browser QA of the revised Vite 8 preview at 390 x 844 confirmed the setup action is visible and navigation is hidden. The timer still showed the old button styles and labels.
- Updated the timer to show a white Pause reading button while active, an orange gradient Resume reading button while paused, and an outlined Finish session button. The header now shows Reading session with In session or Session paused. Existing actions and navigation were retained.
- `npm.cmd test`: 29 offline tests passed. The updated timer has not yet been visually checked in the browser; no deployment or physical phone test was performed.

## 2026-12-28 - timer save type and build checks

- Fixed the finish screen's handling of a potentially missing save record. A retry after an interrupted cleanup now returns the original saved record, so the displayed result matches the stored session without creating a duplicate. Storage failures still leave the timer paused for retry.
- `npm.cmd test`: 30 offline tests passed, including a new interrupted-cleanup retry check. The previously reported dependency install completed with 21 packages and 0 vulnerabilities; npm warned that the esbuild postinstall was not allowed.
- TypeScript passed during both build attempts. The exact `npm.cmd run build` and `npm.cmd run build -- --base=/unread/` commands then failed because Vite's default configuration bundler could not read the parent directory in this restricted workspace. Both builds succeeded with `--configLoader native` added; the Pages-base build produced `/unread/` asset paths. The configured GitHub Actions build has not been run.
- Earlier desktop browser preview at 390 x 844 exercised start, reload, pause, reload and finish. The revised setup was inspected, but the later timer styling and this save fix have not been checked in a browser. A physical phone test remains pending. Browser storage is local and can be cleared; device clock changes affect elapsed time, and multi-tab coordination is unverified. No deployment or user testing was performed.
- Follow-up: the exact Pages-base build succeeded in normal PowerShell with Vite 6.4.6. A local Pages-base preview in Chrome incognito exercised a synthetic 5-minute book session, pause, paused reload, resume and finish; 00:01 saved and Home marked a reading day. This supersedes the earlier timer styling note; the interrupted-cleanup retry is automated-test-only. Incognito test data was discarded. Physical phone testing remains pending.

## 2026-12-28 - first deployment

- Source commit `e08cd2c` was pushed to public `origin/main`. A manually built static-only `gh-pages` branch at commit `7b9a60e` was pushed, and GitHub automatically enabled Pages at https://justin1603.github.io/unread/. The public URL loaded in Chrome. The GitHub Actions workflow has not run; the earlier rejected push and pending branch publication are superseded by this deployment.
- An incognito smoke test on the published site used a synthetic Test Book with a 5-minute goal: start, pause, reload while paused, resume, and finish at 00:01. Returning home showed a reading-day mark. Test data was discarded. A physical phone test remains pending.
- The app is a local browser-storage demo only. It has no Google sign-in, Convex backend, cloud sync, XP, scheduled streaks or book search. Browser data can be cleared, device clock changes affect elapsed time, and multi-tab coordination remains unverified.

## 2026-12-28 - offline session foundation

- Added a narrowly scoped Convex schema and a pure session transition model. The model uses a caller-supplied trusted server clock, retains elapsed milliseconds across pauses, rejects backwards clocks and invalid transitions, and models retry receipts. It does not expose a backend endpoint or alter the local demo or Sarvam.
- Convex generated types and a verified v2 authentication integration are absent. Before exposing mutations, derive the owner exclusively from verified server authentication; validate operation IDs and bind each receipt to the owner, action, target session and canonical request. In one atomic transaction, check the owner-scoped receipt first (reject mismatched reuse and return its stored original result), check ownership and both running and paused sessions to enforce one active session per owner, apply the model using the server clock, and write the session and receipt together. Convex indexes are not unique constraints; concurrent starts and retries must be tested against transaction conflict/retry behavior. Receipt retention must cover the supported retry window. The schema alone does not enforce these rules.
- Only server-timer records are modeled. Imported and demo data are not migrated, given invented timestamps, or made reward-eligible. Reward eligibility, XP, streaks, cross-midnight allocation, sign-in, and live database integration remain unimplemented.
- Offline verification: `npm.cmd test` passed all 35 tests, including five session-model tests and the existing demo and Sarvam tests. `npm.cmd run build -- --configLoader native` passed. These checks do not verify authentication, database transactions, the schema on a Convex deployment, or a browser/phone flow. No network, deployment, account configuration, commit, or push was performed.
- Additional local verification: standalone TypeScript check of convex/schema.ts passed; npm.cmd test passed 35 tests and the normal Pages-base build passed outside the sandbox. The schema and transactions remain unverified against a live Convex deployment.

## 2026-12-28 - local page logging

- Added an optional page step after a locally saved timer. It records current and optional previous page for that session only; no book identity is inferred from a title. Pending steps return after reload, and skip and retries preserve the saved session. Page counts do not award XP.
- Offline tests: 39 passed, including page validation, skip, reload, old records and storage failures. `npm.cmd run build -- --configLoader native` passed. Browser and physical phone inspection were not performed for this change. Browser storage can be cleared, and multi-tab coordination remains unverified. No network, deployment, account configuration, commit or push was performed.

- Additional verification: normal `npm.cmd test` passed all 39 tests and the normal Pages-base build passed. A local Chrome incognito 390x844 emulation checked page-step reload, invalid ordering, a 30/20 save, skip and reload; stored records were distinct and test data was discarded. Skip required scrolling. A physical phone test and multi-tab coordination remain pending.

## 2026-12-28 - page draft and validation review fixes

- Page inputs now restore from a session-specific local draft; draft read and write failures are shown. Completed session records remain unchanged on retries. Validation identifies affected inputs, links the error to them, and focuses the first affected input.
- Offline verification: `npm.cmd test` passed 43 tests, including draft recovery, stale drafts, storage failures and validation. `npm.cmd run build -- --configLoader native` passed. This revision has not been checked in a browser or on a physical phone; multi-tab coordination remains unverified.

## 2026-12-28 - page logging follow-up QA

- Normal npm.cmd test passed 43 tests and npm.cmd run build -- --base=/unread/ succeeded. In Chrome incognito at an emulated 390x844 viewport, an unfinished page draft (10 and 20) survived reload; invalid ordering showed an error and focused the current-page field. Correcting to 30 and 20 showed 10 pages and saved the summary. Synthetic data was discarded.
- Compacted the page step and matched the white Continue and outlined Skip controls to the Figma direction; both are visible before validation at this viewport. Earlier QA covered skip and separate same-title records. Physical phone, screen reader, and multi-tab behavior remain unverified. The published demo remains local-only with no auth or sync.

## 2026-12-28 - page logging deployment

- Source commit 0bf3484 was pushed to public origin/main. Static-only gh-pages commit 834944d was published to https://justin1603.github.io/unread/; Pages deployment succeeded.
- An incognito smoke test on the public site started and finished a synthetic session, restored a current-page draft after reload, and saved page 30 to the completion screen. Test data was discarded. A physical phone test, screen-reader test, and multi-tab coordination remain unverified.
- This remains a local-only demo: no Google sign-in or Convex sync is configured. Sarvam voice transcription and photo extraction live tests remain pending.

## 2026-12-28 - local library increment

- Added a local manual library with Reading, Up next and Finished, status moves and Continue reading. Books receive separate IDs even when titles match; new linked timers and sessions retain the title snapshot. Existing title-only sessions, active timers and page drafts are not migrated. Cards derive their page from linked logged sessions; skipping does not change it. Manual completion grants no XP.
- `npm.cmd test` passed 47 offline tests; `npm.cmd run build -- --configLoader native` passed including TypeScript. Browser and physical phone inspection were not performed for this increment. No network, installation, deployment, account action, commit or push was performed.
- The library is browser-local and has no catalogue or sync. Browser storage can be cleared. Multiple tabs are not coordinated and can overwrite each other. No live integrations or user testing are implied.

- Follow-up review fixed restored linked-timer identity, persistent library read errors with retry, and status-button semantics. Normal npm test passed 51; the Pages-base TypeScript/Vite build passed.
- Chrome incognito 390x844 local preview: two same-title books stayed distinct, linked pages and status moves persisted; after a linked timer reload and finish, a new Home session logged page 40 to the same library book. A malformed synthetic library showed an unavailable/retry state without replacement; retry recovered after valid data was restored. Test data discarded. Physical phone, screen reader and multi-tab remain untested.

## 2026-12-28 - local library deployment

- Source commit 31bb31f was pushed to public origin/main. Static-only gh-pages commit f429f7c deployed successfully to https://justin1603.github.io/unread/.
- Public incognito smoke test: added a synthetic book to Reading, started and finished its linked session, saved current page 30, and saw Page 30 on the library card. Test data was discarded. Physical phone, screen-reader and multi-tab testing remain pending.
- This remains a browser-local demo; Google sign-in and Convex sync are not configured. Live Sarvam voice and photo tests remain pending.

## 2026-12-28 - independent Google auth foundation

- Registered the installed @convex-dev/auth 2.1.0 core and Google components and its token provider. Google component credentials are bound to the named Convex environment values AUTH_GOOGLE_CLIENT_ID and AUTH_GOOGLE_CLIENT_SECRET; no credential values were added. The Google component declares /oauth/google as its callback prefix, which would mount a callback if deployed. Nothing was deployed.
- The connected auth handlers and user callback are deliberately absent: setupConvexAuth requires the generated components.auth reference; setupGoogle also requires components.authGoogle and an app-owned createUser callback reference such as internal.users.createUserGoogle. Those generated app references are not present. No users table was added before deciding the callback's minimal data and account-linking behavior. No sign-in endpoints or UI were added, and the local demo and Sarvam are unchanged.
- Next, in a separately authorized connected setup, generate real Convex references using the configured deployment, design a minimal users table and validated internal createUser callback, wire setupConvexAuth and setupGoogle with explicitly approved redirect origins, configure the named secrets and Google callback URL securely, then test sign-in, sign-out, ownership and failure cases before connecting the UI or migrating any data. The callback URL implied by the component is the Convex site URL followed by /oauth/google/callback. Registration and mock checks alone do not verify authentication or deployment.
- Offline verification: node_modules/.bin/tsc.cmd -p convex/tsconfig.json passed for the independent schema and configuration files; npm.cmd test passed 53 tests, including two configuration checks; npm.cmd run build -- --configLoader native passed. The component registration check uses stand-ins because component loading requires the Convex runtime; the provider check uses a synthetic URL. No network, installation, account setup, credentials, deployment, commit or push was performed.

## 2026-12-28 - auth foundation review fixes

- The backend TypeScript configuration now includes nested and future `.ts` sources while excluding the Convex `_generated` directory as a root source. The standard build checks both frontend and backend configurations. The README now states that the full offline test suite needs installed project dependencies.
- Offline verification: `npm.cmd test` passed all 54 tests, including a temporary-fixture check for backend source inclusion and generated-file exclusion. `npm.cmd run build` passed both TypeScript checks but Vite could not load its configuration because the sandbox denied access to the parent directory. `npm.cmd run build -- --configLoader native` passed. No browser or live authentication verification was performed; no network, installation, deployment, commit or push was performed.
- Normal PowerShell verification: all 54 tests passed and the standard Pages-base build passed both TypeScript checks and Vite 6.4.6. No live auth verification or deployment was performed.


## 2026-12-28 — sign-in-free hackathon guest entry

- User explicitly removed Google sign-in from the hackathon scope. Removed the unused OAuth configuration, its dependency and credential requirements; the existing session schema/model is retained but not deployed. No user-data endpoints are exposed.
- Guest entry offers one-tap skip, planned weekdays, a daily duration, optional annual target and optional first book title, persisted browser-locally. Existing timer and library data stay intact. Changing an existing plan takes effect the following local day. Home uses the chosen daily goal and shows rest days; actual scheduled streak and XP calculation remain pending. Book title is prefilled for the reading flow, not a catalogue search.
- Default skip plan: 20 minutes/all seven days, no annual goal. Personal data remains browser-local; a future cloud-backed guest identity must be securely authenticated without registration.
- Offline tests: 56 passed, Pages-base TypeScript and Vite build passed. Physical phone verification and cloud backend remain pending.

- Published source commit `2b392a7` and Pages commit `cd1a7d0`. Reloaded the public URL in a browser and confirmed the guest onboarding, visible skip button, weekday and duration controls, and optional book fields. Interactive onboarding and physical phone tests are still pending.

## 2026-12-28 — compact book discovery

- Replaced manual title entry in onboarding, reading setup and Library add with a reusable cover-led catalogue picker. Four covers per typical phone row, three on narrow screens and five on wide screens; selection collapses to a compact preview. The catalogue uses Open Library public search and cover endpoints; starter works and cover IDs verified from the catalogue, with search debounce, cancellation, limit, caching and fallback. Direct public keyless metadata requests are an exception to the server-only rule for credentialed services.
- Catalogue identity and author/cover metadata persist through guest preferences, library, active timer and completed sessions. Starting a selected book creates or reuses its library entry; identical manual titles are not automatically merged. Legacy records remain valid.
- Live catalogue HTTP/CORS response confirmed independently; full physical-phone interaction remains pending. Offline suite and production build verified below.

- 61 offline tests passed; TypeScript and Pages-base Vite build passed.

- Published source `5ddc4cf` and Pages `f5224a4`. Live browser test searched Dune (not a starter title), returned live catalogue results with visible covers, selected the first Frank Herbert result, verified the compact selected-book card, and removed the unsaved test selection. Physical phone layout and all three interactive flows still need direct QA.

## Local rewards and scheduled streaks

- Implemented browser-local cumulative minute XP, daily caps, scaled daily goal bonuses, scheduled streaks, one-time milestone and eligible book completion rewards, levels and nine badges. Home, session results and You show derived progress. No public ranking eligibility or real backend. Off-day XP and badge definitions are provisional; session duration is allocated to its finish day, and existing ID-bearing history is included. Book completion remains self-reported, requires at least one minute of linked history, and is deduplicated by catalogue work or normalized manual title/author.
- 68 offline tests passed; TypeScript and Pages-base Vite build passed. Physical-phone QA and share card export remain pending.

## Session card export — first hero moment

- Completion now opens with the actual generated image preview. Two export formats (1080-square and 1080 × 1920 Story); explicit file sharing if supported, PNG download fallback, return home. Title, author, cover/placeholder, duration, session XP/streak, optional logged page difference and achieved milestone, date. Private notes/captures/IDs excluded; no posting automatically. A CORS-blocked or unavailable cover uses a placeholder. No AI call or XP is triggered by exporting. All card generation is local.
- 74 offline tests passed (including six card/privacy/format/export checks); TypeScript and Pages-base Vite build passed. Local Chromium executable was unavailable; physical phone/native share-sheet QA remains pending.
- Published source `c0ed00f` and Pages `890c8f6`. Live browser smoke test from fresh guest onboarding selected Atomic Habits, finished a 3-second synthetic demo session, skipped pages, and generated both exact-size PNG previews. The initial cover timed out and displayed the placeholder; the real catalogue cover loaded on the Story switch and subsequent Post. Download event completed for the Story image. No social posting performed. The synthetic session remains in the cloud browser only; physical phone and native file share remain untested.

## 2026-12-29 — Sarvam app integration increment

- Added private note capture from completed session card, manual reflection/highlight entry on all hosts, optional voice recording/upload and JPEG photo extraction on configured private server, editable review and text-only local persistence. You shows and removes saved notes. No capture content is put on session cards by default.
- Wrapped in You: real current-month facts, labelled fictional example, sufficient-history gate, explicit Sarvam request with bounded anonymized evidence IDs, review, edit and approve before individual story PNG export. Recap archive/persistence and share-sheet integration pending. No simulated AI output is presented as live.
- Added a private same-origin Node demo server, local secret only, canonical WAV duration/size validation, bounded JPEG/signature check, finite polling, allowlisted payloads, process-wide 20-call/one-concurrent limit, no public API deployment. The GitHub Pages static build displays manual notes and factual stats with honest AI-unavailable state. Localhost or trusted LAN demo instructions in README; HTTP LAN is synthetic-only and cannot guarantee microphone permissions. Public HTTPS hosting, guest auth, production durable rate limit and actual credit usage unverified.
- 80 offline tests passed, TypeScript and Pages-base production build passed. Server tests use mocked provider. Real Sarvam app calls, physical-phone and native microphone/photo capture still pending.
- Published source `0d922d0` and Pages `9f2e97b`. Local Node startup without key served Pages-base assets and returned AI availability false. Public browser smoke test opened You → Wrapped, verified sparse-history state, switched to fictional example (125 minutes, six reading days), and navigated to the next story. AI available state requires a configured server and was not tested live. Adjusted the example toggle and note action widths after desktop inspection; phone QA remains pending.
