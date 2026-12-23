/** The leather cup the dice are thrown from, standing on its mouth: y = 0 is the mouth. */
import * as THREE from "three";
import { shadowed, standard, turned, type Look } from "../surfaces";

export const CUP_HEIGHT = 2.7;

export function cupMesh(look: Look): THREE.Group {
  const group = new THREE.Group();
  const [mouth, base, h] = [1.3, 1.08, CUP_HEIGHT];
  group.add(
    shadowed(
      new THREE.Mesh(
        turned([
          [mouth, 0],
          [mouth + 0.07, 0.03],
          [mouth + 0.07, 0.2],
          [mouth, 0.24],
          [base + 0.06, h - 0.36],
          [base + 0.1, h - 0.32],
          [base + 0.1, h - 0.12],
          [base, h],
          [0, h],
        ]),
        look.leather,
      ),
    ),
    new THREE.Mesh(
      turned([
        [mouth, 0],
        [mouth - 0.1, 0.04],
        [base - 0.06, h - 0.12],
        [0, h - 0.12],
      ]),
      look.lining,
    ),
  );
  const thread = standard({ color: "#c9a26a", roughness: 0.9 });
  for (const [r, y] of [
    [mouth + 0.02, 0.3],
    [base + 0.075, h - 0.42],
  ]) {
    const stitch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 48), thread);
    stitch.rotation.x = Math.PI / 2;
    stitch.position.y = y;
    group.add(stitch);
  }
  return group;
}
