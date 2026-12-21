import {
  BackSide, ClampToEdgeWrapping, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, Material, Matrix3, NoColorSpace, RepeatWrapping, RGBAFormat,
  ShaderChunk, ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector3, type IUniform,
} from "three";
import { cityPano } from "@/data/media";
import { picture } from "./tex";

/**
 * The 360 degree photo of the neighbourhood is the sky, the skyline, the reflections and the haze.
 * It is already a finished picture, so its colours are taken back through the film curve first
 * and come out of the renderer looking exactly like the photo.
 */
const inMat = new Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert();
const outMat = new Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
const TOP = 0.9;
const curve = (y: number) => {
  const v = Math.min(Math.max(y, 0), TOP), A = 1 - v * 0.983729, b = 0.0245786 - v * 0.432951, c = 0.000090537 + v * 0.238081;
  return (-b + Math.sqrt(b * b + 4 * A * c)) / (2 * A);
};
const linear = (s: number) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);

/** the day photo is hazy and flat, the night one a little grey: a light grade, the same for the sky and the haze */
const DAY = 1.0, SAT = 1.28, BRIGHT = 1.1, NIGHT = [0.68, 0.8, 1.06];

/** the sunset photo is brown all the way round; real evenings turn blue on the side away from the sun, which sets in the west */
const DUSK = /* glsl */ `
vec3 dusk(vec3 q, vec3 v) { return mix(q, dot(q, vec3(0.3, 0.6, 0.1)) * vec3(0.84, 0.95, 1.16), smoothstep(-0.6, 0.6, v.x) * (0.3 + 0.52 * smoothstep(-0.04, 0.4, v.y))); }`;
const duskAt = (i: number, rgb: number[]) => { const x = Math.sin(((i + 0.5) / N - cityPano.north) * Math.PI * 2), t = Math.min(Math.max((x + 0.6) / 1.2, 0), 1), k = t * t * (3 - 2 * t) * 0.33, l = rgb[0] * 0.3 + rgb[1] * 0.6 + rgb[2] * 0.1; return rgb.map((c, j) => c + (l * [0.92, 0.98, 1.07][j] - c) * k); };

const N = 64;
/** haze colour for every compass direction, blended for the hour: first row the horizon, second row the city just below it */
export const haze = new DataTexture(new Float32Array(N * 8).fill(0.6), N, 2, RGBAFormat, FloatType);
haze.wrapS = RepeatWrapping; haze.magFilter = LinearFilter; haze.minFilter = LinearFilter; haze.colorSpace = NoColorSpace; haze.needsUpdate = true;
/** how much soft light the sky throws on matte surfaces; lower it for a harder sun */
export const ambient = { value: 1 };
/** how far the modelled city runs before the photo takes over, where that change happens, and 1 when the camera is high above it all */
export const REACH = { uReach: { value: 620 }, uEdge: { value: new Vector2(540, 620) }, uHigh: { value: 0 } };
export const FOG: Record<string, IUniform> = { uHaze: { value: haze }, uAmb: ambient, uHigh: REACH.uHigh };

// Every material fades into the haze of the direction you look in, instead of one flat colour.
const TURN = `(0.15915494 * atan(vFogDir.x, -vFogDir.z) + ${cityPano.north.toFixed(4)})`;
ShaderChunk.fog_pars_vertex = "#ifdef USE_FOG\n varying vec3 vFogDir;\n#endif";
ShaderChunk.fog_vertex = "#ifdef USE_FOG\n vFogDir = mvPosition.xyz * mat3(viewMatrix);\n#endif";
ShaderChunk.fog_pars_fragment = "#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogDir; uniform sampler2D uHaze; uniform float uHigh;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif";
ShaderChunk.fog_fragment = `#ifdef USE_FOG
 float vFogDepth = length(vFogDir);
 #ifdef FOG_EXP2
 float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
 #else
 float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
 #endif
 gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(uHaze, vec2(${TURN}, 0.75 - 0.5 * uHigh)).rgb, fogFactor);
#endif`;
// (once only: a code reload while developing runs this file again)
if (!ShaderChunk.envmap_physical_pars_fragment.includes("uAmb")) ShaderChunk.envmap_physical_pars_fragment = ShaderChunk.envmap_physical_pars_fragment
  .replace("vec3 getIBLIrradiance", "uniform float uAmb;\n\tvec3 getIBLIrradiance").replace("PI * envMapColor.rgb * envMapIntensity", "PI * mix(vec3(dot(envMapColor.rgb, vec3(0.3, 0.6, 0.1))), envMapColor.rgb, 0.62) * envMapIntensity * uAmb");
Material.prototype.onBeforeCompile = (s) => { Object.assign(s.uniforms, FOG); };

