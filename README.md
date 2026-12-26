# Math World · 数学世界

A bilingual (中文 / English) math lesson site. Each lesson has short explanations, hands-on visuals,
one or two interactive problems per idea, an optional challenge section and a parent tip per section.

Plain HTML, CSS and JavaScript with no build step. Accounts use a small API (`api/`) and a Postgres database.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:8765. Accounts made locally stay in `.dev-db/` and never reach the real site.

## Check the lessons

```bash
node --test
```

This checks the arithmetic helpers, that every exercise answer matches its expression, that both
languages are present, and that each lesson follows the section structure.

## Layout

- `index.html`: home page (carry on, pick a grade, lesson path)
- `assets/core/catalog.js`: every grade, unit and lesson in learning order; add new lessons here
- `lessons/`: one page per lesson
- `assets/core/`: answer checking, exact decimal arithmetic, language toggle, progress
- `assets/widgets/`: ten frame, number bond, number line, line-up, two ten frames, number cards, hundred grid, place-value chart, written arithmetic
- `assets/core/store.js`, `account.js`, `merge.js`: progress on this device, syncing it with the account, combining two copies
- `api/`: register, log in, change PIN, save progress; `api/_lib/setup.js` creates the tables on each deployment
- `scripts/admin.mjs`: list students, reset a PIN, delete an account
- `docs/`: design notes and the implementation plan
