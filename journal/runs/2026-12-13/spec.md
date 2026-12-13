# Maintenance · Dead CSS rule, unused exports dropped, static pickup matrices

Date: 2026-12-13 · mode: maintenance · backlog: none

## Summary

Deletes a desktop HUD CSS rule that never changes a computed style. Drops five exports nothing imports (bestLapKey, hasFinished, CameraRig, DustPool, and CAR from the render barrel). On pickup tracks, the boxes and their shadows never move, so they stop recomposing their matrices every frame and the per-frame forEach closure goes. No sim file is touched, every value, DOM node and transform stays the same, and the gate names (createRaceScene, buildCar, createMaterials, playerLivery) stay exported.

## Cleanup items

Apply exactly these items from the cleanup list, nothing else. Behaviour must not change.

### C071 · ui · dead code · worth low · ~4 lines

- Files: `src/ui/hud.css` (line 155)
- Claim:
  > The desktop rule `.ui-hud.is-desktop .ui-hud-best { border-top: 0; }` never changes a computed style. The base rule `.ui-hud-best, .ui-hud-new-best { border-top: 0 }` already sets border-top-style to none. A border with style none computes to width 0, even when `.ui-hud.is-desktop .ui-panel` sets border-width. The NEW BEST chip proves it: it has no desktop override and keeps its missing top border on desktop.
- Evidence:
  > src/ui/hud.css:126-132 `.ui-hud-best,
  > .ui-hud-new-best {
  >   padding: …;
  >   border-top: 0;
  >   …
  > }` (the shorthand sets width 0, style none and colour currentColor, and it comes after components.css `.ui-panel { border: … solid … }` at the same specificity, because hud.ts:5-6 imports components.css first). src/ui/hud.css:150-153 `.ui-hud.is-desktop .ui-panel, .ui-hud.is-desktop .ui-hud-pause { border-width: var(--desktop-outline); }` changes only the width, never the style. src/ui/hud.css:154-157 `/* The BEST chip keeps tucking under TIME with no top outline. */ .ui-hud.is-desktop .ui-hud-best { border-top: 0; }`. A grep of src/ for border-top finds no other rule that sets a border style on .ui-hud-best (only title.css:179/283, which target track cards). `.ui-hud-new-best` is also a `.ui-panel` inside `.ui-hud`, has no desktop override, and still has no top outline.
- Suggested fix:
  > Delete hud.css:154-157 (the comment and the `.ui-hud.is-desktop .ui-hud-best` rule). border-top-style stays none from the base rule, so border-top-width still computes to 0px and border-top-color stays currentColor. Computed styles stay the same in both layouts.
- Seen 1× (first 2026-12-13, last 2026-12-13)
- Why tonight (plan audit): Checked: the base rule `.ui-hud-best, .ui-hud-new-best { border-top: 0 }` (hud.css:126-132) sets border-top-style to none. The desktop `.ui-panel` override (hud.css:150-153) changes only border-width, and no other CSS rule sets a border style on the chip. A border whose style is none computes to width 0, so deleting hud.css:154-157 leaves every computed style the same, as the NEW BEST chip shows today. Pure deletion of 4 lines.

### C072 · ui · dead code · worth low · ~2 lines

- Files: `src/ui/best-laps.ts` (line 5)
- Claim:
  > `bestLapKey` is exported, and its doc says 'B08/B11 read the same key'. Both features have merged and neither imports it. Its only callers are localBestLaps.read/write in the same file, and tests write the literal 'racer.bestLap.<id>'. The export and the stale comment send the next night looking for consumers that don't exist.
