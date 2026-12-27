# Gates: PASS

Branch `f54585394c7b` vs main `de0d06241693` (maintenance), 67.7 s

| Gate | Result | Time | Summary |
|---|---|---|---|
| G1 Build, types & unit tests | pass | 67.1 s | typecheck, build ok; 880/880 tests passed (main 876) |
| G2 Bot laps | pass | 2.5 s | bends 15.48 s (+0.0%), dust-bowl 17.30 s (+0.0%), hay-loop 53.61 s (+0.0%), pine-ridge 28.18 s (+0.0%); worst step 0.515 |
| G3 Physics replays | pass | 1.5 s | 5 replays reproduce main's end states (exact) |
| G8 Protected files | pass | 0.8 s | only allowed paths changed; manifest and tokens match |
| P1 Screens unchanged (DOM + styles) | pass | 34.2 s | 60 stage snapshot(s) (DOM + computed styles) identical to main |
| P2 Scene geometry unchanged | pass | 3.3 s | geometry identical to main: 4 track scene(s) and 6 car(s), 616 objects |

| M1 Maintenance limits | pass | - | 3 files, 81 lines, net src +15 (limits 40 / 1500 / ≤ 150) |
