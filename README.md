# Unread

**Read more, more consistently.** Unread is a mobile-first social reading tracker for physical books, built for the Sarvam AI hackathon.

Track reading sessions, set a realistic weekly schedule and daily goal, celebrate progress, compete with other readers, and discover patterns in your reading through optional AI-assisted reflections and highlights.

## Status

Early development. Product and high-fidelity designs are complete. The project includes specifications, an independent Sarvam API proof of concept, and a browser-local reading demo. The first live recap request succeeded with synthetic data; editorial quality is being refined. Voice/photo live checks and the full app are still pending. A static demo is published on GitHub Pages.

## Project guides

- [PRODUCT.md](PRODUCT.md) — locked product and XP rules
- [DESIGN.md](DESIGN.md) — visual system and screen flows
- [AGENTS.md](AGENTS.md) — engineering and privacy conventions
- [PLAN.md](PLAN.md) — milestones and acceptance criteria
- [PROGRESS.md](PROGRESS.md) — verified progress
- [SARVAM.md](SARVAM.md) — API proof of concept, setup and evaluation

## Run the API spike

Requires Node.js 22+ and the project dependencies installed with `npm install`. The full test suite includes Convex configuration checks.

```sh
npm test
```

See [SARVAM.md](SARVAM.md) to configure a local API key and run the three live checks. Never commit secrets, personal captures or API responses containing user data.

## Local reading demo

The React demo is local-only: it has no Google sign-in, Convex backend, cloud sync or cloud book sync. After finishing, you can log a current page and optional previous page, or skip. Page records belong to that session and are not merged by title. Finished sessions are stored in this browser when local storage is available; clearing browser data removes them. An active timer is restored after reload when browser storage works. Running time includes time while the page is closed or backgrounded; paused time is excluded. The timer uses the device clock, so changing that clock can affect the result. A storage error is shown instead of a saved confirmation. Do not use it for private reading data on a shared device.

Requirements: Node.js 22 or newer and npm. Run `npm install`, then `npm run dev` to open the local app. Run `npm run build` to type-check and build it. On Windows PowerShell where `npm` scripts are blocked, use `npm.cmd` instead. The React, React DOM, TypeScript, Vite, and React type package versions are declared in package.json. `npm.cmd test` runs the offline Sarvam, local app and Convex configuration tests; it requires the installed project dependencies.

Guest onboarding is optional and has a prominent skip action. Choose planned weekdays, a daily reading goal, an optional annual book goal, and an optional first book title. Preferences are stored browser-locally; changes to an existing plan are effective the next local day. Defaults on skip are 20 minutes and all seven days, with no annual target. Current session goals remain independent. Local XP, scheduled streaks, annual completion tracking, levels and achievements are available; cloud sync is still unavailable. Local storage can be cleared by the browser and is not suitable for sensitive data. Multi-tab use and device clock changes are not coordinated.

The hackathon app has no Google sign-in or registration requirement. A real cloud-backed guest release still needs a Convex project, secure anonymous ownership, server functions, server-owned session and reward rules. No credentials belong in the browser bundle. These integrations have not been configured or tested.


## GitHub Pages status

The static demo is published at https://justin1603.github.io/unread/. Source commit `31bb31f` was pushed to public `origin/main`, and a manually built static-only `gh-pages` branch at commit `f429f7c` was pushed. GitHub automatically enabled Pages. The public URL loaded in Chrome.

An incognito smoke test on the published site used a synthetic Test Book with a 5-minute goal: start, pause, reload while paused, resume, and finish at 00:01. Returning home showed a reading-day mark. The test data was discarded. A physical phone test remains pending.

The GitHub Actions workflow has not run; publication used the manually built branch. This is a browser-storage demo, not a cloud-backed release.

Vite loads frontend environment files from the separate `frontend-env` directory rather than the root `.env.local`, which is reserved for server-side tools. Do not place credentials in frontend files.

The local Library lets you select a catalogue book or add a fallback title to Reading or Up next, move books between all three statuses, and continue a Reading book. Each book has its own ID, so identical titles remain separate. A card shows the most recently saved page from sessions linked to that ID; older title-only sessions are not linked, and skipping pages does not change it. Finishing a book is manual; +50 XP is available once per distinct work with at least one minute of linked reading history. The reusable compact book picker now searches Open Library by title or author; manual entry remains a fallback. Library, sessions, timers and page drafts stay in this browser; storage errors are shown. Concurrent tabs are not coordinated and may overwrite one another, so use one tab.


Book search: public Open Library Search and Covers APIs, no credentials. The picker uses a locally listed starter shelf, 450 ms debounce, bounded request rate and limit, temporary cache, stale-request cancellation, and a manual fallback. Search queries and cover requests go directly to Open Library; selected metadata is persisted locally. Four covers per row on typical phones, three on narrow phones. A missing cover gets a placeholder. No book text is fetched.

## Guest rewards

XP is derived locally from unique saved sessions: 1 XP per whole cumulative minute, capped at 60 time XP per day; scaled goal bonuses once daily; 7/30 scheduled-day milestone bonuses once per reader. Rest days never advance or reset streaks (ordinary time/goal XP on rest days is provisional). A missed scheduled day resets the streak after that day ends. Changes start tomorrow. Legacy ID-bearing sessions count toward local rewards, and sessions use their finish day. Book completion is self-reported and requires linked reading history. Badge windows and thresholds are demo choices. Local rewards cannot qualify for public leaderboards; device-clock and browser storage can be manipulated.

## Shareable session cards

After page logging or skip, the completion screen shows a locally rendered PNG preview. Switch between 1080 × 1080 (Post) and 1080 × 1920 (Story), then Save image or Share card. The native share sheet is used when file sharing is supported; otherwise the image downloads. The card includes only its visible title/author, catalogue cover or placeholder, logged time, earned XP, scheduled streak, optional logged page difference, milestone, and session day. No private captures, user IDs or notes are included. No automatic posting, no AI or server request; an anonymous public cover image request may occur. If cross-origin cover loading fails, a placeholder is rendered. Closing the result screen returns to the existing local reading flow.
