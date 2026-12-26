# Math World · 数学世界

A bilingual (中文 / English) math lesson site. Each lesson has short explanations, hands-on visuals,
one or two interactive problems per idea, an optional challenge section and a parent tip per section.

Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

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
- `docs/`: design notes and the implementation plan
