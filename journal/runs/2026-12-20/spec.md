# Maintenance · Static car outline matrices, shorter stage layers, two dead exports

Date: 2026-12-20 · mode: maintenance · backlog: none

## Summary

Ink hull and crease children never move relative to their parent, and the player's ▼ marker never moves relative to its car. Tonight we stop three.js from rebuilding their local matrices every frame: about 26 fewer matrix compositions per frame in a six-car race. The two stage layer builders now use the existing `h()` helper. `export` comes off the two pickup constants nothing imports. World matrices, the scene graph, stage DOM and sim values are all unchanged. The gates' scene walk compares matrixWorld, which three r186 still updates from the moving parent.

## Cleanup items

Apply exactly these items from the cleanup list, nothing else. Behaviour must not change.

### C079 · performance · performance · worth low · ~5 lines

- Files: `src/render/outline.ts`, `src/render/car.ts` (line 86)
- Claim:
  > In a race, the ink hull and crease children of every car's body, roundel and ▼ marker never move relative to their parent, and the marker's own local transform is fixed. All of them still have matrixAutoUpdate on, so three.js recomposes about 26 constant local matrices on every rendered frame: 4 per car in a 6-car race, plus the marker and its hull. Neither the scene.ts traverse (track and props only) nor C077 (pickups, in PR #44) covers them.
- Evidence:
  > src/render/outline.ts:86-94 attachOutline: `const hull = new Mesh(g.hull, mats.hull); … mesh.add(hull);` and `const lines = new LineSegments(g.crease, mats.crease); … mesh.add(lines);`. Their position, rotation and scale are never set; nothing in src/ touches a hull or crease transform (grep `matrixAutoUpdate|.children` in src gives only scene.ts:119, scene.ts:174 and dust.ts:70). src/render/car.ts:191-200: body and roundel come from solidMesh (each gets hull + crease); the marker is set once, `marker.position.y = CAR.markerHeight; marker.rotation.x = -(CAMERA.pitchDeg…)`, and poseCar (car.ts:208-215) only moves root, body and roundel. perf.json scene.cars: the player car has 9 objects and each AI car 7, so 44 car objects, of which 26 have constant local matrices (body.hull, body.crease, roundel.hull, roundel.crease × 6, plus marker and marker.hull). tests/render/scene.test.ts:59-66 checks only that `track`/`props` are static and asserts nothing about car children.
- Suggested fix:
  > In attachOutline, set `hull.matrixAutoUpdate = false` and `lines.matrixAutoUpdate = false`. Their local matrix is the identity they were built with. Keep matrixWorldAutoUpdate on so they still follow the moving parent: three r186 forces child world updates when the parent's world changes. In buildCar, call `marker.updateMatrix(); marker.matrixAutoUpdate = false;` after setting its position and rotation. World matrices, scene graph and pixels stay identical, and the static prop cells and pickups (whose children are already static or covered by C077) are unaffected.
- Seen 1× (first 2026-12-20, last 2026-12-20)
- Why tonight (plan audit): Confirmed: attachOutline (outline.ts:84-97) adds hull and crease with identity transforms, and nothing moves them; the marker (car.ts:197-199) is set once. Set `matrixAutoUpdate = false` on hull and lines (keep matrixWorldAutoUpdate on). In buildCar, call `marker.updateMatrix(); marker.matrixAutoUpdate = false;` after setting its rotation. World matrices still follow the moving parent, so the gates' matrixWorld hashes stay identical. Per-frame win, about +4 lines, no overlap with PR #44.

### C076 · duplication · duplication · worth low · ~9 lines

- Files: `src/ui/stages/stage.ts` (line 44)
- Claim:
  > The stage fixtures have two six-line layer builders, menuLayer and raceLayer, that are identical except for the class name. Both copy by hand what the existing `h()` helper in src/ui/dom.ts already does: create the element and set its className.
- Evidence:
  > src/ui/stages/stage.ts:44-49 `export function menuLayer(root) { const layer = document.createElement('div'); layer.className = 'menu-layer'; root.append(layer); return layer; }`
  > src/ui/stages/stage.ts:52-57 `export function raceLayer(root) { const layer = document.createElement('div'); layer.className = 'race-layer'; root.append(layer); return layer; }`
  > src/ui/dom.ts:7-18 `export function h(tag, className = '', children = [], attrs = {}) { const el = document.createElement(tag); if (className) el.className = className; … el.append(...children); return el; }`. With no children or attrs, h('div', 'menu-layer') builds the same element.
- Suggested fix:
  > Import `h` from '../dom.ts' in stage.ts. Shorten each body to one line: `return root.appendChild(h('div', 'menu-layer'));` and `return root.appendChild(h('div', 'race-layer'));`. Keep both function names and their current export status, since open maintenance PR C067 drops raceLayer's `export`. Apply this after that PR lands. The element, class and append order stay the same, so the stage DOM is identical.
- Seen 2× (first 2026-12-13, last 2026-12-20)
- History:
  > 2026-12-13: not chosen by the plan audit: Real and harmless, but the item itself says to apply it after the open maintenance PR that changes raceLayer's export lands. Doing it now risks a conflict on the same lines in stage.ts for a few saved fixture lines.
- Why tonight (plan audit): Confirmed: menuLayer and raceLayer (stage.ts:44-57) copy `h()` from dom.ts by hand. Import `h` from '../dom.ts' (no CSS side effects) after the existing imports. Make each body `return root.appendChild(h('div', 'menu-layer'));` or the 'race-layer' version. Keep both names and their exports. Same element, class and append order, so the stage DOM is identical. No *.stage.ts edits, and no open PR touches stage.ts. Net about −8 lines.

### C044 · sim · dead code · worth low · ~8 lines

- Files: `src/sim/pickups.ts`, `src/sim/car.ts` (line 10)
- Claim:
  > Four B12 tuning constants are exported but nothing in src/, tests/, harness/, guardrails/ or spikes/ imports them. Each is used only inside its own module, so the `export` keyword makes the sim's internal surface look wider than it is.
- Evidence:
  > src/sim/pickups.ts:10 `export const PICKUP_RADIUS = 2.5;` (used only at :48), :12 `export const PICKUP_RESPAWN_TICKS = 300;` (only :50), :14 `export const BOOST_TICKS = 90;` (only :38); src/sim/car.ts:40 `export const BOOST_TOP_SPEED = 32;` (only :42-43 in BOOSTED). A repo-wide grep for `\b(PICKUP_RADIUS|PICKUP_RESPAWN_TICKS|BOOST_TICKS|BOOST_TOP_SPEED)\b` outside node_modules finds only those lines plus the header comments pickups.ts:4-6 and car.ts:271. None of them is re-exported by src/sim/index.ts.
- Suggested fix:
  > Drop the `export` keyword from the four declarations and leave the values and comments alone. This changes only the module surface, not runtime values. Open PR #35 (B13) edits both pickups.ts and car.ts, and its new tests (tests/sim/rival-boost.test.ts, rival-helpers.ts) may import these constants. Apply this only after #35 lands, and only to the names that are still unimported after a fresh grep.
- Seen 5× (first 2026-11-22, last 2026-12-20)
- History:
  > 2026-11-22: skipped: touches files of open PR #35
  > 2026-11-29: not chosen by the plan audit: Claim partly wrong: BOOST_TOP_SPEED and BOOST_TICKS are imported by src/sim/bot.ts:18-19. Only PICKUP_RADIUS and PICKUP_RESPAWN_TICKS are unimported. Refile it with the correct two names.
  > 2026-12-06: not chosen by the plan audit: Claim partly wrong: BOOST_TOP_SPEED and BOOST_TICKS are imported by src/sim/bot.ts. Refile it with only the unimported names (PICKUP_RADIUS, PICKUP_RESPAWN_TICKS).
  > 2026-12-13: not chosen by the plan audit: Claim partly wrong: BOOST_TOP_SPEED and BOOST_TICKS are imported by src/sim/bot.ts. Refile it with only the unimported names (PICKUP_RADIUS, PICKUP_RESPAWN_TICKS).
- Why tonight (plan audit): Only partly right. src/sim/bot.ts:18-19 imports BOOST_TOP_SPEED and BOOST_TICKS, so they KEEP their export. Drop `export` from PICKUP_RADIUS and PICKUP_RESPAWN_TICKS (pickups.ts:11, :13) only. A grep of src, tests, harness, guardrails and spikes finds no importer, and the barrel doesn't re-export them. Values and maths stay as they are, so replays are bit-identical. PR #35 has merged and no open PR touches pickups.ts.

## Acceptance criteria

None (maintenance: behaviour must not change).

## What you'll see

Nothing should look or feel different. Cars, their ink outlines, roundels and your red ▼ marker should look and move exactly as before, races should drive the same, and Dust Bowl pickups should behave as before.

## How to play-test

1. Race any track and steer hard through corners and over a ramp: each car's black outline and crease lines stay glued to the body as it turns and pitches, with no lag or offset.
2. Watch your car's red ▼ marker for a full lap: it floats above your car at the same height and tilt, facing the camera, and follows the car everywhere.
3. Watch the AI cars' roundels and outlines while they overtake: everything moves with each car.
4. On Dust Bowl, drive through a pickup box, fire the boost, and drive past the box when it respawns: same timing and pickup radius as before.
5. Pause and resume a race, then finish it: the pause card and results screen look as before.

## Limits

- At most 40 changed files and 1500 changed lines (journal excluded).
- Net `src/` lines (added − deleted) at most +150; tests don't count. Only a performance item may grow `src/`; every other item should delete code.
- Existing tests and screen stages (`src/**/*.stage.ts`) are append-only tonight: add new files, never edit or delete one.
- No `src/` file may import from `tests/`.
- `CLAUDE.md` may change only to stay accurate about the code.
- The gates check behaviour: exact bot laps and replays, every screen stage's DOM and computed styles, and every track's and car's scene geometry against `main`.

## Expected files

- `src/render/outline.ts`
- `src/render/car.ts`
- `src/ui/stages/stage.ts`
- `src/sim/pickups.ts`
- `src/sim/car.ts`

## Plan audit

Chose C079, C076, C044.

Not chosen tonight (they stay on the list):

- C026: The race-ui line is already fixed in CLAUDE.md. What's left rewrites the owner's stated conventions: folder registration for cars and screens, and the planned cars/features layout. That's the owner's call, not an unattended refactor's.
- C047: The two outline fitters guard a zero-extent axis differently and in different places. To stay bit-identical, a shared helper needs guard parameters or a wrapper, which cancels most of the saving. Do it when a third outline drawing arrives.
- C055: Needs an edit to src/ui/stages/start.stage.ts, and screen stages are append-only tonight.
- C004: Adds a helper and imports in src/sim to replace five one-line expressions on hot sim paths. src/ grows for no performance gain.
- C008: The local helper adds about as many lines as it removes at its two call sites. Cosmetic churn.
- C010: A types-only spelling change with zero net lines. Cosmetic churn.
- C015: Moves the results-screen stripe rules into screens.css, coupling two stylesheets to save about four lines. Leave it for a night that works on the stripes.
- C025: Without C055, which is blocked by the stage edit, it leaves the bare 8 in start.stage.ts, and the new helper is net about zero lines. Do C025 and C055 together when stages may change.
- C033: Moving msToTicks to format.ts needs a new import in countdown.ts. That's net about zero lines for two copies of a one-line expression.
- C046: Types-only: an interface for one inline type used twice. Net about zero lines, cosmetic.
- C056: The per-tick allocation is real. But trackPosition reads `prev` as its segment hint while the fix writes into it, and nearestGlobal needs a scratch object. That aliasing sits on the hottest sim path, where replays must stay bit-identical, so it deserves its own focused night.
- C062: Speeds up stage fixtures, which never ship, not a player frame. It adds module-level cached state shared by every stage for no player-facing win.
- C065: Saves about 4 lines and adds a shared helper with four arguments. As the item says, it's only worth doing when a third pattern overlay arrives.
- C073: A non-performance item that grows src/ by about one line. It also changes which modules pull in screen-change.css, which risks the CSS order in stage bundles and so identical computed styles.

Skipped (they touch files of open PRs):

- C031: open PR #44
- C041: open PR #44
- C009: open PR #44
