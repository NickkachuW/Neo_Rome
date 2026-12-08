# Fixing one cause from an audit round: brief for a fixer

You fix ONE cause of road problems in Neo Rome (a single-file three.js r128 city game built from `src/js`). Other
fixers work on other causes at the same time in their own clones, so stay inside the files and functions you are
given; if you must touch something else, keep it minimal and say so in your report.

## Ground rules

- You work in your own clone (path given to you). Read `README.md` and `docs/ARCHITECTURE.md` there first, then only
  the files your task touches. Never hand-edit `dist/`. `src/js/07-buildings/*` are pieces of one function.
- The game is deterministic: variety comes from `hash2()` of positions, never `Math.random`.
- The fix must be general (in the game's code or the city generator), not a patch for single coordinates, unless
  your task says the plan itself is at fault. It must not change how the other cities look where the fault does not
  occur.
- `src/js/02-cities/river-city.js` is generated: change `tools/city2/design.py` or `export.py` and run
  `python3 tools/city2/design.py && python3 tools/city2/export.py && npm run format`, never edit it by hand.
- Do not publish, do not push, do not run `git` in any other folder. Commit in your clone on the branch you are
  given, with a clear message.

## The one browser

Only one headless browser can run on this machine. Every test tool waits for a machine-wide lock, so a command may
sit silent for many minutes while another agent renders: that is normal. Give render commands a long timeout
(600000 ms) and never kill and retry them in a loop. Batch your spots into one run (a run costs about 40 s to load
the city plus about 15 s a spot) and render only when you have a real change to look at.

## Looking at your spots

The round's files are in the main repo (read-only for you): `/home/claude/neo_rome/tools/city2/audit/r1/` with
`spots.json` (id, x, y, kind, roads, note), `findings_<Q>.json` (what the reviewers said), `cams.json` (the saved
camera of every spot) and `img/<id>_a.png` (from above) and `img/<id>_s.png` (street level): the BEFORE photos.

To photograph spots again from exactly the same cameras with your code (run inside your clone):

    python3 - <<'PY'
    import json
    ids = ['over-2631-684', 'over-2549-723']            # your spots
    s = json.load(open('/home/claude/neo_rome/tools/city2/audit/r1/spots.json'))
    json.dump([x for x in s if x['id'] in ids], open('/tmp/<you>_spots.json', 'w'))
    PY
    SPOTS=/tmp/<you>_spots.json IMG=/tmp/<you>_after CAMS=/home/claude/neo_rome/tools/city2/audit/r1/cams.json \
      python3 tools/city2/audit_render.py

(Delete an image to have it taken again; existing ones are skipped.) For a camera of your own, write lines
`<name> x z y yaw pitch` into `tools/city2/audit/<round dir of your own, e.g. fx>/extra_me.txt` and run
`ROUND=fx python3 tools/city2/audit_extra.py`; images land in `tools/city2/audit/fx/img/extra_<name>_<n>.png`
(y under 10 means metres above the ground there; yaw 0 looks east along +x, 1.57 south along +z; pitch negative
looks down). Positions on the map are x (east) and z (south) in metres; `spots.json` calls z `y`.
Read the images with your image-reading tool and judge them honestly; a fix is done when the AFTER photos show the
fault gone and nothing new broken around it.

## Before you finish

1. `npm run format`, then `npm run check -- show` and `npm run check -- river` (do NOT pass `--accept`; just report
   the summary lines and any errors: changed numbers are expected when geometry changes).
2. Commit on your branch.
3. Report: what the cause really was (file and function), what you changed, the spot ids you re-photographed with the
   path of the after images and your honest verdict on each (fixed / better / unchanged / worse), anything you could
   not fix and why, and anything you noticed that belongs to another cause.
