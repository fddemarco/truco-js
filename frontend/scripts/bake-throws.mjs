/**
 * Records the dice throws of the 3D generala (src/lib/generala/throws.json): Rapier, a physics
 * engine, runs here, once, and the table only plays the recordings back, so no engine is
 * shipped to the browser (docs/adr/0017).
 *
 *   pnpm bake-throws
 *
 * Units: a die is 1 wide, the floor is y = 0. Each throw is a run of samples at HZ; a sample is
 * seven int16 per die: x, y, z (thousandths) and the quaternion x, y, z, w (32767 = 1).
 */
import RAPIER from "@dimforge/rapier3d-compat";
import { writeFileSync } from "node:fs";

const PER_COUNT = 10; // throws kept for each number of dice; mirroring doubles them
const HZ = 30;
const STEPS_PER_SAMPLE = 4;
const MAX_S = 1.75; // a longer throw makes the table wait: `FLIGHT_S` in throws.ts
const TRAY = { x: 4.2, z: 3.2 }; // half sizes of the felt between the walls
const EDGE = 0.09; // the die's rounded edge
const MOUTH = { x: 2, y: 3.1, z: 1.4 }; // the cup's mouth
const OUT = { x: -0.77, y: -0.16, z: -0.62 }; // the way the dice leave it

/** Small seeded generator, so a bake can be repeated. */
function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tray(world) {
  const fixed = (hx, hy, hz, x, y, z) =>
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setTranslation(x, y, z)
        .setFriction(0.55)
        .setRestitution(0.3),
    );
  fixed(20, 1, 20, 0, -1, 0);
  fixed(1, 6, 20, TRAY.x + 1, 6, 0);
  fixed(1, 6, 20, -TRAY.x - 1, 6, 0);
  fixed(20, 6, 1, 0, 6, TRAY.z + 1);
  fixed(20, 6, 1, 0, 6, -TRAY.z - 1);
}

function throwDice(count, random) {
  const world = new RAPIER.World({ x: 0, y: -30, z: 0 });
  world.timestep = 1 / (HZ * STEPS_PER_SAMPLE);
  tray(world);
  const spread = (size) => (random() - 0.5) * size;
  const bodies = Array.from({ length: count }, (_, i) => {
    const back = 0.5 + Math.floor(i / 2) * 1.15; // two abreast inside the cup
    const side = count === 1 ? 0 : i % 2 ? 0.55 : -0.55;
    const speed = 9 + random() * 3;
    const q = [spread(2), spread(2), spread(2), spread(2)];
    const length = Math.hypot(...q);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(
          MOUTH.x - OUT.x * back - OUT.z * side,
          MOUTH.y - OUT.y * back + spread(0.1),
          MOUTH.z - OUT.z * back + OUT.x * side,
        )
        .setRotation({ x: q[0] / length, y: q[1] / length, z: q[2] / length, w: q[3] / length })
        .setLinvel(
          OUT.x * speed + spread(2.5),
          OUT.y * speed + spread(1),
          OUT.z * speed + spread(2.5),
        )
        .setAngvel({ x: spread(30), y: spread(30), z: spread(30) })
        .setCcdEnabled(true),
    );
    const half = 0.5 - EDGE;
    world.createCollider(
      RAPIER.ColliderDesc.roundCuboid(half, half, half, EDGE)
        .setFriction(0.45)
        .setRestitution(0.35),
      body,
    );
    return body;
  });

  const samples = [];
  let still = 0;
  while (samples.length < MAX_S * HZ && still < 4) {
    const sample = [];
    for (const body of bodies) {
      const p = body.translation();
      const r = body.rotation();
      sample.push(...[p.x, p.y, p.z].map((v) => Math.round(v * 1000)));
      sample.push(...[r.x, r.y, r.z, r.w].map((v) => Math.round(v * 32767)));
    }
    samples.push(sample);
    const moving = bodies.some((b) => {
      const v = b.linvel();
      const w = b.angvel();
      return Math.hypot(v.x, v.y, v.z) > 0.03 || Math.hypot(w.x, w.y, w.z) > 0.05;
    });
    still = moving ? 0 : still + 1;
    for (let i = 0; i < STEPS_PER_SAMPLE; i++) world.step();
  }
  const usable = still >= 4 && settledWell(bodies);
  world.free();
  return usable ? samples : null;
}

/** Every die flat on the felt, off the walls, and far enough from the others to be tapped. */
function settledWell(bodies) {
  const at = bodies.map((b) => b.translation());
  const flat = bodies.every((b) => {
    const { x, y, z, w } = b.rotation();
    // How much each of the die's axes points up: one of them must, fully.
    const up = [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)];
    return Math.max(...up.map(Math.abs)) > 0.9995;
  });
  const low = at.every((p) => Math.abs(p.y - 0.5) < 0.02);
  const inside = at.every((p) => Math.abs(p.x) < TRAY.x - 0.6 && Math.abs(p.z) < TRAY.z - 0.6);
  const apart = at.every((a, i) =>
    at.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.z - b.z) > 1.35),
  );
  return flat && low && inside && apart;
}

await RAPIER.init();
const random = mulberry32(20261222);
const throws = {};
for (let count = 1; count <= 5; count++) {
  const kept = [];
  let tries = 0;
  while (kept.length < PER_COUNT) {
    tries++;
    const samples = throwDice(count, random);
    if (samples) kept.push(Buffer.from(Int16Array.from(samples.flat()).buffer).toString("base64"));
  }
  throws[count] = kept;
  const seconds = kept.map((b) => (b.length * 3) / 4 / 14 / count / HZ);
  console.log(
    `${count} dice: kept ${kept.length} of ${tries}, ${Math.min(...seconds).toFixed(1)} to ${Math.max(...seconds).toFixed(1)} s`,
  );
}
const out = new URL("../src/lib/generala/throws.json", import.meta.url);
writeFileSync(out, `${JSON.stringify({ hz: HZ, throws })}\n`);
