import { InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type WebGLProgramParametersWithUniforms } from "three";
import { U } from "./shared";
import { FOG } from "./sky";
import { TEX } from "./tex";

/** Each tree in the side sheet: height and width as a share of its square, and which picture from above belongs to it. */
const KIND: [h: number, w: number, top: number][] = [
  [0.614, 0.98, 0], [0.783, 0.98, 1], [0.671, 0.98, 9], [0.855, 0.98, 2], [0.856, 0.98, 3], [0.656, 0.98, 4], [0.98, 0.36, 13], [0.873, 0.98, 5],
  [0.98, 0.711, 8], [0.98, 0.934, 8], [0.868, 0.98, 6], [0.939, 0.98, 12], [0.78, 0.98, 4], [0.911, 0.98, 12], [0.896, 0.98, 15], [0.98, 0.79, 13],
];
/** what grows along these streets, common kinds more than once */
const STREET = [0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 8, 8, 10, 11, 12, 12, 13, 13, 14, 15, 3];

const HEAD = /* glsl */ `
attribute vec4 aTree; attribute vec4 aLook; // x, y, z, height | square size, crown width, side picture, picture from above
uniform vec3 uSunDir; uniform vec2 uEdge;
varying vec3 vT; varying vec2 vUp; varying float vTone;
float th(float n) { return fract(sin(n) * 43758.5453); }`;
/** `eye` is the direction from the tree to whoever looks at it: the camera, or the sun for shadows */
const PLACE = (eye: string, top: boolean) => /* glsl */ `
vec3 foot = aTree.xyz, eye = ${eye}; float rnd = th(aTree.x * 12.9898 + aTree.z * 78.233);
vec3 rt = normalize(vec3(eye.z, 0.0, -eye.x) + vec3(1e-5, 0.0, 0.0)), upv = vec3(0.0, 1.0, 0.0);
bool above = ${top ? "eye.y > mix(0.42, 0.72, rnd)" : "false"};
float flip = rnd > 0.5 ? 1.0 : -1.0;
vec2 c = uv - vec2(0.5, 0.0);
vec3 spot;
if (above) { upv = cross(eye, rt); if (upv.y < 0.0) upv = -upv; spot = foot + vec3(0.0, aTree.w * 0.62, 0.0) + (rt * c.x + upv * (uv.y - 0.5)) * aLook.y; vT = vec3(0.5 + c.x * flip, 1.0 - uv.y, 16.0 + aLook.w); vUp = vec2(uv.y * 0.35 + 0.65, aTree.w * uv.y); }
else { spot = foot + (rt * c.x + upv * c.y) * aLook.x; vT = vec3(0.5 + c.x * flip, 1.0 - uv.y, aLook.z); vUp = vec2(clamp(c.y * aLook.x / aTree.w, 0.0, 1.0), c.y * aLook.x); }
vTone = 0.8 + 0.4 * th(aTree.z * 3.7 + aTree.x);
if (length(foot.xz) > mix(uEdge.x, uEdge.y, rnd)) spot = vec3(0.0, -400.0, 0.0);`;
const FRAG = /* glsl */ `
uniform sampler2D tSide, tTop; varying vec3 vT; varying vec2 vUp; varying float vTone;
vec4 leaf() {
  vec2 q = clamp(vT.xy, 0.004, 0.996); float k = floor(vT.z + 0.5); bool top = k > 15.5; if (top) k -= 16.0;
  vec2 at = (q + vec2(mod(k, 4.0), floor(k / 4.0))) * 0.25, dx = dFdx(vT.xy) * 0.25, dy = dFdy(vT.xy) * 0.25;
  // small copies of a leafy edge fade away; lift them so far trees keep their size
  float size = top ? 1024.0 : 2048.0, lod = clamp(0.5 * log2(max(dot(dx, dx), dot(dy, dy)) * size * size), 0.0, 5.0);
  dx *= min(1.0, exp2(4.6 - lod)); dy *= min(1.0, exp2(4.6 - lod));
  vec4 t = top ? textureGrad(tTop, at, dx, dy) : textureGrad(tSide, at, dx, dy);
  t.a *= 1.0 + lod * 0.28; return t;
}`;

