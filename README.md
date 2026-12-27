# Unread

**Read more, more consistently.** Unread is a mobile-first social reading tracker for physical books, built for the Sarvam AI hackathon.

Track reading sessions, set a realistic weekly schedule and daily goal, celebrate progress, compete with other readers, and discover patterns in your reading through optional AI-assisted reflections and highlights.

## Status

Early development. Product and high-fidelity designs are complete. The public repository currently contains the project specification, implementation plan, and an independent Sarvam API proof of concept. The first live recap request succeeded with synthetic data; editorial quality is being refined. Voice/photo live checks, the full app, and deployment are still pending.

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
