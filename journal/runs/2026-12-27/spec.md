# Maintenance · Allocation-free car tracking: reuse each car's TrackPos every tick

Date: 2026-12-27 · mode: maintenance · backlog: none

## Summary

Tonight is the focused night earlier audits kept C056 for: the sim stops allocating a new TrackPos for every car on every tick. projectOnSegment, nearestLocal, nearestGlobal and trackPosition get an optional `out` that defaults to a fresh object, so existing callers and tests behave as before. stepCars passes car.pos as `out`; trackPosition reads prev.seg before writing, keeps the global candidate in a module scratch and copies it only if it wins. surfaceAt uses a scratch. The same arithmetic runs in the same order and only the destination object changes, so replays and bot laps stay bit-identical. Nothing holds a car.pos reference across ticks, and createCar keeps a fresh object per car.

## Cleanup items

Apply exactly these items from the cleanup list, nothing else. Behaviour must not change.

### C056 · performance · performance · worth low · ~24 lines

- Files: `src/sim/track.ts`, `src/sim/car.ts` (line 491)
- Claim:
  > Every car makes a new TrackPos object on every sim tick. stepCars sets `car.pos = trackPosition(...)`, and trackPosition gets its result from nearestLocal→projectOnSegment, which returns a fresh object literal. When a car is off the track, nearestGlobal (called from trackPosition and from surfaceAt) allocates one or two more. The old car.pos is thrown away right after: nothing keeps a reference to it between ticks.
- Evidence:
  > src/sim/track.ts:491 `return { seg: i, s: ..., lateral, distance: Math.hypot(x - px, z - pz) };` (projectOnSegment, reached from nearestLocal:538 and nearestGlobal:505). src/sim/car.ts:290 `car.pos = trackPosition(track, car.x, car.z, car.pos);`, car.ts:291 surfaceAt → track.ts:566 `nearestGlobal(track, x, z).distance` (a TrackPos used for one field). Readers of car.pos all read it within the tick: world.ts:89/128/140 (`.s`), bot.ts:95-131 (`.seg`, `.s`, `.lateral`). No match in src/ for structuredClone or spreads of car/pos, and src/driver does not read pos. perf.json: the sim's other hot functions are allocation-free in source (scratch `hit`, `seg`, `ground`, `nearby`), so this is one of the few real per-tick allocation sites left on the stepCars path, at 6 cars × 60 Hz.
- Suggested fix:
  > Add an optional `out: TrackPos` parameter to projectOnSegment/nearestLocal/trackPosition, defaulting to a fresh object so the existing tests in tests/sim/track.test.ts:250-287 are unaffected. In trackPosition, write the local result into `prev` only after `prev.seg` has been read. Use one module scratch TrackPos for the global candidate and copy it into `out` only if it wins. In surfaceAt, use a scratch for the nearestGlobal distance check. Every number stays the same. Wait for in-flight PR #35, which also edits src/sim/car.ts.
- Seen 6× (first 2026-11-22, last 2026-12-27)
- History:
  > 2026-11-29: not chosen by the plan audit: Real allocation, but trackPosition reads `prev` as the segment hint while writing the result into it, and nearestGlobal needs a scratch. Aliasing on the hottest sim path is too risky to stack on C043 unattended. Give it its own night.
  > 2026-12-06: not chosen by the plan audit: Real per-tick allocation. But trackPosition reads `prev` as the segment hint while the fix writes into it, and nearestGlobal needs a scratch object. Aliasing on the hottest sim path, where replays must stay bit-identical, deserves its own focused night, not a bundle.
  > 2026-12-13: not chosen by the plan audit: Real per-tick allocation, but trackPosition reads `prev` as the segment hint while the fix would write into it, and nearestGlobal needs a scratch object. Aliasing on the hottest sim path, where replays must stay bit-identical, deserves its own focused night, not a bund…
  > 2026-12-20: not chosen by the plan audit: The per-tick allocation is real. But trackPosition reads `prev` as its segment hint while the fix writes into it, and nearestGlobal needs a scratch object. That aliasing sits on the hottest sim path, where replays must stay bit-identical, so it deserves its own focused…
