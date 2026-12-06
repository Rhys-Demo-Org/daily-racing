# Gates: PASS

Branch `96b59e559416` vs main `de0d06241693` (maintenance), 36.3 s

| Gate | Result | Time | Summary |
|---|---|---|---|
| G1 Build, types & unit tests | pass | 35.7 s | typecheck, build ok; 876/876 tests passed (main 876) |
| G2 Bot laps | pass | 1.9 s | bends 15.48 s (+0.0%), dust-bowl 17.30 s (+0.0%), hay-loop 53.61 s (+0.0%), pine-ridge 28.18 s (+0.0%); worst step 0.515 |
| G3 Physics replays | pass | 1.2 s | 5 replays reproduce main's end states (exact) |
| G8 Protected files | pass | 0.7 s | only allowed paths changed; manifest and tokens match |
| P1 Screens unchanged (DOM + styles) | pass | 27.4 s | 60 stage snapshot(s) (DOM + computed styles) identical to main |
| P2 Scene geometry unchanged | pass | 2.7 s | geometry identical to main: 4 track scene(s) and 6 car(s), 616 objects |

| M1 Maintenance limits | pass | - | 6 files, 46 lines, net src -4 (limits 40 / 1500 / ≤ 150) |
