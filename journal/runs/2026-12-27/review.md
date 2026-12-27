## Review

Reviewers: R1 ok, R2 ok, R3 ok, R4 ok, R5 ok.
1 findings, 1 verified, 0 dropped; 1 fixes kept after the gates.

### R5-1 · minor · verified

`tests/sim/track-pos-reuse.test.ts`:31: The new test's `global` counter claims to prove the global re-acquire runs, but it only counts ticks where the global candidate lost. In those ticks `fresh.distance > halfWidth + 3`, so trackPosition returned `local`. The changed copy branch at src/sim/track.ts:566-570 (the global winner copied into `out === prev`) is not shown to run in this test. The only stepWorld test that reaches it (race.test.ts:170 'cutting across the infield') asserts nothing but `pos.s > 0.44 * L`, so the aliased copy of seg/lateral/distance has no exact pin.

Verifier (trace): Confirmed by running the test's own scenario. The global-copy branch, the one aliasing-sensitive change tonight, is reached 0 times in the new test, and the `global > 0` assertion only proves the losing path ran. Fixing it means adding coverage only, with no behaviour change.

Fix: fixed in `1391f0c10c54`. The finding is real: the existing track-pos-reuse test never reaches the branch where the global re-acquire wins and its result is copied into `out`. That branch is track.ts, trackPosition, the `local.seg/s/lateral/distance = global.*` lines. Mutating those lines left that suite green. I fixed it with coverage only, with no src/ change: a new file, tests/sim/track-pos-reacquire-copy.test.ts, on the hairpin fixture (from leg A at (100,0) to leg B's dirt at (100,-15)). Its first case asserts that the input really takes the copy branch: nearestLocal from the old segment is more than halfWidth+3 away, and nearestGlobal is at most halfWidth away. Its second case passes out === prev, as stepCars does, and checks that the returned object is prev and is bit-exact (exactJson) equal to a fresh nearestGlobal and to a trackPosition call with no out. Its third case passes a separate out, checks the same exact result, and checks that prev is unchanged. Red/green: the file passes with the current code. Deleting `local.lateral = global.lateral;`, `local.seg = global.seg;` or `local.distance = global.distance;` makes it fail, while track-pos-reuse.test.ts stays green in all three cases. pnpm typecheck passes, and pnpm test passes: 162 files, 883 tests. Tests: `tests/sim/track-pos-reacquire-copy.test.ts`. Kept: the gates pass with it.
