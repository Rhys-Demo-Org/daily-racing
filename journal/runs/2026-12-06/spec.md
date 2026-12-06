# Maintenance · Merge duplicate desktop icon rule, fix ramp comments, trim dead exports

Date: 2026-12-06 · mode: maintenance · backlog: none

## Summary

Tonight makes five small, behaviour-neutral fixes. It merges two identical desktop icon-size rules in title.css. It corrects the ramp-limit comments, which promise a landing guarantee that boosted cars (top speed 32) don't get. It drops `export` from three internal track.ts collider types and from the stage fixture's internal raceLayer. It also stops readGamepads building a throwaway filtered array on every poll. No numbers, sim maths, DOM, styles or geometry change: the CSS merge keeps each selector's specificity and no rule in between sets icon size, the type/export edits change no emitted runtime behaviour, and the gamepad loop visits pads in the same order with the same arithmetic.

## Cleanup items

Apply exactly these items from the cleanup list, nothing else. Behaviour must not change.

### C068 · duplication · duplication · worth low · ~5 lines

- Files: `src/ui/title.css` (line 290)
- Claim:
  > title.css has two desktop icon-size rules with the same two declarations: one for the padlock icon on a locked card and one for the RACE button's icon. A change to one desktop icon size can miss the other.
- Evidence:
  > src/ui/title.css:290-293
  > .ui-start.is-desktop .ui-track-card__lock .ui-icon {
  >   width: calc(var(--space-s5) * var(--desktop-scale));
  >   height: calc(var(--space-s5) * var(--desktop-scale));
  > }
  > src/ui/title.css:306-309
  > .ui-start.is-desktop .ui-start__race .ui-icon {
  >   width: calc(var(--space-s5) * var(--desktop-scale));
  >   height: calc(var(--space-s5) * var(--desktop-scale));
  > }
  > The rules between them (:294-305) set only __name, __best and __race, and none of those target .ui-icon. Both selectors have four-class specificity.
- Suggested fix:
  > Merge the two into one rule at :290 with the selector list `.ui-start.is-desktop .ui-track-card__lock .ui-icon, .ui-start.is-desktop .ui-start__race .ui-icon` and delete :306-309. Each selector keeps its own specificity, and no rule in between sets width or height on these icons, so computed styles stay the same. This only deletes lines (net −3).
- Seen 1× (first 2026-12-06, last 2026-12-06)
- Why tonight (plan audit): Verified: title.css:290-293 and :306-309 have the same width/height declarations, and the only other .ui-icon rule in the file (:236) comes before both. The rules between them (:294-305) don't set icon size. Merging into one selector list at :290 keeps specificity and the cascade outcome, so computed styles are identical. It only deletes lines (about −4).

### C063 · sim · docs (CLAUDE.md, comments) · worth medium · ~6 lines

- Files: `src/sim/track.ts`, `src/sim/bot.ts`, `src/sim/car.ts` (line 30)
- Claim:
  > The ramp-limit comments still promise that every full-speed jump lands inside the 25-unit run-out, but they assume dirt top speed 25. Since B12, a boosted car drives at BOOST_TOP_SPEED 32, and validateTrack does not check that. At the allowed maximum ramp (2 high, slope 0.32) a boosted jump is about 35 units long. A future track night that puts pickups near a big ramp would trust a guarantee the validator does not give.
- Evidence:
  > src/sim/track.ts:30-31 `/** Highest ramp allowed. At 2 high every full-speed jump (at most ~23.1 units) lands inside the 25-unit run-out after the lip, so the bot needs no lip-speed planning. */`. bot.ts:98 `(validateTrack keeps every full-speed jump inside the run-out after the lip)`. track.ts:26 and car.ts:84-86 also give the step-up bound only 'at top speed' (0.3 / (25 / 60)). car.ts:40 `export const BOOST_TOP_SPEED = 32;`, and car.ts:42-43 apply it on any surface. Same jump arithmetic as the comment's 23.1 (gravity 22 from car.ts:73, launch vy = v·slope from car.ts:636): at v=25, vy=8, t=(8+√152)/22≈0.924 s, giving 23.1 units. At v=32, vy=10.24, t=(10.24+√192.9)/22≈1.097 s, giving ≈35.1 units, which is more than RAMP_RUNOUT 25 (track.ts:35). Dust Bowl, the only pickup track, is safe today: its ramp is 1 high and 5 long, so a boosted jump is ≈22.7 units.
- Suggested fix:
  > Comment-only. At track.ts:30-31 say the guarantee is for unboosted cars, e.g. '…every unboosted full-speed jump (at most ~23.1 units)…; a boosted car (BOOST_TOP_SPEED) can fly ~35 units off a maximal ramp, so keep pickups' boosts clear of ramp approaches'. Make the same qualification in the bot.ts:98 comment. track.ts:26 / car.ts:84-86 may add 'unboosted' too; the 0.32 slope still holds at 32 (0.3/(32/60)=0.56). No code or numbers change.
