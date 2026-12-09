# Math Site (Phase 1: four trial lessons) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static bilingual (中/EN) math lesson site with four interactive lessons: G1 addition within 10, G1 subtraction within 10, G4 decimals, G4 decimal operations.

**Architecture:** Plain HTML pages, one per lesson, sharing one stylesheet and a small set of ES-module custom elements (exercises + visual widgets). Pure logic (decimal arithmetic, answer checking, column-arithmetic step generation) lives in DOM-free modules tested with `node --test`. No build step, no backend; language and progress persist in `localStorage`.

**Tech Stack:** HTML, CSS, vanilla JS (ES modules, custom elements), inline SVG, Node ≥ 18 built-in test runner. No dependencies.

**Spec:** `docs/2026-12-09-math-site-design.md`

## Global Constraints

- Root: `sessions/math_site/project/`. All paths below are relative to it.
- No frameworks, no bundler, no npm dependencies, no CDN scripts.
- Not a git repo: no commit steps. Each task ends with its verification instead.
- All explanations and problems are original. Nothing copied from Singapore Math or AoPS texts.
- Every user-visible string exists in both zh and en. Math terms show both languages on first appearance.
- Per knowledge point: 1–2 exercises. Per lesson: 1 advanced section, 1–2 capstone problems. Target 30 minutes.
- Wrong answer → hint, not the answer. The answer is revealed only after 3 wrong tries.
- Tap targets ≥ 44px; G1 lessons ≥ 56px. Layout works from 360px to desktop, no horizontal page scroll.
- No float arithmetic on decimals anywhere: use `core/decimal.js`.
- `localStorage` access wrapped in try/catch; pages work without it.

## Review Focus

1. Child types a correct answer in another form (`0.50` for `0.5`, `.5`, full-width digits `７`, trailing spaces) → accepted.
2. Child types non-numbers or leaves blank and presses Check → gentle prompt, not counted as a wrong try.
3. Language switched mid-lesson → typed answers, widget state and progress are kept.
4. Decimal float traps (`0.1+0.2`, `0.7×3`, `1.2÷4`) → exact results everywhere, including displayed widget labels.
5. Tap/drag on a touch screen (no hover, no mouse) → every widget fully operable by tap alone.

## File Structure

```
index.html                       home: lessons grouped by grade
lessons/g1-addition-within-10.html
lessons/g1-subtraction-within-10.html
lessons/g4-decimals.html
lessons/g4-decimal-operations.html
assets/lesson.css                all shared styling; body.g1 / body.g4 themes
assets/core/decimal.js           exact decimal arithmetic (pure)
assets/core/check.js             answer normalisation + comparison (pure)
assets/core/column.js            column-arithmetic step generation (pure)
assets/core/i18n.js              language toggle
assets/core/progress.js          per-lesson progress store + bar
assets/core/exercises.js         <mq-fill>, <mq-choice>, <mq-task>
assets/core/lesson.js            entry module: imports everything, boots page
assets/widgets/ten-frame.js      <mq-ten-frame>
assets/widgets/number-bond.js    <mq-number-bond>
assets/widgets/number-line.js    <mq-number-line>
assets/widgets/hundred-grid.js   <mq-hundred-grid>
assets/widgets/place-value.js    <mq-place-value>
assets/widgets/column-calc.js    <mq-column-calc>
tests/decimal.test.mjs
tests/check.test.mjs
tests/column.test.mjs
tests/lessons.test.mjs           scans lesson HTML: answers vs expr, zh/en parity
```

---

### Task 1: Pure logic — decimals and answer checking

**Files:** Create `assets/core/decimal.js`, `assets/core/check.js`, `tests/decimal.test.mjs`, `tests/check.test.mjs`

**Interfaces — Produces:**
- `decimal.js`: a decimal is the string form (`"0.37"`). Exports
  `add(a,b)`, `sub(a,b)`, `mul(a,b)`, `div(a,b)` (throws `RangeError` if the quotient does not terminate within 6 places), `cmp(a,b) -> -1|0|1`, `round(a, places)` (half up), `norm(a)` (canonical: no trailing zeros, leading `0`, `"-0"`→`"0"`), `evalExpr(str)` (supports `+ - * / ( )`, also `× ÷ −`; returns canonical string). All take/return strings; internally BigInt scaled integers.
