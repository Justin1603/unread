# Unread

**Read more, more consistently.** Unread is a mobile-first social reading tracker for physical books, built for the Sarvam AI hackathon.

Track reading sessions, set a realistic weekly schedule and daily goal, celebrate progress, compete with other readers, and discover patterns in your reading through optional AI-assisted reflections and highlights.

## Status

Early development. Product and high-fidelity designs are complete. The project includes specifications, an independent Sarvam API proof of concept, and a local-only reading demo. The first live recap request succeeded with synthetic data; editorial quality is being refined. Voice/photo live checks, the full app, and deployment are still pending.

## Project guides

- [PRODUCT.md](PRODUCT.md) — locked product and XP rules
- [DESIGN.md](DESIGN.md) — visual system and screen flows
- [AGENTS.md](AGENTS.md) — engineering and privacy conventions
- [PLAN.md](PLAN.md) — milestones and acceptance criteria
- [PROGRESS.md](PROGRESS.md) — verified progress
- [SARVAM.md](SARVAM.md) — API proof of concept, setup and evaluation

## Run the API spike

Requires Node.js 22+ (no additional dependencies for this spike).

```sh
npm test
```

See [SARVAM.md](SARVAM.md) to configure a local API key and run the three live checks. Never commit secrets, personal captures or API responses containing user data.

## Local reading demo

The React demo is local-only: it has no sign-in, cloud sync, XP, or real book search. Finished sessions are stored in this browser when local storage is available; clearing browser data removes them. An active timer is restored after reload when browser storage works. Running time includes time while the page is closed or backgrounded; paused time is excluded. The timer uses the device clock, so changing that clock can affect the result. A storage error is shown instead of a saved confirmation. Do not use it for private reading data on a shared device.

Requirements: Node.js 22 or newer and npm. Run `npm install`, then `npm run dev` to open the local app. Run `npm run build` to type-check and build it. On Windows PowerShell where `npm` scripts are blocked, use `npm.cmd` instead. The React, React DOM, TypeScript, Vite, and React type package versions are declared in package.json. `npm.cmd test` runs the existing offline Sarvam tests and the reading timer tests without installing those app packages.

The daily target is fixed at 20 minutes in this demo; the separate session goal defaults to 15 minutes. Scheduled streaks, annual targets, XP, accounts and cloud sync are unavailable. Local storage can be cleared by the browser and is not suitable for sensitive data. Multi-tab use and device clock changes are not coordinated.

A real release still needs a Convex project and server functions, Google authentication configured with Convex Auth, a book catalogue, and server-owned session and reward rules. No credentials belong in the browser bundle. These integrations have not been configured or tested.


## GitHub Pages status

The first push of the local unpushed commit was rejected because it includes `.github/workflows/pages.yml` and the existing GitHub OAuth token lacks workflow scope. The workflow has not run or deployed. A manually published GitHub Pages branch is planned, but branch-based deployment and Pages configuration are pending.

The Pages-base build was tested locally with `/unread/` asset paths. A local preview of that build in Chrome incognito exercised a synthetic reading session through pause, reload, resume and finish. This is an isolated local build and preview, not a published site or a test of branch-based deployment. A physical phone test remains pending.

Vite loads frontend environment files from the separate `frontend-env` directory rather than the root `.env.local`, which is reserved for server-side tools. Do not place credentials in frontend files.
