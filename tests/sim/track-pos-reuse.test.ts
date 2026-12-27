import { describe, expect, it } from 'vitest';
import type { CarInput } from '../../src/sim/types.ts';
import type { TrackPos } from '../../src/sim/track.ts';
import { surfaceAt, trackPosition } from '../../src/sim/track.ts';
import { COUNTDOWN_TICKS } from '../../src/sim/race.ts';
import { createWorld, stepWorld } from '../../src/sim/world.ts';
import { TRACKS, botsFor, exactJson } from './helpers.ts';

/** Car 0 weaves off the track and back (so the global re-acquire runs); the rest are bots. */
function weave(t: number): CarInput {
  return { steer: Math.sin(t / 37) > 0.3 ? 1 : Math.sin(t / 37) < -0.3 ? -1 : 0, throttle: t % 90 < 70, brake: false };
}

describe('car TrackPos reuse', () => {
  for (const data of TRACKS) {
    it(`${data.id}: each car keeps one TrackPos, and it matches a fresh trackPosition every tick`, () => {
      const world = createWorld(data, { seed: 11, carCount: 6 });
      const bots = botsFor(world);
      const objects = world.cars.map((c) => c.pos);
      let global = 0;
      for (let t = 0; t < COUNTDOWN_TICKS + 1800; t++) {
        const prev: TrackPos[] = world.cars.map((c) => ({ ...c.pos }));
        const inputs = bots.map((b) => b.input(world));
        inputs[0] = weave(t);
        stepWorld(world, inputs);
        world.cars.forEach((car, i) => {
          expect(car.pos).toBe(objects[i]);
          const fresh = trackPosition(world.track, car.x, car.z, prev[i] as TrackPos);
          expect(exactJson(car.pos)).toBe(exactJson(fresh));
          expect(car.surface).toBe(surfaceAt(world.track, fresh, car.x, car.z));
          if (fresh.distance > world.track.halfWidth + 3) global++;
        });
      }
      expect(objects.every((o, i) => o !== objects[i - 1])).toBe(true);
      expect(global).toBeGreaterThan(0);
    });
  }
});
