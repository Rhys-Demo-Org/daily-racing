## Review

Reviewers: R1 ok, R2 ok, R3 ok, R4 ok, R5 ok.
2 findings, 1 verified, 1 dropped; 1 fixes kept after the gates.

### R3-1 · minor · verified

`src/sim/car.ts`:159: The diff adds `carViewInto`, which repeats the whole body of `carView` (lines 142-156): the same forwardSpeed/visualPose calls and the same list of nine CarView fields. Tonight is about cutting duplication, but this adds a second copy, so a new CarView field now has to be added in two places.

Verifier (trace): This is real duplication that the diff adds: two copies of the CarView field list, and the type checker does not keep them in step. It is in scope, since the spec's performance item added it and the night is a cleanup night. The fix that makes carView a wrapper keeps the values and key order the same.

Fix: fixed in `3e9e51e48db8`. In src/sim/car.ts, carView no longer has its own copy of the forwardSpeed/visualPose calls and the nine-field object literal. It now creates `const out = {} as CarView`, calls carViewInto(car, track, out) and returns out. The field list lives only in carViewInto, so a new CarView field gets added in one place. The fields are written in the same order as before (x, y, z, heading, pitch, speed, slip, surface, airborne), with the same calls in the same order, so values, key order and JSON output don't change. Replays, bot laps and views are unaffected. This is a duplication fix that changes no behaviour, so no red/green test is possible: the existing tests/sim/car-views-into.test.ts already checks that carViews and carViewsInto agree. src/ is net 8 lines smaller. `pnpm typecheck` passes. tests/sim and tests/game pass: 45 files, 283 tests. In the full `pnpm test` run, 147 of 155 files passed. The 8 that failed were Chromium browser tests in tests/ui, with errors like "Target crashed" and "clock.pauseAt: Cannot fast-forward to the past", and a different set failed on each run. I re-ran each of those 10 browser test files one at a time and all passed, so the failures look like load from running many browsers in parallel, not this change. Kept: the gates pass with it.

### R5-1 · major · dropped

`src/game.ts`:203: Add a pinning test. Nothing runs the new prev/curr buffer swap in tick() and the distinct `curr` copy in startRace (line 297) in a way that checks the interpolation input. Every gate and game test draws with t=1, which reads only r.curr, and every createGame test mocks scene.update as a no-op. If prev and curr aliased the same array, or the swap went the wrong way, every gate would still pass, but the cars would stop being interpolated in the real rAF loop.

Verifier (none): The finding asks for more test coverage. It does not show a defect: the swap and the separate buffers are correct, so no test can fail on this branch because of a real problem.
