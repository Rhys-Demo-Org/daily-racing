import { describe, expect, it } from 'vitest';
import type { TrackPos } from '../../src/sim/track.ts';
import { buildTrack, nearestGlobal, nearestLocal, trackPosition, validateTrack } from '../../src/sim/track.ts';
import { exactJson, hairpinTrack } from './helpers.ts';

/**
 * Pins the branch where the global re-acquire wins and its result is copied into `out`, including
 * when `out` is `prev` itself (how stepCars calls it).
 */
describe('trackPosition re-acquire written into a reused TrackPos', () => {
  const track = buildTrack(validateTrack(hairpinTrack()));
  // From leg A (z = 0) the car is suddenly on leg B's dirt (z = −16).
  const x = 100;
  const z = -15;
  const start = (): TrackPos => nearestGlobal(track, x, 0);

  it('the case really takes the re-acquire branch', () => {
    expect(nearestLocal(track, x, z, start().seg).distance).toBeGreaterThan(track.halfWidth + 3);
    expect(nearestGlobal(track, x, z).distance).toBeLessThanOrEqual(track.halfWidth);
  });

  it('out === prev gets exactly the global position, every field', () => {
    const prev = start();
    const got = trackPosition(track, x, z, prev, prev);
    expect(got).toBe(prev);
    expect(exactJson(got)).toBe(exactJson(nearestGlobal(track, x, z)));
    expect(exactJson(got)).toBe(exactJson(trackPosition(track, x, z, start())));
  });

  it('a separate out gets the global position and prev is left alone', () => {
    const prev = start();
    const before = exactJson(prev);
    const out: TrackPos = { seg: -1, s: -1, lateral: -1, distance: -1 };
    const got = trackPosition(track, x, z, prev, out);
    expect(got).toBe(out);
    expect(exactJson(out)).toBe(exactJson(nearestGlobal(track, x, z)));
    expect(exactJson(prev)).toBe(before);
  });
});