const blank = () => { const t = new DataTexture(new Uint8Array([176, 170, 165, 255]), 1, 1, RGBAFormat); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t as Texture; };
const strips = [0, 1, 2].map(() => new Float32Array(N * 6).fill(0.66));
const plain = () => { const t = new DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, RGBAFormat); t.needsUpdate = true; return t as Texture; };
/** the photo for any material that wants to mirror it */
export const PANO = { pA: { value: blank() }, pB: { value: blank() }, pC: { value: blank() }, pW: { value: new Vector3(1, 0, 0) }, pIm: { value: inMat }, pOm: { value: outMat } };
export const skyU = { ...PANO, ...REACH, dA: { value: plain() }, dB: { value: plain() }, sun: { value: new Vector3() }, dir: { value: new Vector3(0, 1, 0) }, uHaze: { value: haze } };

/** which of day, sunset and night to show */
export function mixHaze(w: [number, number, number], direct: boolean) {
  const d = haze.image.data as unknown as Float32Array, v = new Vector3();
  for (let i = 0; i < N * 2; i++) {
    const p = [0, 1, 2].map((k) => strips[0][i * 3 + k] * w[0] + strips[1][i * 3 + k] * w[1] + strips[2][i * 3 + k] * w[2]);
    if (!direct) { v.set(linear(p[0]), linear(p[1]), linear(p[2])).applyMatrix3(outMat); v.set(curve(v.x), curve(v.y), curve(v.z)).applyMatrix3(inMat).multiplyScalar(0.6); p[0] = v.x; p[1] = v.y; p[2] = v.z; }
    d.set([p[0], p[1], p[2], 1], i * 4);
  }
  haze.needsUpdate = true;
}

/** Loads the picture needed now first, then the other two. */
export function loadSky(order: number[], done: (i: number) => void) {
  const urls = [cityPano.daySmall, cityPano.sunset, cityPano.night], names = ["pA", "pB", "pC"] as const;
  let live = true;
  const made: Texture[] = [];
  void (async () => {
    for (const i of order) {
      try {
        const im = await createImageBitmap(await (await fetch(urls[i])).blob(), { colorSpaceConversion: "none" });
        if (!live) return im.close();
        const cv = document.createElement("canvas"); cv.width = N; cv.height = 1;
        const cx = cv.getContext("2d", { willReadFrequently: true })!; cx.imageSmoothingQuality = "high";
        for (let row = 0; row < 2; row++) {
          cx.drawImage(im, 0, im.height * (row ? 0.524 : 0.478), im.width, im.height * 0.02, 0, 0, N, 1);
          const px = cx.getImageData(0, 0, N, 1).data, at = row * N * 3;
          for (let k = 0; k < N; k++) for (let ch = 0; ch < 3; ch++) { let s = 0; for (let q = -2; q <= 2; q++) s += px[((k + q + N) % N) * 4 + ch]; const v = s / 5 / 255; strips[i][at + k * 3 + ch] = i === 0 ? v ** DAY * BRIGHT : i === 2 ? v * NIGHT[ch] : v; }
          if (i === 1) for (let k = 0; k < N; k++) strips[1].set(duskAt(k, Array.from(strips[1].subarray(at + k * 3, at + k * 3 + 3))), at + k * 3);
        }
        const t = new Texture(im as unknown as HTMLImageElement);
        t.flipY = false; t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.wrapT = ClampToEdgeWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
        made.push(t); skyU[names[i]].value = t; done(i);
      } catch { /* the haze colours stand in for a picture that did not load */ done(i); }
    }
    // the skyline at the full sharpness of the original photo, as light and dark on top of the three pictures
    try {
      const [l, r] = await Promise.all(cityPano.detail.map((u) => picture(u, { grey: true, aniso: 2 })));
      made.push(l, r); if (live) { skyU.dA.value = l; skyU.dB.value = r; } 
    } catch { /* softer, but complete */ }
  })();
  return () => { live = false; made.forEach((t) => t.dispose()); };
}