- Evidence:
  > src/ui/best-laps.ts:5-8 `/** The localStorage key holding a track's best lap in ms. B08/B11 read the same key. */ export function bestLapKey(trackId: string): string { return `racer.bestLap.${trackId}`; }`. A repo-wide grep for `bestLapKey` (outside journal/) finds only best-laps.ts:6, :28 and :35. Tests use string literals instead, e.g. tests/ui/track-select.test.ts:60 `localStorage.setItem(`racer.bestLap.${first.id}`, '40370')` and tests/game/best-lap-persistence.test.ts:17 `const KEY = 'racer.bestLap.dust-bowl'`. B08's start screen reads best laps through `BestLapStore` (start-screen.ts:61 `bestLaps.read(card.id)`), not through the key.
- Suggested fix:
  > Drop the `export` keyword from bestLapKey. Change its doc to '/** The localStorage key holding a track's best lap in ms. */' (drop the B08/B11 sentence). The key string and runtime behaviour don't change.
- Seen 1× (first 2026-12-13, last 2026-12-13)
- Why tonight (plan audit): Checked: bestLapKey is referenced only inside best-laps.ts (:6, :28, :35), and tests use the literal key. Drop the `export` and the stale 'B08/B11 read the same key' sentence. The key string and runtime behaviour are unchanged, and it removes a misleading pointer.

### C074 · content · dead code · worth low · ~2 lines

- Files: `src/content/tracks.ts` (line 42)
- Claim:
  > `hasFinished` is exported, but nothing outside tracks.ts imports it. Its only use is as the default `finished` reader of `isTrackLocked` in the same file. This is the same kind of item as the closed C058, where `finishedKey` lost its export.
