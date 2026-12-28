# Product specification — Unread

## Problem and promise

Physical books lack a satisfying feedback loop for readers who want to build a habit. Unread helps people track time, see progress, celebrate achievement and maintain social accountability. The book remains the experience; Unread is the motivation. North star: weekly reading days per active reader.

Target: readers who want to finish more physical books, including beginners and established readers. Primary job: when I want to make reading regular, help me set manageable goals, track and celebrate progress, so I can finish more books. Push: unfinished books and inconsistent habits. Pull: visible progress and friendly competition. Anxiety: speed judgment and missed days. Habit: chosen reading days and a regular time slot.

## Core loop

1. Open as a guest without registration; optionally select a book, choose planned weekdays, daily duration and annual book goal, or skip straight to Home.
2. Start session; pause/resume; finish and optionally log pages.
3. Optionally record a reflection or photograph a passage; review/edit extracted text.
4. Save session, award XP, update scheduled streak and progress, unlock achievements.
5. Reveal a shareable session card immediately. Share/save only by choice or return home.
6. Monthly Wrapped reveals meaningful, evidence-grounded patterns across past sessions, books and approved captures. Weekly recaps are optional after the MVP.

Two hero moments: a shareable activity card after every completed session; a periodic AI reading story that helps readers discover something about themselves. A session card can include duration, book title/cover, XP, streak, pages if logged, and optional deliberately selected capture/achievement.

## Balanced MVP

**Must work:** sign-in-free guest access, real book search, reading queue/history, timer, page progress, scheduled weekdays, daily and yearly goals, XP, streaks, levels, badges, friend discovery and following, friends/global XP and streak leaderboards, optional Sarvam voice transcription/photo text extraction, monthly AI recaps, actual card export.

**Not in MVP:** Google sign-in or mandatory registration, activity feed, likes/comments, clubs/challenges/leagues, streak freezes, an e-reader, book-summary replacement for books, standalone knowledge management, annual Wrapped. Optional if time: reminders, profile customisation, extra cards, weekly recap.

Navigation: Home (today, streak, current book, annual goal, recent activity, recap); Library (reading/up next/finished, details and private captures); central Read action (setup/timer/log/capture/reward/share); Compete (friends/global, XP/streak, week/month XP, find/follow); You (stats/history/levels/badges/settings/recap archive). Recaps are not a separate tab.

## XP and fairness — locked

Pages and reading speed do not award XP. Time awards 1 XP per whole minute, capped at 60 time XP per local day. Extra time is logged but does not give more time XP. The selected duration's bonus is awarded once daily when cumulative qualifying time reaches it.

| Daily goal (min) | Bonus XP | Total at goal |
|---:|---:|---:|
| 5 | 10 | 15 |
| 10 | 18 | 28 |
| 15 | 25 | 40 |
| 20 | 30 | 50 |
| 30 | 40 | 70 |
| 45 | 45 | 90 |
| 60 | 50 | 110 |

- Book completed: +50 once per book completion; validate completion and prevent farming.
- Streak milestones: +50 for 7 qualifying scheduled reading days; +200 for 30, each once per reader.
- Never award XP for sharing, AI capture, following or pages. No overlapping sessions, client-supplied XP or duplicate reward transactions.
- Goal changes apply the next local day. Planned weekdays define streak obligations (e.g., Mon–Fri: weekends are rest days; they neither increment nor break the streak). Meeting the goal on each scheduled day advances the streak. Missing a scheduled day resets it, not lifetime XP or records. Off-day reading still logs progress and earns ordinary eligible time/goal XP; off-days do not advance scheduled streaks. This last off-day reward rule is an implementation proposal to confirm before shipping.
- Use an IANA timezone; calculate day boundaries and grant records server-side. Proposed: schedule changes take effect the next local day and never retroactively repair a missed day; review tie-break and crossing-midnight policies before implementation.
- Show current, best and calendar; milestone targets 3, 7, 14, 30, 50, 100, 365. No freezes.
- Leaderboards: weekly/monthly XP independently from lifetime XP; current streak separately. Friends vs global. Explain that physical reading is self-reported, not objectively verified.
- Public profiles expose public progress only, subject to privacy. Captures and reflections are private by default. Hackathon guest access requires no email or password; device-local records are isolated per browser. Before cloud sync, use an automatically provisioned, securely authenticated anonymous identity, not a shared user ID or an unverified client ID. Public competition requires server-owned reward data. Until that backend exists, label local or seeded competition as demo-only.

| Level | Lifetime XP | Title |
|---:|---:|---|
| 1 | 0 | Beginner |
| 2 | 250 | Explorer |
| 3 | 750 | Regular |
| 4 | 1,500 | Enthusiast |
| 5 | 3,000 | Bibliophile |
| 6 | 6,000 | Scholar |
| 7 | 12,000 | Master |
| 8 | 25,000 | Legend |

Badge concepts: First Chapter, On Fire, Unstoppable, Early Bird, Night Owl, Finisher, Bookworm, Dedicated, Champion. Exact early/late windows and award edge cases are open engineering decisions.

## AI boundaries

A: transcribe optional voice reflection, allow review; B: extract text from an optional image of a passage, review and associate with book/session; E: discover recurring themes and reading rhythms across real records, not invented traits. Reader identity is a playful interpretation, not assessment. Exact counts come from application data, never LLM arithmetic. Sparse data: factual summary only, clearly say deeper insights need more history. AI failure does not block saving, XP or sharing a basic card. Never share private captures without explicit selection.

## Validation

Riskiest product guess: celebrating physical reading encourages return and sharing. Before building much, observe one reader using onboarding and first-session flow; ask if they would return tomorrow or share. Test 5 vs 30-minute goals, weekend schedules, privacy and card comprehension. Then test with ten actual people if possible. No user testing or traction is claimed to date.

