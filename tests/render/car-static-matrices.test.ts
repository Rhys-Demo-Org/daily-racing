import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3, Quaternion, Euler } from 'three';
import { buildCar, CAR, CAMERA, createMaterials, playerLivery } from '../../src/render/index.ts';
import { poseCar } from '../../src/render/car.ts';

const mats = createMaterials();

describe('car outline and marker matrices stay correct without per-frame local updates', () => {
  it('hull and crease follow the posed body and roundel; the marker keeps its fixed offset', () => {
    const car = buildCar(playerLivery(1), mats);
    for (const v of [{ x: 12, y: 1.5, z: -40, heading: 1.1, pitch: 0.2 }, { x: -3, y: 0, z: 7, heading: -2.4, pitch: -0.1 }]) {
      poseCar(car, v);
      car.root.updateMatrixWorld();
      for (const part of [car.body, car.roundel, car.marker!]) {
        expect(part.children.length).toBeGreaterThan(0);
        for (const child of part.children) {
          expect(child.matrixAutoUpdate).toBe(false);
          expect(child.matrix.equals(new Matrix4())).toBe(true);
          expect(child.matrixWorld.equals(part.matrixWorld)).toBe(true);
        }
      }
      const marker = car.marker!;
      const local = new Matrix4().compose(
        new Vector3(0, CAR.markerHeight, 0),
        new Quaternion().setFromEuler(new Euler(-(CAMERA.pitchDeg * Math.PI) / 180, 0, 0)),
        new Vector3(1, 1, 1),
      );
      expect(marker.matrix.equals(local)).toBe(true);
      expect(marker.matrixWorld.equals(new Matrix4().multiplyMatrices(car.root.matrixWorld, local))).toBe(true);
    }
  });
});