- `check.js`: `parseAnswer(raw) -> string|null` (trim, full-width→ASCII, `.5`→`0.5`, strips thousands spaces; `null` if not a number); `isCorrect(raw, expected) -> boolean|null` (`null` = not a number, i.e. don't count the try); expected may be a number string, or `a/b` fraction compared exactly as written after trim.

- [ ] **Step 1: Write failing tests.** `decimal.test.mjs` asserts: `add("0.1","0.2")==="0.3"`; `sub("5","1.25")==="3.75"`; `mul("0.7","3")==="2.1"`; `mul("0.3","0.4")==="0.12"`; `div("1.2","4")==="0.3"`; `div("7","4")==="1.75"`; `div("1","3")` throws RangeError; `cmp("0.5","0.50")===0`; `cmp("0.37","0.4")===-1`; `round("2.45",1)==="2.5"`; `round("3.5",0)==="4"`; `norm("00.50")==="0.5"`; `evalExpr("3+4")==="7"`; `evalExpr("2.4 × 3 − 0.2")==="7"`; `evalExpr("(1.5+0.5)÷4")==="0.5"`.
  `check.test.mjs` asserts: `isCorrect("0.50","0.5")===true`; `isCorrect(" .5 ","0.5")===true`; `isCorrect("７","7")===true`; `isCorrect("8","7")===false`; `isCorrect("","7")===null`; `isCorrect("abc","7")===null`; `isCorrect("37/100","37/100")===true`; `isCorrect("3/10","37/100")===false`.
- [ ] **Step 2:** Run `node --test tests/` → fails (modules missing).
- [ ] **Step 3:** Implement both modules.
- [ ] **Step 4:** Run `node --test tests/` → all pass.

### Task 2: Page shell — styles, language toggle, progress, exercises, home page

**Files:** Create `assets/lesson.css`, `assets/core/i18n.js`, `assets/core/progress.js`, `assets/core/exercises.js`, `assets/core/lesson.js`, `index.html`, `tests/lessons.test.mjs`; preview config `.claude/launch.json` serving `project/` with `python3 -m http.server`.

**Interfaces — Produces:**
- **Bilingual markup:** any element with `lang="zh"` or `lang="en"` is shown only when `<html data-lang>` matches. `i18n.js` exports `initLang()`: reads `localStorage["mq.lang"]` (default `zh`), sets `html[data-lang]`, wires `<button class="lang-toggle">`. Switching only flips the attribute (no re-render).
- **Lesson page skeleton** (every lesson uses exactly this):
  ```html
  <body class="g1|g4" data-lesson="g1-addition-within-10">
    <header class="lesson-head">…grade, title, minutes, lang-toggle…</header>
    <nav class="progress"></nav>
    <main>
      <section class="goals">…</section>
      <section class="kp" id="kp1">  <!-- one per knowledge point -->
        <h2>…</h2> <div class="explain">…</div> <div class="visual">…widget…</div>
        <div class="practice">…exercises…</div>
        <details class="parent-tip">…</details>
      </section>
      <section class="kp advanced" id="adv">…</section>
      <section class="kp capstone" id="cap">…</section>
      <section class="summary">…</section>
    </main>
    <script type="module" src="../assets/core/lesson.js"></script>
  </body>
  ```
- **Exercises** (`exercises.js`), all dispatch bubbling `mq-result` `{detail:{correct:boolean}}` once solved and get class `solved`:
  - `<mq-fill answer="7" expr="3+4">` renders a number input + Check button. Optional child `<span slot="hint" lang="zh|en">`. `expr` is for the test only.
  - `<mq-choice>` containing `<button data-correct>` / `<button>` options.
  - `<mq-task for="widgetId" answer="0.37">` renders a Check button; compares `document.getElementById(for).value` with `answer` via `isCorrect`.
  - Behaviour: `isCorrect===null` → "请输入一个数 / Type a number", not counted. Wrong → shake + hint. 3rd wrong → reveal answer, mark solved (counts as done, no star). Correct → star + short praise.
- **Widget contract** (all widgets in later tasks): a custom element with a string `value` property and a bubbling `change` event; `readonly` attribute disables interaction; labels inside use the bilingual markup.
- `progress.js`: `initProgress(lessonId)` renders one dot per `section.kp` in `nav.progress`, marks a section done when all its exercises are solved, stores `localStorage["mq.progress."+lessonId]` as `{solved:[exerciseIndex…]}` and restores solved state on load. Home page reads the same keys to show "x / n".
- `lessons.test.mjs`: for every `lessons/*.html`: (a) each `mq-fill`/`mq-task` with `expr` satisfies `cmp(evalExpr(expr), answer)===0`; (b) count of `lang="zh"` elements equals count of `lang="en"`; (c) each `section.kp` not `.capstone` has 1–2 exercises, `.capstone` has 1–2; (d) exactly one `.advanced` section. Regex-based scan, no DOM library.

- [ ] **Step 1:** Write `lessons.test.mjs` (passes vacuously with zero lessons; run it).
- [ ] **Step 2:** Implement css, i18n, progress, exercises, lesson.js, index.html (four lesson cards under "一年级 / Grade 1" and "四年级 / Grade 4").
- [ ] **Step 3:** Add a throwaway `lessons/_demo.html` with one of each exercise type; in the browser verify: toggle language keeps typed input; `0.50`/`.5`/`７` accepted; blank Check not counted; 3 wrong reveals; reload restores solved state; 360px width has no horizontal scroll; console clean. Delete `_demo.html`.

### Task 3: G1 widgets + Lesson 1 (addition within 10)

**Files:** Create `assets/widgets/ten-frame.js`, `number-bond.js`, `number-line.js`, `lessons/g1-addition-within-10.html`

**Interfaces — Produces:**
- `<mq-ten-frame count="3" colors="2">`: 2×5 grid; tap an empty cell adds a counter, tap a counter removes it; with `colors="2"` a colour switch lets the child place two colours. `value` = total count; `parts` = `[a,b]`. Attribute `mode="remove"`: starts with `count` counters, tap crosses one out; `value` = remaining.
- `<mq-number-bond whole="7" a="3" b="?">`: SVG whole-and-two-parts; any of the three may be `?`, rendered as a tappable stepper (− n +, range 0–10). `value` = the `?` value.
- `<mq-number-line min="0" max="10" start="3" dir="forward|back">`: SVG line with ticks; tapping "jump" button moves the frog one step in `dir` and draws an arc; reset button. `value` = current position; `jumps` = number of jumps. (Task 5 extends this element with decimals/zoom; keep tick generation in one function.)

**Lesson content (30 min, body.g1):**
1. 数的分与合 Number bonds — ten-frame two colours; bond 5 = 2 + ?; bond 7.
2. 加法是合起来 Adding = putting together — `+`, `=`; 3 + 2 with ten-frame.
3. 接着数 Counting on — number line from the bigger number; 6 + 3.
4. 交换加数 Turn-around facts — 3+4 = 4+3 shown by flipping ten-frame colours.
- Advanced: missing addend 3 + □ = 8; make 10 (pairs to 10).
- Capstone: 2 short story problems (one combining bond + counting on).
- Summary; parent tip in each section (what to say, common mistake).

- [ ] **Step 1:** Implement the three widgets.
- [ ] **Step 2:** Write the lesson page.
- [ ] **Step 3:** `node --test tests/` passes (answers vs expr, zh/en parity, exercise counts).
- [ ] **Step 4:** Browser: do the whole lesson in zh, then en; every exercise right, wrong and hint path; touch-size check at 360px and tablet width; console clean.

### Task 4: Lesson 2 (subtraction within 10)

**Files:** Create `lessons/g1-subtraction-within-10.html` (reuses Task 3 widgets)

**Lesson content:**
1. 减法是拿走 Taking away — `−`; ten-frame `mode="remove"`; 7 − 2.
2. 用分合做减法 Subtract with a number bond — whole and one part known.
3. 倒着数 Counting back — number line `dir="back"`; 9 − 3.
4. 加减一家 Fact family — 3+4=7, 4+3=7, 7−3=4, 7−4=3 from one bond.
- Advanced: □ − 3 = 4, 8 − □ = 5; how many more / fewer (two rows of counters).
- Capstone: 2 story problems, one mixing + and −.

- [ ] **Step 1:** Write the lesson page.
- [ ] **Step 2:** `node --test tests/` passes.
- [ ] **Step 3:** Browser walkthrough as in Task 3 Step 4.

### Task 5: G4 decimal widgets + Lesson 3 (decimals)

**Files:** Create `assets/widgets/hundred-grid.js`, `place-value.js`; modify `number-line.js`; create `lessons/g4-decimals.html`

**Interfaces — Produces:**
- `<mq-hundred-grid mode="tenths|hundredths" value="0.3">`: 10×10 square; in `tenths` mode a tap fills/unfills a whole column, in `hundredths` a tap on cell k fills cells 1..k (tap the last filled cell to step back one). Live caption shows fraction and decimal (`37/100 = 0.37`). `value` = decimal string.
- `<mq-place-value value="23.45" places="2" editable>`: table with columns 十 / 个 / . / 十分位 / 百分位 (/ 千分位 when `places="3"`), bilingual headers; `editable` gives each digit a stepper; method `shift(n)` slides digits n places (used in Task 6). `value` = decimal string.
- `<mq-number-line>` additions: `step="0.1|0.01|0.001"`, `mark` (tap a tick to place a marker; `value` = marked number), `zoom` attribute adds a "放大 / Zoom in" button that replaces the range with the interval between two neighbouring ticks at 10× finer step. All tick values via `decimal.js`.

**Lesson content (30 min, body.g4):**
1. 十分位 Tenths — grid tenths; 3/10 = 0.3.
2. 百分位 Hundredths — grid hundredths; shade 0.37; 0.3 = 0.30.
3. 数位表 Place value — digits of 23.45; value of a digit.
4. 小数和分数 Decimals ↔ fractions — denominators 10 and 100, incl. mixed numbers (2 7/10 = 2.7).
5. 比较和排序 Compare and order — 0.5 vs 0.45 using two grids; line up the places.
6. 四舍五入 Rounding — to whole number and to 1 decimal place on the number line.
- Advanced: thousandths; zooming number line — there is always a decimal between two decimals.
- Capstone: 2 problems (e.g. order race times and round; a "which is bigger" trap like 0.8 vs 0.75).

- [ ] **Step 1:** Implement/extend the widgets.
- [ ] **Step 2:** Write the lesson page.
- [ ] **Step 3:** `node --test tests/` passes.
- [ ] **Step 4:** Browser walkthrough (zh + en, right/wrong/hint, 360px, console clean); confirm no float artefacts in any caption or tick label.

### Task 6: Column arithmetic + Lesson 4 (decimal operations)

**Files:** Create `assets/core/column.js`, `tests/column.test.mjs`, `assets/widgets/column-calc.js`, `lessons/g4-decimal-operations.html`

**Interfaces — Produces:**
- `column.js`: `columnSteps(op, a, b) -> {rows:string[], result:string, steps:Step[]}` where `op ∈ "+","-","*","/"`, `a` decimal string, `b` decimal string for `+`/`-` and a 1-digit whole number for `*`/`/`. `rows` are the operands padded with zeros to equal decimal places. `Step = {col:number, write:string, carry?:string, borrow?:boolean, zh:string, en:string}` in the order a child works (right-to-left for + − ×, left-to-right for ÷; a first step for "align the points / pad with 0", a final step for placing the point).
- `<mq-column-calc op="+" a="2.35" b="1.8">`: renders the written layout; "下一步 / Next" reveals one step with its sentence; "重来 / Reset". `value` = result once all steps shown, else `""`.

- [ ] **Step 1: Failing tests** in `column.test.mjs`: `columnSteps("+","2.35","1.8")` → `rows` `["2.35","1.80"]`, `result` `"4.15"`, some step has `carry:"1"`; `columnSteps("-","5","1.25")` → `rows` `["5.00","1.25"]`, `result` `"3.75"`, some step has `borrow:true`; `columnSteps("*","0.7","3").result==="2.1"`; `columnSteps("*","2.46","4").result==="9.84"`; `columnSteps("/","1.2","4").result==="0.3"`; `columnSteps("/","7.5","6").result==="1.25"`; for 20 fixed operand pairs per op, `result` equals the matching `decimal.js` function; every step has non-empty `zh` and `en`.
- [ ] **Step 2:** Run → fails. Implement `column.js`. Run → passes.
- [ ] **Step 3:** Implement `column-calc.js`.
- [ ] **Step 4:** Write the lesson (body.g4):
  1. 小数加法 Adding — line up the points; 2.35 + 1.8.
  2. 小数减法 Subtracting — pad with 0, regroup; 5 − 1.25.
  3. 小数 × 一位整数 — 0.7 × 3 as repeated tenths on the grid, then written form 2.46 × 4.
  4. 小数 ÷ 一位整数 — 1.2 ÷ 4 as sharing 12 tenths, then written form 7.5 ÷ 6.
  5. 估算检查 Estimate to check — round first; spot the misplaced point.
  - Advanced: ×10, ×100, ÷10, ÷100 with `<mq-place-value>` `shift`; area-model preview of 0.3 × 0.4 on the hundred grid.
  - Capstone: 2 multi-step money/length problems.
- [ ] **Step 5:** `node --test tests/` passes; browser walkthrough as before.

### Task 7: Whole-site check

- [ ] **Step 1:** `node --test tests/` → all pass.
- [ ] **Step 2:** From `index.html`, open each lesson, both languages; progress shows on the home page after finishing one; with `localStorage` disabled (private window or stubbed to throw) pages still work.
- [ ] **Step 3:** Review Focus items 1–5 each tried once on a G1 and a G4 lesson.
- [ ] **Step 4:** Screenshots of each lesson for the user.
