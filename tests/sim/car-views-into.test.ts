import { describe, expect, it } from 'vitest';
import { carViews, carViewsInto, createBot, createWorld, stepWorld, type CarInput, type CarView } from '../../src/sim/index.ts';
import { dustBowl } from './helpers.ts';

describe('carViewsInto', () => {
  it('refills two swapped buffers with exactly what carViews builds, tick by tick', () => {
    const carCount = 6;
    const a = createWorld(dustBowl, { seed: 7, carCount });
    const b = createWorld(dustBowl, { seed: 7, carCount });
    const botsA = Array.from({ length: carCount }, (_, i) => createBot(a, i));
    const botsB = Array.from({ length: carCount }, (_, i) => createBot(b, i));
    let prev: CarView[] = carViews(b);
    let curr: CarView[] = prev.map((v) => ({ ...v }));
    for (let t = 0; t < 900; t++) {
      stepWorld(a, botsA.map((bot): CarInput => bot.input(a)));
      stepWorld(b, botsB.map((bot): CarInput => bot.input(b)));
      [prev, curr] = [curr, prev];
      const before = curr.slice();
      carViewsInto(b, curr);
      expect(curr).toEqual(carViews(a));
      for (let i = 0; i < carCount; i++) expect(curr[i]).toBe(before[i]);
      expect(curr).not.toBe(prev);
    }
  });
});