- Why tonight (plan audit): Real: track.ts:491 allocates in projectOnSegment on every stepCars call (car.ts:295), plus more off-track via :554 and :566. That is 6 cars × 60 Hz. Every reader of car.pos (world.ts, bot.ts) reads it within the tick, and no src or test code spreads, clones or keeps a reference to car.pos. With defaulted `out` params, the track.test.ts:248-295 tests are unchanged. About +20 src lines, a performance item. Add a new test that replays seeded 6-car races on every track bit-for-bit and checks car.pos identity is stable across ticks.

## Acceptance criteria

None (maintenance: behaviour must not change).

## What you'll see

Nothing should look or feel different. Only the way the sim stores each car's position along the track changed (it reuses one object instead of making a new one every tick). Cars, bots, lap counting, positions and the minimap should behave exactly as before.

## How to play-test

1. Race a full 3 laps on Dust Bowl: the lap counter, POS panel and results-screen order and times behave as before.
2. On Hay Loop, drive off onto the grass inside the hairpin and back onto the dirt: the car slows on grass, picks up on dirt, and the lap still counts normally.
3. Cut across between the two legs of the Hay Loop hairpin: you get no lap progress for it, and the position and minimap dot stay sane.
4. Watch the rival cars on Dust Bowl: they still take pickups, boost and pass the way they did before.
5. Pause, RESTART RACE, then RETRY from the results screen: every race starts cleanly from the grid.

## Limits

- At most 40 changed files and 1500 changed lines (journal excluded).
- Net `src/` lines (added − deleted) at most +150; tests don't count. Only a performance item may grow `src/`; every other item should delete code.
- Existing tests and screen stages (`src/**/*.stage.ts`) are append-only tonight: add new files, never edit or delete one.
- No `src/` file may import from `tests/`.
- `CLAUDE.md` may change only to stay accurate about the code.
- The gates check behaviour: exact bot laps and replays, every screen stage's DOM and computed styles, and every track's and car's scene geometry against `main`.

## Expected files

- `src/sim/track.ts`
- `src/sim/car.ts`

## Plan audit

Chose C056.

Not chosen tonight (they stay on the list):

- C026: CLAUDE.md's race-ui line is already fixed. What's left rewrites the owner's stated conventions: folder registration for cars and screens, and the planned cars/features layout. That's the owner's call, not an unattended refactor's.
- C047: Unchanged: the two outline fitters still guard a zero-extent axis differently and in different places. Staying bit-identical needs guard parameters or a wrapper, which cancels most of the saving. Do it when a third outline drawing arrives.
- C004: Adds a helper and imports to src/sim to replace five one-line expressions on hot sim paths. src/ grows for no performance gain, and it would touch track.ts lines next to tonight's C056 edits.
- C015: Verified real, but it moves the results-screen stripe rules into screens.css, coupling two stylesheets to save about four lines. Leave it for a night that works on the stripes.
- C033: countdown.ts doesn't import format.ts today, so the move adds an import there: net about zero lines for two copies of a one-line expression.
- C046: Types only: an interface for one inline type used twice. Net about zero lines; cosmetic.
- C065: Saves about 4 lines and adds a shared helper with four arguments. As the item says, it's only worth doing when a third pattern overlay arrives.
- C073: A non-performance item that grows src/ by about a line. It also changes which modules pull in screen-change.css, which risks the CSS order in stage bundles and so identical computed styles.
- C082: Verified: race.track === menuTrack except when startRace throws in sceneFor after line 289, where state().trackId (which window.__racer reports) would change. Net zero lines, and it swaps an explicit 'this race's track' for an invariant held elsewhere. Not worth a night.

Skipped (they touch files of open PRs):

- C031: open PR #44
- C041: open PR #44
- C055: open PR #45
- C008: open PR #45
- C009: open PR #44
- C010: open PR #45
- C025: open PR #45
- C062: open PR #45