- Evidence:
  > src/content/tracks.ts:42 `export function hasFinished(trackId: string): boolean {`; its only reference is tracks.ts:60 `export function isTrackLocked(trackId: string, finished: (trackId: string) => boolean = hasFinished)`. A grep for `hasFinished` over src/** and tests/** finds no other match. game.ts:7 imports `TRACKS, getTrack, isTrackLocked, nextTrackId, saveFinished`, and the stages import `TRACKS, TRACK_LOCKS, isTrackLocked`.
- Suggested fix:
  > Drop the `export` keyword from `hasFinished` at tracks.ts:42. Behaviour stays the same.
- Seen 1× (first 2026-12-13, last 2026-12-13)
- History:
  > 2026-12-13: reported by the content survey; resembles C058, closed in #42
- Why tonight (plan audit): Checked: hasFinished (tracks.ts:42) is used only as isTrackLocked's default reader in the same file. No match in src/, tests/, harness/ or guardrails/. Dropping `export` changes nothing at runtime, the same as the closed C058.

### C070 · render · dead code · worth low · ~3 lines

- Files: `src/render/index.ts`, `src/render/camera.ts`, `src/render/dust.ts` (line 6)
- Claim:
  > Three render names are exported, but nothing imports them by those paths. The barrel re-exports `CAR`, yet no importer of src/render/index.ts uses it. `CameraRig` (camera.ts) and `DustPool` (dust.ts) are exported, but only their own files name them.
- Evidence:
  > src/render/index.ts:6 `export { buildCar, cabinColour, playerLivery, validateLivery, CAR, type CarLivery } from './car.ts';`. Every barrel importer, with the names it uses: src/game.ts:9 (createRaceScene, createRenderer, RaceScene); tests/render/*.test.ts (camera:3, pose:3, hay-loop-scene:5, renderer:3, countdown-framing:13, dust-materials:5, countdown-glide:10, pickups-scene:6, scene:4, car:3); tests/content/drivers.test.ts:7 (createMaterials); tests/ui/countdown-clear.ts:5 and countdown-clear-browser.test.ts:20; harness/tests/preserve*.test.ts; and harness/screens/scene.ts:185-207 (playerLivery, createRaceScene, createMaterials, buildCar). None of them imports CAR. The one test that uses CAR, tests/content/drivers.test.ts:6, imports it from '../../src/render/car.ts', and guardrails/ has no match. A repo-wide grep (excluding node_modules) for `\b(CameraRig|DustPool)\b` finds them only in src/render/camera.ts (:71 declaration, :85 return type, :104) and src/render/dust.ts (:32, :45, :103).
- Suggested fix:
  > Remove `CAR` from the re-export list at src/render/index.ts:6. Keep `export const CAR` in car.ts, because drivers.test.ts and scene.ts import it from there. Drop the `export` keyword from `interface CameraRig` (camera.ts:71) and `interface DustPool` (dust.ts:32). Both stay as the declared return types, so this changes only the module surface. Nothing changes at runtime.
- Seen 1× (first 2026-12-13, last 2026-12-13)
- Why tonight (plan audit): Checked: no barrel importer uses CAR. scene.ts imports it from './car.ts' and drivers.test.ts from 'src/render/car.ts', so remove only CAR from src/render/index.ts:6 and keep `export const CAR`. CameraRig and DustPool appear only in their own files, and tsconfig has no declaration emit, so dropping `export` from the interfaces typechecks. The gate names stay in the barrel.

### C077 · performance · performance · worth low · ~10 lines

- Files: `src/render/scene.ts` (line 134)
- Claim:
  > On pickup tracks, the pickup boxes and their shadows never move after they are built, but unlike the static track and props groups they keep matrixAutoUpdate on. three.js therefore recomposes 2 matrices per pickup on every rendered frame. RaceScene.update also builds a new forEach closure every frame to set their visibility.
- Evidence:
  > src/render/scene.ts:117-122 turns off matrix updates only for `[track, props]`: `o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false;`. The pickups are built at :134-142 as `const box = solidMesh(pickupGeo, mats, 'pickup'); box.position.set(p.x, LAYER.ground, p.z); … shadow.position.set(p.x, LAYER.shadow, p.z);`, and nothing ever writes their position again. Per frame, :173-177 runs `if (present) { pickups.children.forEach((box, i) => { box.visible = present[i] !== false; (pickupShadows[i] as Mesh).visible = box.visible; }); }`. draw() passes `view.pickups` on every frame on Dust Bowl (game.ts:214). perf.json dust-bowl: the render `update (main-BTz1UDso.js:32152)` is a top allocation site at 2100 bytes/frame. Dust Bowl has 6 boxes plus 6 shadows, so that is 12 matrix composes per frame for objects that never move.
- Suggested fix:
  > In the pickup builder (scene.ts:134-142), set each mesh's position, then call `box.matrixAutoUpdate = false; box.updateMatrix();` and do the same for `shadow`. The matrices are the same as the ones three computes now, and visibility toggling doesn't need matrix updates. In update(), replace the forEach with `for (let i = 0; i < pickups.children.length; i++) { const box = pickups.children[i] as Mesh; box.visible = present[i] !== false; (pickupShadows[i] as Mesh).visible = box.visible; }`. The scene graph, the visibility and every rendered pixel stay the same.
- Seen 1× (first 2026-12-13, last 2026-12-13)
- Why tonight (plan audit): Performance item, a few lines of growth. Checked scene.ts:134-142: the pickup boxes and their shadows get their position once and are never moved again. Calling `matrixAutoUpdate = false; updateMatrix()` after the position is set gives the same matrices without 12 recomposes per frame on Dust Bowl. matrixWorldAutoUpdate stays on, and the outline children are unaffected. Replace the forEach in update() (:173-177) with an index loop that writes the same visibility. Existing tests check only position, count and visibility.

## Acceptance criteria

None (maintenance: behaviour must not change).

## What you'll see

Nothing should look or feel different. Tonight only drops unused exports, deletes one CSS rule that had no effect, and stops Dust Bowl's pickup boxes recomputing positions that never change.

## How to play-test

1. Race Dust Bowl: the mustard pickup boxes and their shadows sit where they did. Drive through one and it vanishes, then comes back about 5 s later.
2. On a desktop browser (wide window), check that the BEST chip under TIME still has no top outline and tucks under the timer as before.
3. Set a new best lap: the NEW BEST chip slides out under BEST as before, and the time shows on the track card in the menu.
4. Finish Hay Loop and check that Pine Ridge still unlocks on the track select.

## Limits

- At most 40 changed files and 1500 changed lines (journal excluded).
- Net `src/` lines (added − deleted) at most +150; tests don't count. Only a performance item may grow `src/`; every other item should delete code.
- Existing tests and screen stages (`src/**/*.stage.ts`) are append-only tonight: add new files, never edit or delete one.
- No `src/` file may import from `tests/`.
- `CLAUDE.md` may change only to stay accurate about the code.
- The gates check behaviour: exact bot laps and replays, every screen stage's DOM and computed styles, and every track's and car's scene geometry against `main`.

## Expected files

- `src/ui/hud.css`
- `src/ui/best-laps.ts`
- `src/content/tracks.ts`
- `src/render/index.ts`
- `src/render/camera.ts`
- `src/render/dust.ts`
- `src/render/scene.ts`

## Plan audit

Chose C071, C072, C074, C070, C077.

Not chosen tonight (they stay on the list):

- C026: The race-ui line is already fixed in CLAUDE.md. What's left rewrites the owner's stated conventions (folder registration for cars and screens, and the planned cars/features layout). That is the owner's call, not an unattended refactor's.
- C031: Real raw 844/390 literals in render, but reading the token adds imports and a constant in three render files. That grows src/ for a non-performance item. Pair it with a render feature night.
- C041: Duplicate of C031 (same literals, same files), and rejected for the same net-growth reason.
- C006: Already done: src/render/index.ts no longer re-exports any of the seven names. Close the item.
- C047: The two outline fitters use different zero-extent guards in different places. Staying bit-identical needs guard parameters or a wrapper, which cancels most of the saving. Do it when a third outline drawing arrives.
- C055: Needs an edit to src/ui/stages/start.stage.ts, and screen stages are append-only tonight.
- C004: Adds a helper and imports in src/sim to replace five one-line expressions on hot sim paths. src/ grows for no performance gain.
- C008: The local helper adds about as many lines as it removes at two call sites. Cosmetic churn.
- C009: Types-only alias move: one export plus three imports to delete two local aliases. Net growth for no gain.
- C010: Types-only spelling change with zero net lines. Cosmetic churn.
- C015: Couples the results-screen stripe rules into screens.css to save about four lines. Low value. Leave it for a night that works on the stripes.
- C025: Without C055 (blocked by the stage edit) it leaves the bare 8 in start.stage.ts, and the new helper is net about zero lines. Do C025 and C055 together when stages may change.
- C033: Moving msToTicks to format.ts needs a new import in countdown.ts: net about zero lines for two copies of a one-line expression. Low value.
- C029: The sim barrel is the documented sole entry for other layers. Trimming its RNG and replay API would push future features into deep imports.
- C044: Claim partly wrong: BOOST_TOP_SPEED and BOOST_TICKS are imported by src/sim/bot.ts. Refile it with only the unimported names (PICKUP_RADIUS, PICKUP_RESPAWN_TICKS).
- C046: Types-only: an interface for one inline type used twice. Net about zero lines, cosmetic.
- C056: Real per-tick allocation, but trackPosition reads `prev` as the segment hint while the fix would write into it, and nearestGlobal needs a scratch object. Aliasing on the hottest sim path, where replays must stay bit-identical, deserves its own focused night, not a bundle.
- C062: Speeds up stage fixtures, which never ship, not a player frame. It adds module-level cached state shared by every stage for no player-facing win.
- C065: Saves about 4 lines and adds a shared helper with a four-argument signature. As the item says, it's only worth doing when a third pattern overlay arrives.
- C073: Moving reducedMotion into layout.ts is net about +1 line for a non-performance item. It also changes which modules pull in screen-change.css, so the CSS order in the stage bundle could shift. That isn't worth the risk to identical computed styles.
- C076: Real and harmless, but the item itself says to apply it after the open maintenance PR that changes raceLayer's export lands. Doing it now risks a conflict on the same lines in stage.ts for a few saved fixture lines.