- Seen 1× (first 2026-12-06, last 2026-12-06)
- Why tonight (plan audit): Verified: track.ts:30-31 and bot.ts:98 promise every full-speed jump lands inside the 25-unit run-out, but BOOST_TOP_SPEED 32 (car.ts:40-44, any surface) makes a maximal-ramp jump about 35 units long. This is comment-only: qualify the guarantee as 'unboosted' and note that boosts must be kept off ramp approaches, at track.ts:30-31 and bot.ts:98 (optionally track.ts:26 / car.ts:84). Reword inside the existing comment lines (net growth at most 1–2 lines). No code or number changes. It makes the next track or pickup night safer.

### C064 · sim · dead code · worth low · ~3 lines

- Files: `src/sim/track.ts` (line 38)
- Claim:
  > Three track.ts type exports are only used inside track.ts: `CircleCollider`, `BoxCollider` and `ColliderGrid`. Nothing in src/, tests/, harness/, guardrails/ or spikes/ names them. car.ts uses only the `Collider` union.
- Evidence:
  > A repo-wide grep for `CircleCollider|BoxCollider|ColliderGrid` (excluding node_modules) matches only src/sim/track.ts: :38 `export interface CircleCollider`, :49 `export interface BoxCollider`, :60 `export type Collider = CircleCollider | BoxCollider;`, :63 `export interface ColliderGrid`, :101 `grid: ColliderGrid;`, :399 `function buildGrid(...): ColliderGrid`. car.ts:11 imports `type { Collider, Ground, Ramp, Track, TrackPos }`. The barrel src/sim/index.ts does not re-export them, and no guardrails cheat patch quotes these lines.
- Suggested fix:
  > Drop the `export` keyword from the three declarations at track.ts:38, :49 and :63, keeping `Collider`, `Track` and the rest exported. This is types-only, so emitted JS is unchanged. Under erasableSyntaxOnly/verbatimModuleSyntax a non-exported interface can still appear in exported types.
- Seen 1× (first 2026-12-06, last 2026-12-06)
- Why tonight (plan audit): Verified: CircleCollider, BoxCollider and ColliderGrid are named only inside src/sim/track.ts. No tsconfig enables declaration emit, so a non-exported interface used in the exported Track/Collider types still typechecks. Types-only: emitted JS is unchanged and sim results stay bit-identical. Keep Collider, Track and the rest exported.

### C067 · seams · dead code · worth low · ~2 lines

- Files: `src/ui/stages/stage.ts` (line 52)
- Claim:
  > The stage fixture helper `raceLayer` is exported, but only stage.ts itself calls it (from raceStage). No stage, test or harness file imports it. This is the same kind of leftover export as the closed C054 (`carOnTrack`).
- Evidence:
  > src/ui/stages/stage.ts:52 `export function raceLayer(root: HTMLElement): HTMLElement {` and its only call at :106 `const ui = createRaceUi(raceLayer(root), {`. A grep for `\braceLayer\b` across src/, tests/, harness/ and guardrails/ finds only that, game.ts's unrelated local `const raceLayer` (src/game.ts:103) and a local variable in tests/ui/touch-state.test.ts:177. The sibling `menuLayer` is imported by start.stage.ts:9 and track-select.stage.ts:9, so it keeps its export.
- Suggested fix:
  > Drop the `export` keyword from `raceLayer` at src/ui/stages/stage.ts:52. The function and its doc comment stay, and raceStage still calls it, so every stage renders the same DOM.
- Seen 1× (first 2026-12-06, last 2026-12-06)
- History:
  > 2026-12-06: reported by the seams survey; resembles C054, closed in #42
- Why tonight (plan audit): Verified: raceLayer (src/ui/stages/stage.ts:52) is called only at stage.ts:106. Every other match in the repo is an unrelated local variable, and nothing in harness/ or guardrails/ uses it. stage.ts is the fixture helper, not a *.stage.ts screen stage. Dropping the `export` keyword changes no stage DOM. Leave menuLayer exported.

### C069 · performance · performance · worth low · ~10 lines

- Files: `src/input/gamepad.ts` (line 41)
- Claim:
  > readGamepads() runs about twice per rendered frame: through input.read() on every sim tick and through confirm.poll() on every frame. Each call goes through connectedPads(), which builds a fresh `pads` array even when no pad is connected (the usual case on a phone), only to check its length and loop over it once.
