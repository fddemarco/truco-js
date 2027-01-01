/**
 * The light of the 3D tables, faked as the games of the nineties did, because a phone draws it
 * many times faster than the real one (docs/adr/2027-01-01-the-light-of-the-3d-tables-is-faked.md):
 *
 * - How much a thing faces each light is worked out at its corners, not at each pixel.
 * - Its shine is a small painted picture of the room, looked up by which way it faces.
 * - The pool of light under the lamp is one sum per pixel, the same for everything.
 * - Nothing casts a shadow: what stands on the table has its dark patch (`contact`, surfaces.ts).
 */
import * as THREE from "three";

/** Where the light comes from. One table is open at a time, so all its things share it. */
export const LIGHT = {
  /** Where the lamp hangs and what it points at, as a direction. */
  lamp: { value: new THREE.Vector3(0, 16, 0) },
  aim: { value: new THREE.Vector3(0, -1, 0) },
  /** The cosines where its pool ends and where it starts to fade. */
  pool: { value: new THREE.Vector2(0.8, 0.95) },
  /** How strong it is, and everything else. */
  power: { value: 1 },
  ambient: { value: 1 },
  room: { value: null as THREE.Texture | null },
};

/** What a surface shines with, painted small: the lamp above, the window to a side, the bar below. */
function paintRoom(): THREE.CanvasTexture {
  const n = 128;
  const canvas = Object.assign(document.createElement("canvas"), { width: n, height: n });
  const c = canvas.getContext("2d")!;
  const glow = (x: number, y: number, r: number, colour: string, alpha: number) => {
    const g = c.createRadialGradient(x * n, y * n, 0, x * n, y * n, r * n);
    g.addColorStop(0, `rgb(${colour} / ${alpha})`);
    g.addColorStop(0.45, `rgb(${colour} / ${alpha * 0.45})`);
    g.addColorStop(1, `rgb(${colour} / 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  };
  c.fillStyle = "#1c120c";
  c.fillRect(0, 0, n, n);
  glow(0.5, 1, 0.45, "255 150 80", 0.45);
  glow(0.9, 0.42, 0.3, "130 165 255", 0.65);
  glow(0.4, 0.2, 0.34, "255 205 140", 0.8);
  glow(0.4, 0.2, 0.13, "255 250 235", 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Paints the room for a table that opens; the stage disposes of it. */
export const openRoom = (): THREE.Texture => (LIGHT.room.value = paintRoom());

const VERTEX_TOP = /* glsl */ `
  uniform vec3 aim;
  uniform float ambient;
  uniform float metal;
  varying vec3 vAt;
  varying vec3 vLamp;
  varying vec3 vRest;
  #ifdef DOUBLE_SIDED
    varying vec3 vLampBack;
    varying vec3 vRestBack;
  #endif
  #ifdef GLOSS
    varying vec2 vRoom;
  #endif
  // The rest of the light: a warm room, brighter from above and from the player's side, and the
  // window at the back.
  vec3 restOf(vec3 n) {
    return ambient * (
      mix(vec3(0.07, 0.045, 0.03), vec3(0.17, 0.13, 0.1), n.y * 0.5 + 0.5)
      + vec3(0.3, 0.215, 0.145) * max(dot(n, vec3(0.148, 0.593, 0.791)), 0.0)
      + vec3(0.05, 0.085, 0.22) * max(dot(n, vec3(0.724, 0.31, -0.62)), 0.0)
    );
  }
`;

const VERTEX_END = /* glsl */ `
  vec3 facing = normal;
  vec4 at = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    facing = mat3(instanceMatrix) * facing;
    at = instanceMatrix * at;
  #endif
  vAt = (modelMatrix * at).xyz;
  vec3 seen = normalize(normalMatrix * facing);
  vec3 n = (vec4(seen, 0.0) * viewMatrix).xyz;
  // The same way for everything: the table's corners are so far away that what it got from
  // each would leave the middle in the dark.
  vec3 toLamp = -aim;
  vec3 shine = vec3(1.0, 0.645, 0.323) * (1.0 - metal);
  vLamp = shine * max(dot(n, toLamp), 0.0);
  vRest = restOf(n) * (1.0 - metal);
  #ifdef DOUBLE_SIDED
    vLampBack = shine * max(-dot(n, toLamp), 0.0);
    vRestBack = restOf(-n) * (1.0 - metal);
  #endif
  #ifdef GLOSS
    // From where it is seen, not only which way it faces: a flat top shines too.
    vec3 glance = reflect(normalize(mvPosition.xyz), seen);
    vRoom = glance.xy / (2.0 * sqrt(dot(glance.xy, glance.xy) + (glance.z + 1.0) * (glance.z + 1.0)) + 0.001) + 0.5;
  #endif
`;

const FRAGMENT_TOP = /* glsl */ `
  uniform vec3 lamp;
  uniform vec3 aim;
  uniform vec2 pool;
  uniform float power;
  uniform float ambient;
  uniform vec3 own;
  uniform float sheen;
  varying vec3 vAt;
  varying vec3 vLamp;
  varying vec3 vRest;
  #ifdef DOUBLE_SIDED
    varying vec3 vLampBack;
    varying vec3 vRestBack;
  #endif
  #ifdef GLOSS
    uniform sampler2D room;
    uniform float gloss;
    uniform float blur;
    uniform float metal;
    varying vec2 vRoom;
  #endif
`;

const FRAGMENT_LIGHT = /* glsl */ `
  vec3 down = vAt - lamp;
  float far2 = dot(down, down);
  float lit = power / far2 * smoothstep(pool.x, pool.y, dot(down, aim) * inversesqrt(far2));
  vec3 lampLight = vLamp;
  vec3 rest = vRest;
  #ifdef DOUBLE_SIDED
    if (!gl_FrontFacing) { lampLight = vLampBack; rest = vRestBack; }
  #endif
  vec3 colour = diffuseColor.rgb;
  #ifndef GLOSS
    colour += sheen;
    rest += 0.15 * ambient;
  #endif
  vec3 outgoingLight = colour * (lampLight * lit + rest) + own;
  #ifdef GLOSS
    outgoingLight += texture2D(room, vRoom, blur).rgb * mix(vec3(1.0), diffuseColor.rgb, metal)
      * gloss * (0.35 * ambient + 0.65 * min(lit, 1.2));
  #endif
`;

export interface SurfaceOptions extends THREE.MeshBasicMaterialParameters {
  /** From a mirror (0) to cloth (1). */
  roughness?: number;
  metalness?: number;
  /** How much more or less it shines than its roughness says. */
  shine?: number;
  /** Light of its own. */
  glow?: THREE.ColorRepresentation;
}

/** What things are made of. */
export class Surface extends THREE.MeshBasicMaterial {
  roughness: number;
  metalness: number;
  shine: number;
  readonly glow = new THREE.Color(0);

  constructor({ roughness = 1, metalness = 0, shine = 1, glow = 0, ...rest }: SurfaceOptions = {}) {
    super(rest);
    this.roughness = roughness;
    this.metalness = metalness;
    this.shine = shine;
    this.glow.set(glow);
    if (roughness < 0.75) this.defines = { GLOSS: "" };
  }

  override copy(from: this): this {
    super.copy(from);
    this.roughness = from.roughness;
    this.metalness = from.metalness;
    this.shine = from.shine;
    this.glow.copy(from.glow);
    this.defines = { ...from.defines };
    return this;
  }

  override onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms): void {
    const smooth = (1 - this.roughness) ** 2;
    Object.assign(shader.uniforms, LIGHT, {
      metal: { value: this.metalness },
      gloss: {
        value: this.shine * (1.9 * this.metalness + (1 - this.metalness) * (0.06 + 0.8 * smooth)),
      },
      blur: { value: 5 * this.roughness },
      own: { value: this.glow },
      // The pale veil of what has no shine: cloth, unvarnished wood. Both take light from the
      // whole room too, wherever it comes from.
      sheen: { value: 0.012 + 0.06 * (1 - this.roughness) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_TOP}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${VERTEX_END}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_TOP}`)
      .replace("vec3 outgoingLight = reflectedLight.indirectDiffuse;", FRAGMENT_LIGHT);
  }
}
