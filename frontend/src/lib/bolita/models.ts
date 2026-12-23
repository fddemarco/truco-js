/** What Modo Fiesta brings to the cup game's 3D table (B7.3), made in code like the rest. */
import * as THREE from "three";
import { painted, shadowed, standard, turned, type Look } from "$lib/stage/surfaces";

/** How far its toe is in front of the boot's own middle. */
export const TOE = 1.75;

/** A football boot and its sock, the toe toward the back of the table and the leg toward the player. */
export function boot(): THREE.Group {
  const group = new THREE.Group();
  const side = new THREE.Shape();
  side.moveTo(-1.05, 0.1);
  side.lineTo(1, 0.1);
  side.quadraticCurveTo(1.4, 0.15, 1.3, 0.45);
  side.bezierCurveTo(1.1, 0.8, 0.5, 0.85, 0, 1.35);
  side.lineTo(-0.95, 1.5);
  side.quadraticCurveTo(-1.2, 0.8, -1.05, 0.1);
  const width = 0.55;
  const body = new THREE.ExtrudeGeometry(side, {
    depth: width,
    bevelThickness: 0.2,
    bevelSize: 0.12,
    bevelSegments: 5,
    curveSegments: 14,
  });
  body.translate(0, 0, -width / 2);
  const leather = standard({ color: "#f4c20d", roughness: 0.4 });
  const black = standard({ color: "#17171c", roughness: 0.5 });
  const parts: THREE.Mesh[] = [new THREE.Mesh(body, leather)];
  for (const [i, x] of [-0.25, 0.1, 0.45].entries()) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.75 - i * 0.12, width + 0.44),
      black,
    );
    stripe.position.set(x, 0.6 - i * 0.05, 0);
    stripe.rotation.z = 0.45;
    parts.push(stripe);
  }
  const stud = new THREE.CylinderGeometry(0.1, 0.07, 0.2, 8);
  for (const x of [-0.8, -0.3, 0.45, 0.95])
    for (const z of [-0.25, 0.25]) {
      const mesh = new THREE.Mesh(stud, black);
      mesh.position.set(x, -0.08, z);
      parts.push(mesh);
    }
  const length = 34; // its end is always out of the picture
  const sock = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 0.42, length, 24),
    standard({
      roughness: 0.95,
      map: painted(8, 768, (c, w, h) => {
        c.fillStyle = "#7cc4ee";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#f5f5f0";
        for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 32);
      }),
    }),
  );
  const lean = 1.32; // from upright toward the player
  sock.rotation.z = lean;
  sock.position.set(-0.45 - (Math.sin(lean) * length) / 2, 1.05 + (Math.cos(lean) * length) / 2, 0);
  group.add(...parts.map(shadowed), shadowed(sock));
  group.rotation.y = Math.PI / 2;
  group.scale.setScalar(1.2);
  const holder = new THREE.Group();
  holder.add(group);
  return holder;
}

/** A chopp of beer lying on its side, its length along x and its middle at the origin. */
export function chopp(look: Look): THREE.Group {
  const mug = new THREE.Group();
  const wall = new THREE.Mesh(
    turned([
      [0, 0.15],
      [0.72, 0.15],
      [0.76, 2],
      [0.86, 2],
      [0.88, 0.1],
      [0.8, 0],
      [0, 0],
    ]),
    look.clear,
  );
  const beer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.7, 1.35, 32),
    standard({ color: "#e89a16", roughness: 0.1, transparent: true, opacity: 0.88 }),
  );
  beer.position.y = 0.85;
  const foam = new THREE.Mesh(
    turned([
      [0.72, 1.5],
      [0.78, 1.95],
      [0.7, 2.2],
      [0.35, 2.32],
      [0, 2.3],
    ]),
    standard({ color: "#fff6e0", roughness: 0.9 }),
  );
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 10, 24, Math.PI), look.clear);
  handle.position.set(0.85, 1.05, 0);
  handle.rotation.z = -Math.PI / 2;
  mug.add(shadowed(beer), shadowed(foam), wall, handle);
  mug.position.x = 1.05;
  mug.rotation.z = Math.PI / 2;
  const group = new THREE.Group();
  group.add(mug);
  return group;
}

/** Beer on the felt, flat, `w` by `d`: amber with foam on its edges. */
export function puddle(w: number, d: number): THREE.Mesh<THREE.PlaneGeometry, THREE.Material> {
  const map = painted(768, 384, (c, cw, ch) => {
    /** A point of a rounded, uneven outline; `k` 1 is its edge and 0 its middle. */
    const edge = (angle: number, k: number) => {
      const wave =
        0.93 +
        0.03 * Math.sin(angle * 3 + 2) +
        0.025 * Math.sin(angle * 5 + 0.6) +
        0.015 * Math.sin(angle * 8);
      const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.7;
      return [
        (cw / 2) * (1 + round(Math.cos(angle)) * wave * k),
        (ch / 2) * (1 + round(Math.sin(angle)) * wave * k),
      ] as const;
    };
    c.beginPath();
    for (let i = 0; i <= 160; i++) c.lineTo(...edge((i / 160) * 2 * Math.PI, 1));
    c.fillStyle = "rgb(196 104 8 / 0.8)";
    c.fill();
    c.clip();
    // Foam: thick at the edge, a few bubbles inside.
    for (let i = 0; i < 1500; i++) {
      const [x, y] = edge(Math.random() * 2 * Math.PI, 1 - Math.random() ** 3 * 0.6);
      c.beginPath();
      c.arc(x, y, 1 + Math.random() ** 2 * 7, 0, 2 * Math.PI);
      c.fillStyle = `rgb(255 246 222 / ${0.15 + Math.random() * 0.45})`;
      c.fill();
    }
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    standard({ map, roughness: 0.12, transparent: true, depthWrite: false, envMapIntensity: 1.3 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  mesh.renderOrder = -1; // under the cups' shades
  mesh.receiveShadow = true;
  return mesh;
}

/** Drops thrown up from one point, falling back. `at(t)` places them, t from 0 to 1. */
export function splash(colours: readonly string[], count = 60) {
  const mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.1, 8, 6),
    standard({ roughness: 0.3 }),
    count,
  );
  mesh.frustumCulled = false;
  const ways = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
    const [around, out] = [Math.random() * 2 * Math.PI, 0.8 + Math.random() * 3];
    return {
      x: Math.cos(around) * out,
      z: Math.sin(around) * out * 0.7,
      up: 5 + Math.random() * 6,
    };
  });
  const place = new THREE.Matrix4();
  const at = (t: number) => {
    ways.forEach(({ x, z, up }, i) => {
      const size = 1 - t * 0.7;
      place.makeScale(size, size, size);
      place.setPosition(x * t, Math.max(0, up * t - 9 * t * t), z * t);
      mesh.setMatrixAt(i, place);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  at(0);
  return { mesh, at };
}
