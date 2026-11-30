# Maintenance · Sim imports via the barrel, unused exports dropped, fewer per-tick allocations

Date: 2026-11-29 · mode: maintenance · backlog: none

## Summary

Tonight's refactor sends every render, UI and input import of the sim through src/sim/index.ts. It also drops `export` from ten names that only their own file uses, deletes one CSS declaration that never applies, and removes per-tick allocations in game.ts: CarView buffers are swapped and refilled in place, and play() reuses its RaceView. Nothing changes at runtime except fewer allocations. The values are the same, the expressions are computed in the same order, and each car's carView/visualPose still runs once per car per tick, so replays, bot laps, scene geometry and stage DOM and styles stay identical. Net src/ growth is a small amount from the performance item only, and no open PR touches these files.

## Cleanup items

Apply exactly these items from the cleanup list, nothing else. Behaviour must not change.

### C023 · seams · consistency · worth medium · ~18 lines

- Files: `src/sim/index.ts`, `src/render/props.ts`, `src/render/scene.ts`, `src/render/track.ts`, `src/ui/race-ui.ts`, `src/ui/format.ts`, `src/ui/results-screen.ts`, `src/input/index.ts` (line 5)
- Claim:
  > CLAUDE.md and the sim barrel both say other layers import the sim only through src/sim/index.ts, but 8 imports in render, UI and input go straight to sim/types.ts or sim/track.ts. render/props.ts imports three constants that the barrel doesn't export at all, so the next feature night will copy the deep-import pattern.
- Evidence:
  > src/sim/index.ts:1 "Render, UI, input and driver code import only from here." CLAUDE.md: "import the sim only via `src/sim/index.ts`". Deep imports: src/render/props.ts:9 `import { HAY_BALE_LENGTH, HAY_BALE_WIDTH, TYRE_STACK_RADIUS } from '../sim/track.ts'` (not exported by index.ts:5, which only has `trackLayout, validateTrack`); src/render/props.ts:8, src/render/scene.ts:16, src/render/track.ts:5, src/ui/race-ui.ts:5, src/ui/format.ts:2, src/ui/results-screen.ts:7, src/input/index.ts:3 all `from '../sim/types.ts'`. Meanwhile src/render/car.ts:11 and src/render/dust.ts:11 already use '../sim/index.ts'.
