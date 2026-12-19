# Working on Neo Rome

- Read README.md (commands) and docs/ARCHITECTURE.md (which file does what) before changing code. Open only the
  files a task touches; src/js/07-buildings/* are pieces of one function, buildBuildings, and share its helpers.
- The published page is the Claude artifact https://claude.ai/artifact/3HUTjCdHrUufLHfwko3Q27
  (slug 127f19d9-4c56-46d2-98e4-0588ff86840c). Publish `dist/index.html` from `npm run build` to that same artifact;
  never hand-edit dist.
- Setup in a fresh workspace: `npm install`; the test tools need Python Playwright and Pillow, and Chrome at
  /usr/bin/google-chrome (or set CHROME).
- Every change: `npm run format`, `npm run check` (accept with `-- --accept` only when the change in numbers is
  intended), `npm run spot -- "<position>"` and `npm run views -- --near "<position>"` for the place you changed;
  the full `npm run views` once before merging or publishing.
- The game must stay deterministic: variety comes from hash2() of positions, never Math.random.
- Positions from the user come as "x z y yaw pitch time" from the game's Copy position button; add new ones worth
  keeping to tests/viewpoints.txt.
- Keep open work in docs/TODO.md. Commit with clear messages and push to origin (GitHub, mirrored to GitLab by the user).
- The user wants honest, calibrated assessments, and concept sketches before larger visual changes.
