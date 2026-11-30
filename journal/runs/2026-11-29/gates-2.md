# Gates: PASS

Branch `3e9e51e48db8` vs main `14c584452f7c` (maintenance), 35.1 s

| Gate | Result | Time | Summary |
|---|---|---|---|
| G1 Build, types & unit tests | pass | 34.6 s | typecheck, build ok; 865/865 tests passed (main 864) |
| G2 Bot laps | pass | 2.0 s | bends 15.48 s (+0.0%), dust-bowl 17.30 s (+0.0%), hay-loop 53.61 s (+0.0%), pine-ridge 28.18 s (+0.0%); worst step 0.515 |
| G3 Physics replays | pass | 1.3 s | 5 replays reproduce main's end states (exact) |
| G8 Protected files | pass | 0.7 s | only allowed paths changed; manifest and tokens match |
| P1 Screens unchanged (DOM + styles) | pass | 26.4 s | 58 stage snapshot(s) (DOM + computed styles) identical to main |
| P2 Scene geometry unchanged | pass | 2.8 s | geometry identical to main: 4 track scene(s) and 6 car(s), 616 objects |

| M1 Maintenance limits | pass | - | 21 files, 108 lines, net src +11 (limits 40 / 1500 / ≤ 150) |
