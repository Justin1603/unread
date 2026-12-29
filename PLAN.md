# Build plan

| Milestone | Status | Acceptance |
|---|---|---|
| 0 — Product/design and repo | Complete | Public repo and locked product/high-fi design plan. |
| 1 — Sarvam spike | **NOW** | Live transcript of a short consented sample; live OCR of an original/safe single-page example; live structured monthly recap from synthetic history. Verify latency, language, cost/limits and failure behavior. Unit tests are not live evidence. |
| 2 — Guest access/catalogue/data | In progress | Open instantly without an account; optional plan and book selection, persist guest data. Secure anonymous device identity and cloud sync are pending; no Google sign-in. |
| 3 — Reading loop & rewards | In progress (local rewards and session cards implemented) | Start/pause/resume/finish, valid page progress, server-derived XP with caps, scheduled streaks, no duplicate awards; card exports usable PNG. |
| 4 — Social | Pending | Follow/find and public profile; friends/global weekly/monthly XP and current streak rankings from database; no private captures leak. |
| 5 — AI experience | In progress (local UI and private server implemented) | Optional captures review and save, bounded calls, monthly story and shares, sparse and failure states; private by default. |
| 6 — Validate/release | Pending | Mobile QA, deployment + logged-out mobile-data check, demo mode labelled, real user observations, rubric and hackathon submission links. |

## Proposed technical architecture

React + TypeScript (mobile-first PWA), Convex for backend/database, guest access without registration, GitHub Pages static demo and proposed server hosting for production API calls. Test anonymous identity and deployment compatibility before exposing user data. The initial CLI POC is Node.js only so we can find API issues before building UI. Book catalogue provider, auth implementation, storage, hosting, and exact cost caps remain open.

## Critical tests

- At least one target reader before major build; ask about returning and sharing; measure time to first value. Test 10 users where feasible, and ask real willingness to pay. No claimed validation yet.
- Time XP total daily cap, idempotent bonus, cumulative sessions, time zone, scheduled rest/missed days, future-only changes, one-time badge awards, no page XP.
- Live API for three supported functions with consented/artificial inputs; do not send real data until authenticated and approved.
- Mobile reading loop from guest entry to card; capture skip on error; no forced AI use.
- Monthly recap evaluation: surprising, meaningful, evidence-backed, shareable; sparse data and adversarial text tests. See SARVAM.md.

## Before submitting

Working hosted link and public repo, actual numbers and test evidence; inspect on phone on mobile data logged out. No API keys in repository. Demo history is fictional and labelled.