- Evidence:
  > src/input/gamepad.ts:41-43 `const pads: Gamepad[] = []; for (const p of list) if (p && p.connected && p.mapping === 'standard') pads.push(p); return pads;` and gamepad.ts:50-51 `const pads = connectedPads(); if (pads.length === 0) return IDLE;`. Callers: src/input/index.ts:54 `const p = readGamepads();` (from read(), which game.ts:253 calls once per tick) and gamepad.ts:75 `readGamepads().confirm` (from confirmMenu(), game.ts:233, every frame). perf.json does not list it among the top 15 allocation sites (the headless run has no pads). So this is one small array per call, about 2 per frame. It is a clear per-frame allocation, not a measured hotspot.
- Suggested fix:
  > In readGamepads, loop over the getGamepads() list directly and skip entries that fail `p && p.connected && p.mapping === 'standard'`. Track whether any pad passed, and return IDLE when none did. connectedPads can then return the raw list (or `[]` when the API is missing or throws) and stop building a filtered array. The merged steer, gas, brake and confirm values come out exactly the same.
- Seen 1× (first 2026-12-06, last 2026-12-06)
- Why tonight (plan audit): Performance: connectedPads (src/input/gamepad.ts:41-43) builds a new filtered array on every readGamepads call, about twice per frame (once per input read and once from confirm.poll), even with no pads. Fix: return the raw getGamepads() list (or [] when the API is missing or throws), loop it in readGamepads, skip entries failing `p && p.connected && p.mapping === 'standard'`, and return IDLE when none passed. Pads are visited in the same order with the same steer sum, clamp and OR logic, so the merged state is identical. Net src change about 0.

## Acceptance criteria

None (maintenance: behaviour must not change).

## What you'll see

Nothing should look or feel different. Tonight merges two identical CSS rules, rewords comments, removes unused exports and stops the gamepad poll allocating an array it doesn't need. Menus, races, the HUD and controls should all behave exactly as before.

## How to play-test

1. Open the title / track-select screen on the phone: cards, the locked card's padlock and the RACE button look as before.
2. On a desktop-size window, check the padlock icon on a locked card and the RACE button's icon are the same size as before.
3. Race a full lap on Dust Bowl with touch controls, grab a pickup and fire the boost: steering, boost and the ramp jump feel unchanged.
4. If you have a gamepad, connect it: the stick steers, the triggers drive and brake, and A presses RACE on the menu, as before.
5. Pause and resume a race, then finish one: the pause card and results screen look and behave as before.

## Limits

- At most 40 changed files and 1500 changed lines (journal excluded).
- Net `src/` lines (added − deleted) at most +150; tests don't count. Only a performance item may grow `src/`; every other item should delete code.
- Existing tests and screen stages (`src/**/*.stage.ts`) are append-only tonight: add new files, never edit or delete one.
- No `src/` file may import from `tests/`.
- `CLAUDE.md` may change only to stay accurate about the code.
- The gates check behaviour: exact bot laps and replays, every screen stage's DOM and computed styles, and every track's and car's scene geometry against `main`.

## Expected files

- `src/ui/title.css`
- `src/sim/track.ts`
- `src/sim/bot.ts`
- `src/sim/car.ts`
- `src/ui/stages/stage.ts`
- `src/input/gamepad.ts`

## Plan audit

Chose C068, C063, C064, C067, C069.

Not chosen tonight (they stay on the list):

- C026: CLAUDE.md's race-ui line is already fixed. What's left rewrites the owner's stated conventions (folder registration for cars and screens, and the planned cars/features layout). That is the owner's call, not an unattended refactor's.
- C031: Real raw 844/390 literals in render. But reading the token adds imports and a constant in three render files, so src/ grows for a non-performance item. Pair it with a render feature night.
- C041: Duplicate of C031 (same literals, same files), and rejected for the same net-growth reason.
- C006: Already done: src/render/index.ts no longer re-exports frameWidthFor, LIGHT_DIRECTION, TOON_STEPS, attachOutline, groundMesh, outlinedFlatMesh or RenderRole. The item should be closed.
- C047: The two outline fitters use different zero-extent guards in different places (1e-6 clamp feeding ox/oz vs `|| 1` only in scale). Staying bit-identical needs guard parameters or a wrapper, which cancels most of the saving. Do it when a third outline drawing arrives.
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
- C056: Real per-tick allocation. But trackPosition reads `prev` as the segment hint while the fix writes into it, and nearestGlobal needs a scratch object. Aliasing on the hottest sim path, where replays must stay bit-identical, deserves its own focused night, not a bundle.
- C062: Speeds up stage fixtures, which never ship, not a player frame. It adds module-level cached state shared by every stage for no player-facing win.
- C065: Saves about 4 lines and adds a shared helper with a four-argument signature. As the item says, it's only worth doing when a third pattern overlay arrives.
