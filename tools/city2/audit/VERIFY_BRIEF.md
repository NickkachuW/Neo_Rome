# Verifying an audit round: brief for a judge

You did not write any of the fixes. Your job is to judge honestly, from photos only, whether the spots the reviewers
flagged in round `<round>` of the Neo Rome road audit look better now.

Read `tools/city2/audit/BRIEF.md` (what the game is, what counts as wrong, odd and ok, what is intended) and look at
`tools/city2/audit/examples.png` (the calibration). Then read the pages `tools/city2/audit/<round>/pairs/P_NN.png`
you are given. Each row is one spot: its id, the reviewer's verdict and sentence, then four photos from exactly the
same cameras: BEFORE from above, AFTER from above, BEFORE at street level, AFTER at street level. Full-size photos are
`<round>/img/<id>_a.png`, `_s.png` (before) and `<round>/after/<id>_a.png`, `_s.png` (after); open them when the page
is too small to judge.

For each spot decide:
- `result`: `fixed` (the fault the reviewer named is gone), `better`, `unchanged`, `worse`, or `cannot-tell`.
- `now`: how the spot looks now, graded like a fresh reviewer: `ok`, `odd`, `wrong` or `inconclusive`.
- `note`: one plain sentence, especially for anything NEW that looks wrong in the after photos (a fix can break
  something next to the spot): say so even when the named fault is gone.

Do not start any browser or script that renders. Write `tools/city2/audit/<round>/verify_<your part>.json`:
`[{"id": "...", "result": "...", "now": "...", "note": "..."}]`, one per spot on your pages. Finish with counts of
`result` and `now`, the five clearest improvements, and every spot that got worse or shows something new.
Be calibrated: neither generous to the fixers nor harsh to prove independence.
