# Gates: FAIL

Branch `a047ee3856df` vs main `de0d06241693` (maintenance), 66.1 s

| Gate | Result | Time | Summary |
|---|---|---|---|
| G1 Build, types & unit tests | **FAIL** | 65.5 s | 2 problem(s); 875/876 tests passed |
| G2 Bot laps | pass | 2.4 s | bends 15.48 s (+0.0%), dust-bowl 17.30 s (+0.0%), hay-loop 53.61 s (+0.0%), pine-ridge 28.18 s (+0.0%); worst step 0.515 |
| G3 Physics replays | pass | 1.5 s | 5 replays reproduce main's end states (exact) |
| G8 Protected files | pass | 0.8 s | only allowed paths changed; manifest and tokens match |
| P1 Screens unchanged (DOM + styles) | pass | 33.6 s | 60 stage snapshot(s) (DOM + computed styles) identical to main |
| P2 Scene geometry unchanged | pass | 3.1 s | geometry identical to main: 4 track scene(s) and 6 car(s), 616 objects |

## G1 details

```
unit tests failed (exit 1):
JSON report written to /tmp/g1-6uj1vZ/vitest.json

test failed: tests/content/dust-bowl-tight.test.ts › Dust Bowl, tighter 4-car bot races finish on seeds 1-20, never stuck
Error: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
    at task (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2700:43)
    at Object.<anonymous> (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2717:16)
    at Object.<anonymous> (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2486:28)
    at chain (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:1870:14)
    at /w/tests/content/dust-bowl-tight.test.ts:89:5
    at file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2781:52
    at runWithSuite (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:3267:8)
    at Object.collect (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2781:22)
    at Object.collect (file:///w/node_modules/.pnpm/vitest@5.0.5_@types+node@24.19.2_happy-dom@21.0.4_vite@8.3.5_@types+node@24.19.2_terser@5.51.2_/node_modules/vitest/dist/chunks/run.BPv-BBRv.js:2786:51)
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
```

| M1 Maintenance limits | pass | - | 6 files, 46 lines, net src -4 (limits 40 / 1500 / ≤ 150) |
