# Design specification

Figma: Unread / High-fi v1.0 (84 screens, separate from unchanged Low-fi v1.0). Source UI kit: Stride — Running Coach App UI Kit (Community). Use the project's access-controlled Figma file as layout evidence; no private file links or third-party artwork are embedded in this public repository.

## Visual language

Dark athletic editorial, reading-first; generous whitespace, minimal explanatory text, mobile controls. Use the kit's Geist typeface and palette, expressed in original Unread layouts. Avoid generic dropdowns or redundant stacked cards.

| Token | Value |
|---|---|
| Background | #111111 |
| Dark variant | #0E0E0E |
| Surface | #1A1A1A |
| Raised | #2A2A2A |
| Lines | #333333 |
| Primary text / inverse action | #FFFFFF |
| Secondary text | #A3A3A3 |
| Blaze | #EE5A2B |
| Blaze deep | #C2421A |
| Accent text on dark | #F28B66 |
| Light ground | #F5F5F4 |
| Light accent tint | #FBE6DE |

Action gradient from kit: #FFA463 → #EE5A2B → #C93218 (use sparingly for Read/session/share actions; inverse white pill for other primary actions). Verify actual text contrast on gradients; avoid tiny text in accent. Radii: 4 progress bars/book covers, 14 tiles, 22/24/28 cards, 999 pill.

Typography: Geist Light for large timer (~84px), Regular display 42, Semibold 36/30, regular/semibold 26/22/20/17, Medium 15 and 12–14 labels. Scale for responsive layout; body text and interactive labels must remain legible. Large headings tight tracking, normal body line-height. Use 24px screen gutters; 18–24px section gaps vs the denser kit. 48–58px control heights and visible focus; floating five-tab navigation with central Read action. No scroll clipping of controls/keyboard; account for safe-area insets.

## Screens and states

- Welcome: "Make reading a habit worth celebrating." Guest access with a prominent skip-to-app action; no email, password or Google sign-in.
- Book selection/search: results, no results, loading/error, select current book and queue.
- Weekly schedule: weekday tiles and clear rest-day rule (Mon–Fri example). Daily goal: duration grid, annual goal, ready screen. Validation/selection state.
- Home: first visit, returning, goal completed. Featured today metric/CTA, schedule, book progress, annual goal, history, recap.
- Read: book/duration setup; large active/paused timer; page log; optional capture choice, voice recording/review, photo capture/review, permission denied/error/skip. Real saved-session outcome, reward card, share template and export result/failure.
- Library: Reading, Up next, Finished, empty states; overview, sessions and private captures; search/add/move/complete states.
- Compete: friends/global; XP/streak; week/month XP; top-three podium, user rank; empty/no friends, search, public profiles, follow/unfollow.
- You: dashboard, history/detail, statistics, levels, badges, settings; weekly schedule, daily goal, annual target and privacy.
- Wrapped: archive empty/available/loading/insufficient-data/error; achievements, rhythm, consistency, theme, reader identity and summary; individual/share-summary previews.

## Two hero moments

Session cards use a book-cover-led visual, oversized independent metrics, optional achievement, explicit private-content preview. Readable as an exported image. Wrapped stories use a seven-step progress treatment, large insights, factual data visualisation, and share-by-choice. Copy should be specific, short and human. Do not put filler explanatory text on every heading.

Book cover thumbnails are illustrative in the current high-fi; replace with authorized catalogue cover assets and a fallback. High-fi prototype connections are not fully rewired or end-to-end tested. Final logo/asset licensing remains open.


Catalogue picker: shared cover-led search on guest onboarding, session setup, and library add. Compact four-column grid on typical phones, three narrow, five at 480px; two-line title, small author, accessible full title, selected-book preview with Change. Manual title only as fallback.

Session card: dark editorial PNG with oversized time, XP and streak, book-cover-led layout and optional goal milestone/pages. Square Post and 9:16 Story formats; exact rendered image is the preview. Explicit share and save actions, placeholder if cover is inaccessible, native sharing only where supported. No private captures are added by default.

Private capture after session card: two tiles for reflection/highlight, explicit transmission action, editable result, private save and return. Wrapped in You: factual month cards and a distinctly labelled fictional example; candidate insights require review/edit/approval before entering the story and saving an image. Public static host shows honest unavailable state.
