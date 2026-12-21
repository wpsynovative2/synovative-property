import { Vector4, Vector3, Color, type IUniform, type WebGLProgramParametersWithUniforms } from "three";
import { makeLight } from "@/lib/light";
import { FOG, REACH } from "./sky";

export const PITCH = 4.5;
export const BASE = 9.2;
/** height of a storey's floor above the street */
export const yOf = (level: number) => BASE + PITCH * (level - 1);
/** cut line of the opened floor, metres above its slab */
export const CUT = 1.7;

/** live light state, written once per frame by <Lighting> */
export const light = makeLight();

/** uniforms shared by every tower and city material */
export const U = {
  uCut: { value: 0 }, uOpen: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uTintOn: { value: 0 }, /** 1 while someone is choosing a floor: the other floors turn their lights down */ uPick: { value: 0 },
  uTint: { value: Array.from({ length: 37 }, () => new Vector4(0, 0, 0, 0)) },
  uSky: { value: new Color() }, uSunDir: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color() }, uDay: { value: 1 }, uPx: { value: 0.0006 }, ...REACH,
} satisfies Record<string, IUniform>;

type Shader = WebGLProgramParametersWithUniforms;
const VERT = /* glsl */ `
attribute float aFloor; uniform float uCut, uOpen, uPx;
varying float vFloor; varying vec3 vLocal; varying float vGone; varying vec3 vWorldP; varying vec3 vWorldN;`;
const VERT_MAIN = /* glsl */ `
vFloor = aFloor; vLocal = position;
float above = step(uCut + 0.5, aFloor) * step(0.5, uCut);
vGone = above * smoothstep(0.08, 0.85, uOpen);
transformed.y += above * uOpen * (16.0 + (aFloor - uCut) * 1.5);`;
const FRAG = /* glsl */ `
uniform float uCut, uOpen, uLit, uTime, uDay; uniform vec4 uTint[37]; uniform vec3 uSky, uSunCol, uSunDir;
varying float vFloor; varying vec3 vLocal; varying float vGone; varying vec3 vWorldP; varying vec3 vWorldN;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }`;
const FRAG_CUT = /* glsl */ `
if (vGone > 0.0 && ign(gl_FragCoord.xy) < vGone) discard;
if (uOpen > 0.01 && abs(vFloor - uCut) < 0.5 && vLocal.y > mix(4.7, CUTLINE, uOpen)) discard;`;

/** Adds floor lifting, the cut line and per-floor tint to a standard material. */
export function towerShader(s: Shader, opts: { cut?: boolean; body?: string; pars?: string; /** half the width in metres of a bar that must never get thinner than about half a pixel */ bar?: number } = {}) {
  Object.assign(s.uniforms, U, FOG);
  s.vertexShader = s.vertexShader
    .replace("#include <common>", `#include <common>\n${VERT}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERT_MAIN}${opts.bar ? `
      #ifdef USE_INSTANCING
        vec3 far3 = (instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
        vec3 far3 = transformed;
      #endif
      float grow = clamp(distance(far3, cameraPosition) * uPx * 0.34 - ${opts.bar.toFixed(3)}, 0.0, 0.16);
      transformed += normal * grow;
      // that far away its rounded edges would only flicker: light the bar like the wall it stands on
      vec2 wall = abs(position.xz) - vec2(31.25, 18.75); wall = wall.x > 0.0 && wall.y > 0.0 ? normalize(wall) : wall.x > wall.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vNormal = normalize(mix(vNormal, normalMatrix * vec3(wall.x * sign(position.x), 0.12, wall.y * sign(position.z)), smoothstep(0.0, 0.03, grow)));` : ""}`)
    .replace("#include <project_vertex>", `#include <project_vertex>
      vec4 wp4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
      #endif
      wp4 = modelMatrix * wp4; vWorldP = wp4.xyz; vWorldN = normalize(mat3(modelMatrix) * normal);`);
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>\n#define CUTLINE ${CUT.toFixed(2)}\n${FRAG}\n${opts.pars ?? ""}`)
    .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${opts.cut === false ? FRAG_CUT.split("\n")[1] : FRAG_CUT}`)
    .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${opts.body ?? ""}`);
}
/** same cut in the shadow pass */
export function towerDepth(s: Shader) {
  Object.assign(s.uniforms, { uCut: U.uCut, uOpen: U.uOpen });
  s.vertexShader = s.vertexShader
    .replace("#include <common>", `#include <common>\nattribute float aFloor; uniform float uCut, uOpen; varying float vGone; varying float vFloor; varying float vY;`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      vFloor = aFloor; vY = position.y; vGone = step(uCut + 0.5, aFloor) * step(0.5, uCut) * uOpen;`);
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>\nuniform float uCut, uOpen; varying float vGone; varying float vFloor; varying float vY;`)
    .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      if (vGone > 0.35) discard;
      if (uOpen > 0.4 && abs(vFloor - uCut) < 0.5 && vY > ${CUT.toFixed(2)}) discard;`);
}