/** `list` holds x, y, z, height for every tree; `kinds` picks the pictures. All of them are drawn in one go. */
export function forest(list: Float32Array, kinds: number[] = STREET) {
  const n = list.length / 4, g = new InstancedBufferGeometry(), look = new Float32Array(n * 4);
  g.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setAttribute("normal", new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) {
    const r = Math.abs(Math.sin(list[i * 4] * 91.7 + list[i * 4 + 2] * 37.3) * 43758.5) % 1, k = kinds[Math.floor(r * kinds.length)], [h, w, top] = KIND[k];
    // flat, wide trees do not grow as tall as the others
    list[i * 4 + 3] *= h < 0.7 ? 0.86 : k === 6 || k === 8 ? 1.25 : 1;
    const s = list[i * 4 + 3] / h;
    look.set([s, (s * w) / 0.96, k, top], i * 4);
  }
  g.setAttribute("aTree", new InstancedBufferAttribute(list, 4)); g.setAttribute("aLook", new InstancedBufferAttribute(look, 4)); g.instanceCount = n;
  const link = (s: WebGLProgramParametersWithUniforms, eye: string, top: boolean) => {
    Object.assign(s.uniforms, FOG, { tSide: TEX.tSide, tTop: TEX.tTop, uSunDir: U.uSunDir, uEdge: U.uEdge, uLit: U.uLit });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${HEAD}`).replace("#include <begin_vertex>", `${top ? "" : PLACE(eye, false)}\nvec3 transformed = spot;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uLit;\n${FRAG}`);
  };
  const m = new MeshStandardMaterial({ roughness: 1, side: 2 });
  m.onBeforeCompile = (s) => {
    const eye = "normalize(cameraPosition - aTree.xyz - vec3(0.0, aTree.w * 0.5, 0.0))";
    link(s, eye, true);
    s.vertexShader = s.vertexShader
      // light rolls round the crown as if it were a ball, not a flat card
      .replace("#include <beginnormal_vertex>", `${PLACE(eye, true)}\nvec3 objectNormal = normalize(rt * c.x * 1.7 + upv * ((above ? uv.y - 0.5 : vUp.x - 0.45) * 1.5) + eye * 0.5 + vec3(0.0, 0.25, 0.0));`)
      // the shade of buildings falls on a tree, its own flat shape does not
      .replace("#include <shadowmap_vertex>", "worldPosition.xyz += uSunDir * aLook.y * 0.75;\n#include <shadowmap_vertex>");
    s.fragmentShader = s.fragmentShader
      .replace("#include <color_fragment>", `vec4 lf = leaf(); if (lf.a < 0.42) discard;
        diffuseColor.rgb = lf.rgb * mix(0.5, 1.0, smoothstep(0.42, 0.95, lf.a)) * vTone * mix(0.28, 0.56, smoothstep(0.1, 0.95, vUp.x)) * vec3(1.0, 0.93, 0.92);`)
      // both faces of a card are lit from the same side
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * uLit * uLit * (0.25 + 3.2 * GLOW * exp(-max(vUp.y - 1.0, 0.0) / 3.2));`);
  };
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: 2 });
  depth.onBeforeCompile = (s) => {
    link(s, "uSunDir", false);
    s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (leaf().a < 0.42) discard;");
  };
  const mesh = new Mesh(g, m); mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
/** lamps stand under the trees of the garden, not under those in the street */
export const glowing = (mesh: Mesh, on: boolean) => { const m = mesh.material as MeshStandardMaterial; m.defines = { ...m.defines, GLOW: on ? "1.0" : "0.0" }; return mesh; };
