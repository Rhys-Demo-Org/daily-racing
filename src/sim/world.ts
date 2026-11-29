// The world: track, cars and race state, advanced one fixed tick at a time.
import type { CarInput, CarView, RaceView, TrackData } from './types.ts';
import type { CarState } from './car.ts';
import { carView, carViewInto, createCar, stepCars } from './car.ts';
import type { RacerState } from './race.ts';
import {
  COUNTDOWN_TICKS,
  countdownValue,
  createRacer,
  positions,
  raceDistance,
  racePhase,
  racerView,
  updateRacer,
} from './race.ts';
import type { PickupState } from './pickups.ts';
import { beginPickupTick, collectPickups, createPickups } from './pickups.ts';
import type { Rng } from './rng.ts';
import { createRng, nextRange } from './rng.ts';
import type { Track } from './track.ts';
import { buildTrack, sampleAt, validateTrack } from './track.ts';
import { clamp } from './vec.ts';

export interface WorldOptions {
  seed: number;
  /** Number of cars; car 0 is the player. */
  carCount: number;
}

export interface World {
  track: Track;
  seed: number;
  rng: Rng;
  /** Ticks stepped since creation (the countdown is the first COUNTDOWN_TICKS of them). */
  tick: number;
  cars: CarState[];
  racers: RacerState[];
  /** Pickup tracks only: the boxes and every car's power-up and boost (see pickups.ts). */
  pickups?: PickupState;
}

/** Distance from the start line to the first grid slot, and between rows, in units. */
const GRID_FIRST = 6;
const GRID_ROW_GAP = 6;
/** Lateral offset of the two grid columns from the centreline. */
const GRID_COLUMN = 2;
/** Max random grid jitter per seed: along the track and sideways. */
const GRID_JITTER_ALONG = 0.6;
const GRID_JITTER_SIDE = 0.4;
/** Slots from this index on (races of five or more cars reach them) follow the centreline back, since the
 * track may already curve that far behind the line, and sit in narrower columns, clear of the props. */
const GRID_CURVED_FROM = 4;
const GRID_CURVED_COLUMN = 1.5;

/** This tick's sanitised inputs (scratch reused every tick, so stepping doesn't allocate). */
const clean: CarInput[] = [];

/**
 * Creates a world at tick 0 (start of the countdown). Cars are staggered in two columns behind
 * the start line, all facing the start heading (slots from GRID_CURVED_FROM on follow the centreline
 * and face along it); the seed nudges each slot slightly.
 */
export function createWorld(trackData: TrackData, options: WorldOptions): World {
  const track = buildTrack(validateTrack(trackData));
  if (!Number.isInteger(options.carCount) || options.carCount < 1) {
    throw new Error('createWorld: carCount must be a positive integer');
  }
  const rng = createRng(options.seed);
  const h = track.layout.startHeading;
  const fx = Math.sin(h);
  const fz = -Math.cos(h);
  const sx = track.xs[0] as number;
  const sz = track.zs[0] as number;
  const cars: CarState[] = [];
  const racers: RacerState[] = [];
  for (let i = 0; i < options.carCount; i++) {
    const back = GRID_FIRST + i * GRID_ROW_GAP + nextRange(rng, -GRID_JITTER_ALONG, GRID_JITTER_ALONG);
    const column = i < GRID_CURVED_FROM ? GRID_COLUMN : GRID_CURVED_COLUMN;
    const side = (i % 2 === 0 ? -column : column) + nextRange(rng, -GRID_JITTER_SIDE, GRID_JITTER_SIDE);
    // Right of the heading is (−fz, fx).
    let car: CarState;
    if (i < GRID_CURVED_FROM) {
      car = createCar(track, sx - fx * back - fz * side, sz - fz * back + fx * side, h);
    } else {
      const p = sampleAt(track, track.length - back);
      car = createCar(track, p.x + Math.cos(p.heading) * side, p.z + Math.sin(p.heading) * side, p.heading);
    }
    cars.push(car);
    racers.push(createRacer(car.pos.s, track.length));
  }
  const pickups = createPickups(track.layout.pickups, options.carCount);
  return { track, seed: options.seed, rng, tick: 0, cars, racers, ...(pickups && { pickups }) };
}

/** Steer as replays store it: int8 steps of 1/127 (non-finite steer is 0). Live play goes through
 * this too, so live play and replays are bit-identical. */
export function steerToInt8(steer: number): number {
  // `|| 0` turns −0 into +0, matching what a decoded replay yields.
  return Math.round(Number.isFinite(steer) ? clamp(steer, -1, 1) * 127 : 0) || 0;
}

/** Advances the world by exactly one tick. `inputs[i]` drives car i (missing = no input). During
 * the countdown inputs are ignored and nothing moves. Each car's `action` fires its own power-up,
 * on pickup tracks only. */
export function stepWorld(world: World, inputs: readonly CarInput[]): void {
  if (world.tick < COUNTDOWN_TICKS) {
    world.tick++;
    return;
  }
  for (let i = 0; i < world.cars.length; i++) {
    const input = inputs[i];
    const c = (clean[i] ??= { steer: 0, throttle: false, brake: false });
    c.steer = input === undefined ? 0 : steerToInt8(input.steer) / 127;
    c.throttle = input?.throttle === true;
    c.brake = input?.brake === true;
  }
  const pickups = world.pickups;
  if (pickups) {
    stepCars(world.cars, clean, world.track, beginPickupTick(pickups, inputs));
    collectPickups(pickups, world.track.layout.pickups, world.cars);
  } else {
    stepCars(world.cars, clean, world.track);
  }
  world.tick++;
  const raceTick = world.tick - COUNTDOWN_TICKS;
  for (let i = 0; i < world.cars.length; i++) {
    const car = world.cars[i] as CarState;
    updateRacer(world.racers[i] as RacerState, car.pos.s, world.track.length, raceTick, world.track.data.laps);
  }
}

/** Views of every car, in car index order (0 = player). */
export function carViews(world: World): CarView[] {
  return world.cars.map((car) => carView(car, world.track));
}

/** carViews(world) written into `out` (one view per car, as carViews made them) in place. */
export function carViewsInto(world: World, out: CarView[]): void {
  for (let i = 0; i < world.cars.length; i++) carViewInto(world.cars[i] as CarState, world.track, out[i] as CarView);
}

/** Race state for the HUD. */
export function raceView(world: World): RaceView {
  const length = world.track.length;
  const distances = world.racers.map((r, i) => raceDistance(r, (world.cars[i] as CarState).pos.s, length));
  const pos = positions(world.racers, distances);
  const view: RaceView = {
    phase: racePhase(world.tick, world.racers[0]),
    countdown: countdownValue(world.tick),
    raceTick: Math.max(0, world.tick - COUNTDOWN_TICKS),
    racers: world.racers.map((r, i) => racerView(r, world.track.data.laps, pos[i] as number)),
  };
  const p = world.pickups;
  if (p) {
    view.pickups = p.respawn.map((ticks) => ticks === 0);
    view.racers.forEach((r, i) => {
      r.armed = p.armed[i] as boolean;
      r.boostTicks = p.boostTicks[i] as number;
    });
  }
  return view;
}
