# SDD ledger — plan: docs/2026-12-09-math-site-plan.md
Ruling: not a git repo, so no worktree/commits and the git-based ledger scripts are skipped; this file is the ledger — nothing to branch from — cost: no per-task diff history.
Ruling: user was not asked to pick execution method; running inline — session rules say not to spawn agents unasked — cost: final review is a self-review.
Ruling: mq-fill hints are hint-zh/hint-en attributes instead of slot children — shorter lesson markup — cost: hints cannot contain rich HTML.
Ruling: test command is `node --test` (auto-discovery) not `node --test tests/` — Node 26 treats the directory as one failing file; added package.json with type=module so .js files import as ES modules — cost: none.
Task 1: complete (tests: node --test -> 9/9 pass)
Task 2: complete (shell verified in browser through lesson 1; tests: node --test -> pass)
Ruling: no throwaway _demo.html; the shell was verified with lesson 1 itself — same checks, one less file — cost: none.
Task 3: complete (lesson 1; browser: blank/abc not counted, full-width digit accepted, 3 wrong reveals, language switch keeps input, reload restores, 375px no overflow)
Ruling: ten-frame "flip" swaps the two groups' places (caption 3+4 -> 4+3) instead of swapping colours — swapping colours left the caption unchanged — cost: none.
Task 4: complete (lesson 2; browser: all 12 exercises solved, all-done banner shown)
Task 5: complete (lesson 3; browser: grids, place-value chart, fraction answer, zoom to 0.001 with exact labels)
Ruling: division demo is short division (remainders written small) rather than full long division — far simpler to read on a phone; parent tip says so — cost: differs from the school layout if school requires long division.
Task 6: complete (lesson 4; browser: all four written forms step to the right answer, x10 / ÷10 shift, area model)
Task 7: complete (tests: node --test -> 32/32 pass; console clean on all pages; home page shows progress)
Final review: self-review (no subagent dispatched). Not exercised: localStorage unavailable (guarded by try/catch, not run); a real touch device; a real child timing 30 minutes.
Final: minor (deferred): number-line labels are about 10px on a 375px phone.
Final: minor (deferred): a restored mq-task shows "done" but its widget returns to the starting state.
Final: minor (deferred): fraction answers must match as written (9/10), so 90/100 is marked wrong.
