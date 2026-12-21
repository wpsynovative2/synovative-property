import {
  Color, DepthTexture, DoubleSide, Matrix4, Mesh, NearestFilter, Scene, ShaderMaterial, SRGBColorSpace, DataTexture, RGBAFormat, UnsignedIntType, Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from "three";
import { homePhoto, type HomeHour, type HomeSide } from "@/data/media";
import { projector, type Subject } from "@/lib/stage";
import { shapeOf } from "./homeShape";
import { FOG, PANO, PANO_GLSL } from "./sky";
import { picture } from "./tex";

/**
 * The finished look of a home. Each layout was photographed once from its resting view and once from behind; those photos are thrown
 * back onto the 3D model like a slide projector would, so floors, lamps, shadows and reflections stay in place when the home turns.
 * A depth picture from the same spot tells which surfaces that camera could really see.
 */
const SIDES: HomeSide[] = ["front", "back"], HOURS: HomeHour[] = ["day", "sunset", "night"];
const TALL = 1.72;
/** half a turn about the upright axis */
const HALF = new Matrix4().makeRotationY(Math.PI);
type Kit = { depth: Record<HomeSide, WebGLRenderTarget>; matrix: Record<HomeSide, Matrix4>; eye: Record<HomeSide, Vector3>; photo: Record<string, { value: Texture }>; has: Record<string, { value: number }>; asked: Set<string>; baked: WeakSet<WebGLRenderer> };
const kits = new Map<Subject, Kit>();
const empty = () => { const t = new DataTexture(new Uint8Array([150, 135, 118, 255]), 1, 1, RGBAFormat); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t as Texture; };

function kitOf(id: Subject): Kit {
  const hit = kits.get(id); if (hit) return hit;
  const k = { depth: {}, matrix: {}, eye: {}, photo: {}, has: {}, asked: new Set<string>(), baked: new WeakSet() } as unknown as Kit;
  for (const s of SIDES) {
    const p = projector(id, TALL, s === "back"), n = 1536, d = new DepthTexture(n, n, UnsignedIntType);
    d.minFilter = d.magFilter = NearestFilter;
    k.matrix[s] = p.matrix; k.eye[s] = p.cam.position.clone(); k.depth[s] = new WebGLRenderTarget(n, n, { depthTexture: d });
    for (const h of HOURS) { k.photo[s + h] = { value: empty() }; k.has[s + h] = { value: 0 }; }
  }
  kits.set(id, k); return k;
}
/** draws what each photo camera could see; needed once per layout */
export function bakeDepth(gl: WebGLRenderer, id: Subject) {
  const k = kitOf(id); if (k.baked.has(gl)) return;
  k.baked.add(gl);
  // depth of everything but the leaves, then the leaves as a white mask on top
  const part = (leaf: number) => new ShaderMaterial({ side: DoubleSide, depthWrite: !leaf, vertexShader: "attribute float aLeaf; varying float l; void main() { l = aLeaf; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", fragmentShader: `varying float l; void main() { if (${leaf ? "l < 0.5" : "l > 0.5"}) discard; gl_FragColor = vec4(${leaf.toFixed(1)}); }` });
  const s = new Scene(), solid = new Mesh(shapeOf(id), part(0)), leaves = new Mesh(shapeOf(id), part(1)); leaves.renderOrder = 1; s.add(solid, leaves);
  const old = gl.getRenderTarget(), auto = gl.autoClear, tint = gl.getClearColor(new Color()), alpha = gl.getClearAlpha(); gl.autoClear = false; gl.setClearColor(0, 0);
  for (const side of SIDES) { gl.setRenderTarget(k.depth[side]); gl.clear(); gl.render(s, projector(id, TALL, side === "back").cam); }
  gl.setRenderTarget(old); gl.autoClear = auto; gl.setClearColor(tint, alpha); solid.material.dispose(); leaves.material.dispose();
}
/** Fetches the photos for the hours that show now: a small copy for every home, and the sharp one for the home that is open. */
export function dress(id: Subject, weights: [number, number, number], sharp: boolean) {
  const k = kitOf(id);
  HOURS.forEach((h, i) => {
    if (weights[i] < 0.01) return;
    for (const s of id === "core" ? SIDES.slice(0, 1) : SIDES) {
      const key = s + h, load = (small: boolean) => {
        const name = key + small; if (k.asked.has(name)) return;
        k.asked.add(name);
        picture(homePhoto(id, s, h, small), { aniso: 8 }).then((t) => {
          const slot = k.photo[key], old = slot.value;
          if (small && k.asked.has(key + "done")) return t.dispose(); // the sharp one was faster
          if (!small) k.asked.add(key + "done");
          slot.value = t; k.has[key].value = 1; old.dispose();
        }).catch(() => { k.asked.delete(name); });
      };
      if (!k.asked.has(`${key}false`)) load(true);
      if (sharp && k.has[key].value) load(false);
    }
  });
}

/** called as soon as someone starts choosing a floor, so the pictures are there when it opens */
export const preload = () => { const w = PANO.pW.value; (["grand", "corner", "classic", "core"] as const).forEach((id) => dress(id, [w.x, w.y, w.z], false)); };

const LOOK = /* glsl */ `
uniform sampler2D fA, fB, fC, bA, bB, bC; uniform sampler2D fL, bL; uniform highp sampler2D fD, bD; uniform mat4 fM, bM; uniform vec3 fE, bE, fH, bH;
uniform float uDim, uSold, uHot; varying vec3 vP, vN, vW, vCol; varying float vLeaf;
/** 1 where the photo camera saw this point, softened over a few dots at the edges */
float seen(highp sampler2D d, vec3 q) {
  if (any(lessThan(q.xy, vec2(0.002))) || any(greaterThan(q.xy, vec2(0.998)))) return 0.0;
  float s = 0.0; vec2 px = 1.0 / vec2(textureSize(d, 0));
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -0.7 : 0.7, (i == 0 || i == 2) ? -0.7 : 0.7) * px; s += step(q.z - 0.0011, texture2D(d, q.xy + o).r); }
  return s * 0.25;
}
vec3 shot(sampler2D a, sampler2D b, sampler2D c, vec2 uv, vec2 dx, vec2 dy, vec3 w) {
  vec3 p = vec3(0.0); uv.y = 1.0 - uv.y; dx.y = -dx.y; dy.y = -dy.y;
  if (w.x > 0.004) p += textureGrad(a, uv, dx, dy).rgb * w.x;
  if (w.y > 0.004) p += textureGrad(b, uv, dx, dy).rgb * w.y;
  if (w.z > 0.004) p += textureGrad(c, uv, dx, dy).rgb * w.z;
  return p;
}
/** is this dot of the photo a leaf? */
float green(vec3 c) { return max(smoothstep(0.02, 0.2, (c.g - max(c.r, c.b * 1.1)) / max(c.g, 0.004)), 1.0 - smoothstep(0.004, 0.012, c.g)); }
vec3 homeLook() {
  // look up a touch in front of the surface, so walls seen from the side do not shade themselves
  vec3 n = normalize(vN), at = vP + n * 0.035;
  vec4 f = fM * vec4(at, 1.0), b = bM * vec4(at, 1.0); vec3 qf = f.xyz / f.w * 0.5 + 0.5, qb = b.xyz / b.w * 0.5 + 0.5;
  f = fM * vec4(vP, 1.0); b = bM * vec4(vP, 1.0); vec2 uf = f.xy / f.w * 0.5 + 0.5, ub = b.xy / b.w * 0.5 + 0.5;
  vec3 hours = pW / max(pW.x + pW.y + pW.z, 0.001), hf = hours * fH, hb = hours * bH;
  float okF = dot(hf, vec3(1.0)), okB = dot(hb, vec3(1.0));
  vec3 df = normalize(fE - vP), db = normalize(bE - vP), v = normalize(vW);
  // most points face only one of the two cameras: leave out the work for the other
  float a = smoothstep(0.0, 0.14, dot(n, df)) * step(0.001, okF), c = smoothstep(0.0, 0.14, dot(n, db)) * step(0.001, okB); vec3 pf = vec3(0.0), pb = vec3(0.0);
  vec2 fx = dFdx(uf), fy = dFdy(uf), bx = dFdx(ub), by = dFdy(ub);
  if (a > 0.0) a *= seen(fD, qf);
  if (a > 0.0) pf = shot(fA, fB, fC, uf, fx, fy, hf) / max(okF, 0.001);
  if (c > 0.0 && (a < 0.99 || dot(v, db) > dot(v, df) - 0.45)) c *= seen(bD, qb); else c = 0.0;
  if (c > 0.0) pb = shot(bA, bB, bC, ub, bx, by, hb) / max(okB, 0.001);
  // leaves are only where the photo shows green; everything else inside their rough outline belongs to what stands behind
  float lf = green(pf), lb = green(pb);
  if (vLeaf > 0.5) { if (a + c > 0.1 && a * lf + c * lb < 0.3 * (a + c)) discard; a *= lf; c *= lb; }
  else { a *= 1.0 - lf * step(0.5, texture2D(fL, uf).r); c *= 1.0 - lb * step(0.5, texture2D(bL, ub).r); }
  // of two photos that both saw it, take the one shot from closer to where you stand
  float kf = a * pow(max(dot(v, df), 0.0) + 0.1, 7.0), kb = c * pow(max(dot(v, db), 0.0) + 0.1, 7.0), sum = kf + kb;
  vec3 plain = vCol * (vec3(0.62) * hours.x + vec3(0.42, 0.33, 0.25) * hours.y + vec3(0.13, 0.12, 0.13) * hours.z) * (0.55 + 0.45 * max(n.y, 0.0));
  return mix(plain, (pf * kf + pb * kb) / max(sum, 1e-9), smoothstep(0.0, 0.4, max(a, c)) * min(max(okF, okB), 1.0));
}`;

/** One material per home on the floor: the photos are shared, only the dimming is its own. */
export function homeMaterial(id: Subject) {
  const k = kitOf(id);
  const own = { uDim: { value: 0 }, uSold: { value: 0 }, uHot: { value: 0 } }, fH = { value: new Vector3() }, bH = { value: new Vector3() };
  const other: HomeSide = id === "core" ? "front" : "back", bM = id === "core" ? k.matrix.front.clone().multiply(HALF) : k.matrix.back, bE = id === "core" ? k.eye.front.clone().applyMatrix4(HALF) : k.eye.back;
  const m = new ShaderMaterial({
    side: DoubleSide, toneMapped: true, vertexColors: true,
    uniforms: {
      ...PANO, ...FOG, ...own, fA: k.photo.frontday, fB: k.photo.frontsunset, fC: k.photo.frontnight, bA: k.photo[other + "day"], bB: k.photo[other + "sunset"], bC: k.photo[other + "night"],
      fL: { value: k.depth.front.texture }, bL: { value: k.depth[other].texture }, fD: { value: k.depth.front.depthTexture }, bD: { value: k.depth[other].depthTexture }, fM: { value: k.matrix.front }, bM: { value: bM }, fE: { value: k.eye.front }, bE: { value: bE }, fH, bH,
    },
    vertexShader: "attribute float aLeaf; varying vec3 vP, vN, vW, vCol; varying float vLeaf; void main() { vLeaf = aLeaf; vP = position; vN = normal; vCol = color; vec4 w = modelMatrix * vec4(position, 1.0); vec3 e = cameraPosition - w.xyz; vW = vec3(e.x * sign(modelMatrix[0][0]), e.y, e.z * sign(modelMatrix[2][2])); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */ `
      ${PANO_GLSL}
      ${LOOK}
      void main() {
        vec3 c = homeLook();
        // polished floors catch the sky at a low angle
        vec3 e = normalize(vW); float g = pow(1.0 - clamp(e.y, 0.0, 1.0), 4.0) * step(0.9, normalize(vN).y) * step(vP.y, 0.06);
        c += c * g * 0.8;
        float l = dot(c, vec3(0.3, 0.6, 0.1));
        c = mix(c, vec3(l) * vec3(0.93, 1.0, 1.05), 0.42 * uSold);
        c *= 1.0 - 0.3 * uSold;
        c = mix(c, vec3(l) * vec3(0.80, 0.95, 1.08) * 0.2 + c * 0.1, uDim);
        c = mix(c, c * 1.25 + vec3(0.09, 0.055, 0.012), uHot);
        gl_FragColor = vec4(panoUn(c), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const soft = (u: { value: number }, to: number, dt: number) => { u.value += (to - u.value) * (1 - Math.exp(-dt * 8)); };
  return {
    m,
    /** once per frame: fetch what the hour needs, fade in what has arrived, and ease towards how this home should stand out */
    tick(dt: number, sharp: boolean, look: { dim: number; sold: number; hot: number; /** neighbours share their party walls: the one with the lowest number is drawn in front */ rank?: number }) {
      m.polygonOffset = true; m.polygonOffsetFactor = look.rank ?? 0; m.polygonOffsetUnits = (look.rank ?? 0) * 12;
      const w = PANO.pW.value; dress(id, [w.x, w.y, w.z], sharp);
      soft(own.uDim, look.dim, dt); soft(own.uSold, look.sold, dt); soft(own.uHot, look.hot, dt);
      const f = (s: HomeSide, h: HomeHour) => k.has[s + h].value;
      fH.value.set(f("front", "day"), f("front", "sunset"), f("front", "night")); bH.value.set(f(other, "day"), f(other, "sunset"), f(other, "night"));
    },
  };
}
export type HomeMaterial = ReturnType<typeof homeMaterial>;

