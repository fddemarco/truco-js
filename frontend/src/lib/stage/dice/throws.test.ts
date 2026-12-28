// @vitest-environment node
import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { FLIGHT_S, TOSS_S, tossLeft, tossPace } from "./toss";
import { FACE, flight, swapFaces, topOf, variety, type Turn } from "./throws";

const NUMBERS = [1, 2, 3, 4, 5, 6];
const COUNTS = [1, 2, 3, 4, 5];
const up = new Vector3(0, 1, 0);
const face = (n: number) => new Vector3(...FACE[n]);
const quat = (turn: Turn) => new Quaternion(...turn);

describe("the recorded throws", () => {
  it("land on the server's number, whatever the recording shows (ADR 0017)", () => {
    for (const count of COUNTS) {
      for (let seed = 0; seed < variety(count); seed++) {
        const thrown = flight(count, seed);
        for (let i = 0; i < count; i++) {
          const { turn } = thrown.at(i, Infinity);
          for (const wanted of NUMBERS) {
            const shown = face(wanted)
              .applyQuaternion(quat(swapFaces(wanted, topOf(turn))))
              .applyQuaternion(quat(turn));
            expect(shown.dot(up)).toBeGreaterThan(0.999);
          }
        }
      }
    }
  });

  it("have opposite faces that add up to 7", () => {
    for (const n of NUMBERS) expect(face(n).dot(face(7 - n))).toBe(-1);
  });

  it("end with every die flat on the felt, apart from the others", () => {
    for (const count of COUNTS) {
      for (let seed = 0; seed < variety(count); seed++) {
        const thrown = flight(count, seed);
        const at = Array.from({ length: count }, (_, i) => thrown.at(i, Infinity).position);
        at.forEach(([x, y, z], i) => {
          expect(y).toBeCloseTo(0.5, 1);
          expect(Math.abs(x)).toBeLessThan(3.7);
          expect(Math.abs(z)).toBeLessThan(2.7);
          for (const [ox, , oz] of at.slice(i + 1))
            expect(Math.hypot(x - ox, z - oz)).toBeGreaterThan(1.3);
        });
      }
    }
  });

  it("never jump from a frame to the next", () => {
    for (const count of COUNTS) {
      const thrown = flight(count, 3);
      for (let i = 0; i < count; i++) {
        let last = thrown.at(i, 0);
        for (let time = 1 / 60; time < thrown.seconds; time += 1 / 60) {
          const next = thrown.at(i, time);
          const moved = new Vector3(...next.position).distanceTo(new Vector3(...last.position));
          expect(moved).toBeLessThan(0.45);
          expect(quat(next.turn).angleTo(quat(last.turn))).toBeLessThan(0.9);
          last = next;
        }
      }
    }
  });

  it("are the same for the same seed, and as long as the table waits", () => {
    for (const count of COUNTS) {
      expect(variety(count)).toBeGreaterThanOrEqual(16);
      for (let seed = 0; seed < variety(count); seed++) {
        expect(flight(count, seed).seconds).toBeLessThanOrEqual(FLIGHT_S);
        expect(flight(count, seed + 2 * variety(count)).at(0, 0.5)).toEqual(
          flight(count, seed).at(0, 0.5),
        );
      }
    }
  });
});

describe("how long a throw takes", () => {
  it("counts what was already shaken while the server answered", () => {
    expect(tossLeft(null)).toBe(TOSS_S);
    expect(tossLeft(0.3)).toBeCloseTo(TOSS_S - 0.3);
    expect(tossLeft(5)).toBeCloseTo(TOSS_S - 1.1);
  });

  it("follows the profile's speed, faster at a full table", () => {
    expect(tossPace(0.5, 2)).toBe(1);
    expect(tossPace(1, 2)).toBe(1.4);
    expect(tossPace(0.1, 2)).toBe(0.4);
    expect(tossPace(0.5, 6)).toBe(0.75);
  });
});