- Suggested fix:
  > Add `HAY_BALE_LENGTH, HAY_BALE_WIDTH, TYRE_STACK_RADIUS` to the `./track.ts` re-export in src/sim/index.ts:5. Then point those 8 import lines at '../sim/index.ts'. types.ts is already `export *`, so the names are identical. Type-only, no runtime change. race-ui.ts, results-screen.ts (PR #26) and input/index.ts (PR #25) are in open PRs, so do those after the PRs land.
- Seen 4× (first 2026-11-08, last 2026-11-29)
- History:
  > 2026-11-08: skipped: touches files of open PR #26, #25, #23
  > 2026-11-15: not chosen by the plan audit: Incomplete: it misses a ninth deep import (src/ui/countdown.ts:5). It is net-zero import-path churn across 9 files, several of them (race-ui.ts, countdown.ts, results-screen.ts) likely touched by in-flight B08/B09. Better done once #30/#31 land.
  > 2026-11-22: not chosen by the plan audit: Real (nine deep imports, countdown.ts:5 included, and props.ts takes three constants the barrel doesn't export). But it re-points import paths across nine files plus the barrel for zero net lines, which is churn under the delete-only rule. It is better done together wi…
- Why tonight (plan audit): Real. Nine deep imports remain: countdown.ts:5, results-screen.ts:7, race-ui.ts:5, format.ts:2, input/index.ts:4, render/scene.ts:17, render/track.ts:5, and props.ts:9-10, where HAY_BALE_LENGTH/HAY_BALE_WIDTH/TYRE_STACK_RADIUS aren't in the barrel. Add the three constants to index.ts:5 and point all nine lines at sim/index.ts; props.ts merges two lines into one. Keep input/index.ts as `import type` (source-rules test). No test mocks or text-checks these imports, and no open PR touches them. It enforces the documented seam.

### C045 · render · dead code · worth low · ~9 lines

- Files: `src/render/geometry.ts`, `src/render/outline.ts`, `src/render/car.ts`, `src/render/camera.ts`, `src/render/materials/index.ts`, `src/render/props.ts` (line 17)
- Claim:
  > Once C024 trimmed the barrel, seven render exports are only used inside their own files. Nothing in src/, tests/, harness/ or guardrails/ imports them: `Paint` and `ProfilePoint` (geometry.ts), `RenderRole` (outline.ts), `buildMarkerGeometry` (car.ts), `frameWidthFor` (camera.ts), `LIGHT_DIRECTION` and `TOON_STEPS` (materials/index.ts). props.ts writes out the `ProfilePoint` shape by hand rather than using it.
- Evidence:
  > src/render/geometry.ts:17 `export type Paint = ...`, :20 `export type ProfilePoint = readonly [number, number];`
  > src/render/outline.ts:21 `export type RenderRole = ...`
  > src/render/car.ts:169 `export function buildMarkerGeometry()` (only caller is car.ts:196)
  > src/render/camera.ts:38 `export function frameWidthFor` (callers are camera.ts:47 and :53)
  > src/render/materials/index.ts:23 `export const LIGHT_DIRECTION`, :26 `export const TOON_STEPS` (used at :44-47, :95-96, :153)
  > A repo-wide grep for these names, excluding node_modules, finds them only in their own files. tests/content/drivers.test.ts imports buildCarGeometry and buildRoundelGeometry, but not buildMarkerGeometry.
  > src/render/props.ts:48 `const profile: [number, number][] = [[0, 0]];` is a hand-written ProfilePoint list passed to b.lathe.
- Suggested fix:
  > Remove the `export` keyword from those seven declarations. If ProfilePoint should stay public, import it in props.ts and type line 48 as `const profile: ProfilePoint[]` instead. Both changes are types or visibility only, and the emitted geometry stays the same.
- Seen 2× (first 2026-11-22, last 2026-11-29)
- History:
  > 2026-11-22: not chosen by the plan audit: Real (all seven names appear only in their own files), but tonight's eight-item limit is full, and render exports matter less than the UI/input ones in C048. Safe to take next week.
- Why tonight (plan audit): Verified: Paint, ProfilePoint, RenderRole, buildMarkerGeometry, frameWidthFor, LIGHT_DIRECTION and TOON_STEPS appear only in their own files anywhere in the repo, and none is a gate name. Only drop the `export` keywords and leave props.ts:48 alone, so no lines or emitted geometry change. Narrows the render surface.

### C054 · seams · dead code · worth low · ~1 lines

- Files: `src/ui/stages/stage.ts` (line 76)
- Claim:
  > `carOnTrack` in the stage fixtures is exported, but only stage.ts itself uses it. No stage, test or harness file imports it.
- Evidence:
  > src/ui/stages/stage.ts:76 `export function carOnTrack(centre: readonly [number, number][], at: number): CarView {`. Its only use is stage.ts:128 `o.at.map((a) => carOnTrack(centre, a)),`. A repo-wide grep (excluding node_modules) for `carOnTrack` finds only these two lines.
- Suggested fix:
  > Drop the `export` keyword on carOnTrack (stage.ts:76). Nothing else changes, and stages are never shipped.
- Seen 2× (first 2026-11-22, last 2026-11-29)
- History:
  > 2026-11-22: not chosen by the plan audit: Real but trivial: one `export` keyword on stage-only fixture code that never ships. Tonight's eight-item limit is full. Safe to take next week.
- Why tonight (plan audit): carOnTrack (stage.ts:76) is used only at stage.ts:128. stage.ts is the fixture module, not a *.stage.ts screen stage, and it never ships. Dropping `export` changes no DOM.

### C058 · content · dead code · worth low · ~2 lines

- Files: `src/content/tracks.ts` (line 34)
- Claim:
  > `finishedKey` is exported, but nothing outside tracks.ts imports it. Its only callers are `hasFinished` and `saveFinished` in the same file. Tests that need the key write the literal 'racer.finished.hay-loop' instead.
- Evidence:
  > src/content/tracks.ts:34 `export function finishedKey(trackId: string): string {`, used at :44 `window.localStorage.getItem(finishedKey(trackId))` and :53 `window.localStorage.setItem(finishedKey(trackId), '1')`. A repo-wide grep (excluding node_modules) finds no other reference. tests/game/pine-ridge-unlock.test.ts:26, tests/content/pine-ridge-next.test.ts:17 and tests/ui/relocked-selection.test.ts:21 all use the string literal 'racer.finished.hay-loop'.
- Suggested fix:
  > Drop the `export` keyword from `finishedKey` so it is module-private. No importer changes, and behaviour and storage keys stay the same.
- Seen 1× (first 2026-11-29, last 2026-11-29)
- Why tonight (plan audit): finishedKey (content/tracks.ts:34) is used only at :44 and :53, and tests use the literal key. Dropping `export` leaves storage keys and the lock rule unchanged.

### C057 · ui · dead code · worth low · ~1 lines

- Files: `src/ui/screens.css` (line 12)
- Claim:
  > The `gap: var(--space-s5)` on `.ui-results` in screens.css never applies. results.css always loads after screens.css and sets `.ui-results { gap: var(--space-s4) }` with the same specificity. Anyone who edits the screens.css value to change the results screen's spacing will see nothing happen.
- Evidence:
  > src/ui/screens.css:10-16 `.ui-results { flex-direction: column; gap: var(--space-s5); padding: …; background: var(--color-navy); color: var(--color-cream); }` vs src/ui/results.css:4-6 `.ui-results { gap: var(--space-s4); }`. Both are single-class selectors. Only src/ui/results-screen.ts creates `.ui-results` (line 67, through overlay()), and it imports './screens.css' (line 5) before './results.css' (line 6). The other importers of screens.css (pause-screen.ts:5, start-screen.ts:6, finish-panel.ts:5) come before results.css or never import it, so results.css is always later in the bundle and its gap of s4 wins. No other rule sets `gap` on `.ui-results`, and no test reads either CSS file's text (a grep of tests/ for screens.css/results.css finds nothing).
- Suggested fix:
  > Delete the line `gap: var(--space-s5);` at src/ui/screens.css:12. The computed gap stays s4 on every screen, because the results.css rule was already the one that applied.
- Seen 1× (first 2026-11-29, last 2026-11-29)
- Why tonight (plan audit): Verified: .ui-results gap s5 at screens.css:12 is overridden by results.css:5 (gap s4, same single-class specificity). results-screen.ts imports screens.css before results.css, and nothing else imports results.css, so results.css always comes later. Deleting the dead line leaves computed styles identical.

### C061 · seams · performance · worth low · ~2 lines

- Files: `src/game.ts` (line 344)
- Claim:
  > Game.play() (the window.__racer step/play path that gates use) builds a full raceView(world) on every tick, only so that countdownFraming can read raceTick. tick() has just cleared r.view, so the draw() that follows builds the same view again. Each call allocates the distances array, the positions sort and one RacerView per car, each with lapTicks.slice().
- Evidence:
  > src/game.ts:342-345 `for (const carInput of inputs) { tick(r, carInput); r.scene.update(r.curr, DT, COUNTDOWN_HALF_WIDTH, countdownFraming(raceView(r.world))); }`; :204 tick() sets `r.view = null`; :208 draw() does `const view = (r.view ??= raceView(r.world));`. src/ui/countdown.ts:35 `export function countdownFraming(view: Pick<RaceView, 'raceTick'>)` reads only raceTick. src/sim/world.ts:138-156 raceView builds distances, positions(), and per racer a racerView.
- Suggested fix:
  > At game.ts:344, write `countdownFraming((r.view ??= raceView(r.world)))` so the view built for the last tick is reused by draw(r, 1, 0). raceView is a pure function of the world, so the camera, the UI sync and the state() output stay identical.
- Seen 1× (first 2026-11-29, last 2026-11-29)
- History:
  > 2026-11-29: reported by the seams survey; resembles C028, closed in #37
- Why tonight (plan audit): In play() (game.ts:344), write `countdownFraming((r.view ??= raceView(r.world)))` so draw(r, 1, 0) after the loop reuses the last tick's view instead of building it again. tick() still clears r.view, so each tick sees a fresh view. raceView is pure on the world, and setPaused doesn't touch the world. Saves a RaceView build per step/play call, with zero net lines.

### C043 · performance · performance · worth low · ~14 lines

- Files: `src/game.ts`, `src/sim/world.ts` (line 184)
- Claim:
  > tick() replaces r.curr with a new array from carViews(r.world) on every sim tick: one `map` array plus one new CarView per car. Nothing keeps those views beyond the next tick. draw() copies them into r.drawn, ui.sync reads x/z only, and state() deep-copies. A two-buffer swap would remove all of these per-tick allocations.
- Evidence:
  > src/game.ts:183-184 `r.prev = r.curr; r.curr = carViews(r.world);`; src/sim/world.ts:121-123 `return world.cars.map((car) => carView(car, world.track));`; src/sim/car.ts:138-148 builds a new 9-field object per car. Readers: game.ts:189 interpolate (Object.assign into r.drawn), :193 ui.sync (race-ui.ts:139-146 copies x/z), :301 state() `race.curr.map((c) => ({ ...c }))`. perf.json: hay-loop carView (main:98) 780 B/frame; `map ((native))` 1127 B/frame bends, 1111 hay-loop.
- Suggested fix:
  > Add `carViewsInto(world, out: CarView[])` in src/sim/world.ts, which Object.assigns carView(car, track) into out[i], or writes the fields in place to avoid even the temporary. In startRace, create prev and curr as two distinct arrays (`views` and `views.map((v) => ({ ...v }))`). In tick(), swap them (`const t = r.prev; r.prev = r.curr; r.curr = t; carViewsInto(r.world, r.curr);`). The values are the same, so drawing and the UI are unchanged. game.ts is likely touched by open PR #30 (B08), so apply it after that lands.
- Seen 3× (first 2026-11-15, last 2026-11-29)
- History:
  > 2026-11-15: not chosen by the plan audit: Swapping the CarView buffers changes object identity for everything that reads r.curr/r.prev (render mocks in game tests, ui.sync, state()). It also edits game.ts, which in-flight B08 (#30) touches. Too risky to promise unchanged behaviour unattended tonight; re-check …
  > 2026-11-22: skipped: touches files of open PR #35
- Why tonight (plan audit): Per-tick win (perf.json: carView about 780 B/frame plus the map array). Add an in-place writer in src/sim (e.g. carViewsInto(world, out), exported via index.ts:4). It must compute carView's exact expressions in the same order, with visualPose once per car. Keep carView/carViews unchanged. In startRace, make prev and curr distinct arrays. In tick(), swap them, then refill curr. Readers only copy: interpolate, ui.sync (x/z), scene and dust loops, state() deep copy. Render mocks keep nothing.

## Acceptance criteria

None (maintenance: behaviour must not change).

## What you'll see

Nothing should look or feel different. Tonight only tidies imports and exports, deletes one CSS line that never applied, and reuses memory for car positions each tick. Cars, camera, dust, HUD, minimap, results and pause screens should all look and behave exactly as before.

## How to play-test

1. Race a full race on each track: the six cars drive, jump and slide as before, and the camera follows smoothly.
2. Watch the minimap and the position panel during a race: the dots track the cars and position changes bump as before.
3. Kick up dust on dirt and land a ramp jump: the dust puffs and car tilt look the same.
4. Finish a race: the results screen's spacing between the stripe, title, table and buttons is unchanged.
5. Pause and resume a race: the pause card looks and behaves as before.
6. Finish Hay Loop: Pine Ridge unlocks on the track select as before, and stays unlocked after a reload.
7. On Dust Bowl, grab a pickup box and fire the boost: it works as before.

## Limits

- At most 40 changed files and 1500 changed lines (journal excluded).
- Net `src/` lines (added − deleted) at most +150; tests don't count. Only a performance item may grow `src/`; every other item should delete code.
- Existing tests and screen stages (`src/**/*.stage.ts`) are append-only tonight: add new files, never edit or delete one.
- No `src/` file may import from `tests/`.
- `CLAUDE.md` may change only to stay accurate about the code.
- The gates check behaviour: exact bot laps and replays, every screen stage's DOM and computed styles, and every track's and car's scene geometry against `main`.

## Expected files

- `src/sim/index.ts`
- `src/render/props.ts`
- `src/render/scene.ts`
- `src/render/track.ts`
- `src/ui/race-ui.ts`
- `src/ui/format.ts`
- `src/ui/results-screen.ts`
- `src/input/index.ts`
- `src/render/geometry.ts`
- `src/render/outline.ts`
- `src/render/car.ts`
- `src/render/camera.ts`
- `src/render/materials/index.ts`
- `src/ui/stages/stage.ts`
- `src/content/tracks.ts`
- `src/ui/screens.css`
- `src/game.ts`
- `src/sim/world.ts`

## Plan audit

Chose C023, C045, C054, C058, C057, C061, C043.

Not chosen tonight (they stay on the list):

- C026: The race-ui line is already fixed in CLAUDE.md. What's left rewrites the owner's stated conventions (which folders register content, and the planned cars/features layout). That is the owner's call.
- C031: Real (raw 844/390 in render). But reading the token adds imports and constants in three render files, so src/ grows for a non-performance item. Pair it with a render feature night.
- C041: Duplicate of C031 (same literals, same files). Rejected for the same net-growth reason.
- C055: Needs an edit to src/ui/stages/start.stage.ts, and screen stages are append-only tonight.
- C004: Adds a helper and an import to src/sim to replace five one-line expressions on hot sim paths. src/ grows for no performance gain.
- C008: The local helper adds about as many lines as it removes at two call sites. Cosmetic churn.
- C009: Types-only alias move with net growth: one export plus three imports to delete two aliases. It would also clash with C023's import edits in props/scene/track.
- C010: Types-only spelling change with zero net lines. Cosmetic churn.
- C015: Couples the results stripe rules into screens.css to save about four lines. Low value. Leave it for a night that works on the stripes.
- C025: Without C055 (blocked by the stage edit) it leaves the bare 8 in start.stage.ts, and the helper is net about zero lines. Do C025 and C055 together when stages may change.
- C033: Moving msToTicks needs a new import in countdown.ts: net about zero lines for two copies of a one-line expression. Low value.
- C029: The barrel is the documented sole entry for other layers. Trimming the RNG and replay API would push future features into deep imports, against C023. It would also edit the same barrel lines as C023 and C043 tonight.
- C044: Claim partly wrong: BOOST_TOP_SPEED and BOOST_TICKS are imported by src/sim/bot.ts:18-19. Only PICKUP_RADIUS and PICKUP_RESPAWN_TICKS are unimported. Refile it with the correct two names.
- C056: Real allocation, but trackPosition reads `prev` as the segment hint while writing the result into it, and nearestGlobal needs a scratch. Aliasing on the hottest sim path is too risky to stack on C043 unattended. Give it its own night.
- C046: Types-only: an interface for one inline type used twice. Net about zero lines, cosmetic.
- C062: Speeds up stage fixtures, which never ship, not a player frame. It adds module-level cached state shared by every stage, for no player-facing win.

Skipped (they touch files of open PRs):

- C047: open PR #41