const DOWN = 14 / 180, UP = 16 / 180, HORIZON = 0.507;
/** photo colours in the light the renderer works in; `soft` blurs, in halvings of the picture */
export const PANO_GLSL = /* glsl */ `
uniform sampler2D pA, pB, pC; uniform vec3 pW; uniform mat3 pIm, pOm;
${DUSK}
vec3 panoDay(vec3 q) { q = pow(q, vec3(${DAY.toFixed(2)})) * ${(BRIGHT ** 2.2).toFixed(3)}; return max(mix(vec3(dot(q, vec3(0.3, 0.6, 0.1))), q, ${SAT.toFixed(2)}), 0.0); }
vec3 panoUn(vec3 y) {
  y = clamp(pOm * y, 0.0, ${TOP.toFixed(2)}); vec3 A = 1.0 - y * 0.983729, B = 0.0245786 - y * 0.432951, C = 0.000090537 + y * 0.238081;
  return max(pIm * ((-B + sqrt(B * B + 4.0 * A * C)) / (2.0 * A)) * 0.6, 0.0);
}
vec2 panoUv(vec3 v) { return vec2(0.15915494 * atan(v.x, -v.z) + ${cityPano.north.toFixed(4)}, ${HORIZON} - asin(clamp(v.y, -1.0, 1.0)) * 0.31830989); }
const vec3 PNIGHT = vec3(${NIGHT.map((v) => (v ** 2.2).toFixed(3)).join(", ")});
vec3 pano(vec3 v, float soft) {
  vec2 uv = panoUv(v); vec3 p = vec3(0.0);
  if (pW.x > 0.002) p += panoDay(textureLod(pA, uv, soft).rgb) * pW.x;
  if (pW.y > 0.002) p += dusk(textureLod(pB, uv, soft).rgb, v) * pW.y;
  if (pW.z > 0.002) p += textureLod(pC, uv, soft).rgb * PNIGHT * pW.z;
  return panoUn(p);
}`;

/** `whole` is the plain photo all the way round, for reflections. Otherwise the photo stands around the modelled city like a wall at the right distance. */
export const skyMaterial = (whole: boolean) =>
  new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, toneMapped: true, uniforms: skyU,
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 d; uniform sampler2D uHaze, dA, dB; uniform vec3 sun, dir; uniform float uReach, uHigh;
      ${PANO_GLSL}
      // open sky is almost flat, so photo compression shows up there as squares: use the soft copy unless there is real detail
      vec3 even(sampler2D t, vec2 uv, vec2 dx, vec2 dy, float y) {
        vec3 q = textureGrad(t, uv, dx, dy).rgb; if (y < 0.03) return q;
        vec3 s = textureLod(t, uv, 4.2).rgb, d = abs(q - s);
        return mix(q, mix(s, q, smoothstep(0.02, 0.07, max(d.r, max(d.g, d.b)))), smoothstep(0.03, 0.09, y));
      }
      float fine(vec2 uv, vec2 dx, vec2 dy) {
        float t = (uv.y - ${(HORIZON - UP).toFixed(6)}) / ${(UP + DOWN).toFixed(6)}; if (t < 0.0 || t > 1.0) return 1.0;
        float u = fract(uv.x) * 2.0; vec2 s = vec2(2.0, ${(1 / (UP + DOWN)).toFixed(4)}), gx = dx * s, gy = dy * s;
        float k = u < 1.0 ? textureGrad(dA, vec2(clamp(u, 0.0004, 0.9996), t), gx, gy).r : textureGrad(dB, vec2(clamp(u - 1.0, 0.0004, 0.9996), t), gx, gy).r;
        return mix(1.0, k * 1.992, smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.94, 1.0, t)));
      }
      void main() {
        vec3 v = normalize(d), look = v;
        ${whole ? "" : `
        vec2 o = cameraPosition.xz, q = v.xz; float a = max(dot(q, q), 1e-6), b = dot(o, q), c = dot(o, o) - uReach * uReach;
        if (c < 0.0) {
          vec3 P = cameraPosition + v * ((-b + sqrt(max(b * b - a * c, 0.0))) / a);
          if (P.y < 0.0) P = cameraPosition - v * (cameraPosition.y / v.y);
          look = normalize(mix(normalize(P - vec3(0.0, ${cityPano.height.toFixed(1)}, 0.0)), v, max(uHigh, smoothstep(0.03, 0.4, v.y))));
        }`}
        vec2 uv = panoUv(look), dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
        vec3 p = vec3(0.0);
        if (pW.x > 0.002) p += panoDay(even(pA, uv, dx, dy, look.y)) * pW.x;
        if (pW.y > 0.002) p += dusk(even(pB, uv, dx, dy, look.y), look) * pW.y;
        if (pW.z > 0.002) p += even(pC, uv, dx, dy, look.y) * PNIGHT * pW.z;
        ${whole ? "" : "p *= pow(max(fine(uv, dx, dy), 0.02), 2.2 * dot(pW, vec3(1.0, 0.9, 0.45)));"}
        vec3 col = panoUn(p);
        ${whole ? "col += sun * pow(max(dot(v, dir), 0.0), 90.0) * 5.0;" : ""}
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${whole ? "" : "gl_FragColor.rgb = mix(gl_FragColor.rgb, texture2D(uHaze, vec2(uv.x, 0.25)).rgb, uHigh * (1.0 - smoothstep(-0.11, -0.03, v.y)));"}
      }`,
  });
