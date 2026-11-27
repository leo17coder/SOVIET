# SOVET: Council Kit

*"Soviet" comes from the Russian* sovet*, meaning "council". This tool is for any council.*

A phone-first web app for running a small council meeting (3 to 25 members), for example a housing co-op board, a club committee, a student council or a startup board. One person holds the phone, or it gets passed around, and you come out with clean minutes.

It is one self-contained HTML file. It works offline, needs no backend and has no sign-up. Data stays in the browser.

## Features

- **Council:** members, present/absent toggles, and a quorum rule (more than half, or a custom number), with a live quorum badge.
- **Agenda:** add, edit and reorder items; mark each Open, Discussed or Deferred; add notes per item.
- **Floor:** a speaker queue with an optional per-speaker timer (1, 2, 3 or 5 min).
- **Motions:** proposer and seconder; voting by tally or roll call; a CARRIED or FAILED result. Voting is blocked without quorum.
- **Minutes:** generated automatically. Copy them or download them as .txt. The last 10 meetings are archived.

## Decision rules

| Rule | Carried when |
|---|---|
| Simple majority | Yes > No (abstentions ignored; a tie fails) |
| Absolute majority | Yes > half of the members present |
| Two-thirds | Yes ≥ ⅔ of (Yes + No), with at least one Yes or No vote |
| Consensus | No = 0 and at least one Yes (abstain = stand aside) |

Default quorum: more than half of all members are present.

## Use it

Open `index.html` in any modern browser. On a phone, host it (for example with GitHub Pages: Settings → Pages → deploy from `main`) and add it to your home screen.

## Tests

```sh
node tests/logic_test.mjs    # decision rules, quorum, vote caps (snapshot of the logic block)
node tests/review_test.mjs   # independent review tests, read straight from index.html
```

The app was also tested in headless Chromium at a 360×740 phone size. That covered every tab, no horizontal scroll, tap targets of at least 44px, WCAG AA contrast, escaped user input, a reload mid-vote, and storage being unavailable (e.g. Safari private mode).
