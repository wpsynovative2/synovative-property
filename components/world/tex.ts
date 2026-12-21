import {
  ClampToEdgeWrapping, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MirroredRepeatWrapping, NoColorSpace, RedFormat, RepeatWrapping, RGBAFormat, SRGBColorSpace,
  Texture, DataTexture, UnsignedByteType, type IUniform, type Wrapping,
} from "three";

/** Photo textures of the scene. Each starts as one plain colour, so everything can be drawn before the pictures arrive. */
const dot = (r: number, g: number, b: number, a = 255) => { const t = new DataTexture(new Uint8Array([r, g, b, a]), 1, 1, RGBAFormat); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t as Texture; };
const card = (r: number, g: number, b: number) => { const t = new DataArrayTexture(new Uint8Array([r, g, b, 0]), 1, 1, 1); t.colorSpace = SRGBColorSpace; t.needsUpdate = true; return t; };
export const TEX = {
  tNear: { value: dot(112, 104, 88) }, tFar: { value: dot(112, 104, 88) }, tPlot: { value: dot(150, 140, 118) },
  tSide: { value: dot(70, 90, 45, 0) }, tTop: { value: dot(70, 90, 45, 0) },
  tFronts: { value: card(190, 180, 160) }, tRooms: { value: card(170, 150, 125) },
} satisfies Record<string, IUniform>;

const bitmap = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
};
export async function picture(url: string, o: { wrap?: Wrapping; aniso?: number; grey?: boolean } = {}) {
  const t = new Texture((await bitmap(url)) as unknown as HTMLImageElement);
  t.flipY = false; t.wrapS = t.wrapT = o.wrap ?? ClampToEdgeWrapping; t.anisotropy = o.aniso ?? 1;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true;
  if (o.grey) { t.format = RedFormat; t.type = UnsignedByteType; t.colorSpace = NoColorSpace; } else t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Cuts a 4 by 4 sheet into sixteen layers, so each can repeat and shrink without bleeding into its neighbours. `glow` goes into the alpha channel. */
async function layers(url: string, glow?: string) {
  const [im, lit] = await Promise.all([bitmap(url), glow ? bitmap(glow) : null]);
  const n = im.width / 4, cv = document.createElement("canvas"); cv.width = cv.height = n;
  const cx = cv.getContext("2d", { willReadFrequently: true })!, out = new Uint8Array(n * n * 4 * 16);
  for (let i = 0; i < 16; i++) {
    const x = i % 4, y = i >> 2;
    cx.drawImage(im, x * n, y * n, n, n, 0, 0, n, n);
    const at = i * n * n * 4; out.set(cx.getImageData(0, 0, n, n).data, at);
    if (!lit) continue;
    const m = lit.width / 4; cx.drawImage(lit, x * m, y * m, m, m, 0, 0, n, n);
    const g = cx.getImageData(0, 0, n, n).data;
    for (let k = 0; k < g.length; k += 4) out[at + k + 3] = g[k];
  }
  im.close(); lit?.close();
  const t = new DataArrayTexture(out, n, n, 16);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  // the copy in memory is not needed once the graphics card has it
  t.onUpdate = () => { t.onUpdate = null; (t.image as { data: Uint8Array | null }).data = null; };
  return t;
}

const D = "/assets/city/";
const put = async <K extends keyof typeof TEX>(k: K, p: Promise<Texture>) => {
  try { const t = await p, old = TEX[k].value; (TEX[k] as IUniform).value = t; old.dispose(); } catch { /* the plain colour stays */ }
};
let first: Promise<unknown> | null = null, second: Promise<unknown> | null = null;
/** everything needed for the opening view */
export const loadPhotos = () => (first ??= Promise.all([
  put("tNear", picture(`${D}near-s.webp`, { aniso: 8 })), put("tFar", picture(`${D}far-s.webp`, { aniso: 8, wrap: MirroredRepeatWrapping })), put("tPlot", picture(`${D}plot.webp`, { aniso: 8 })),
  put("tSide", picture(`${D}tree-side.webp`)), put("tTop", picture(`${D}tree-top.webp`)),
  put("tFronts", layers(`${D}fronts.webp`, `${D}fronts-lit.webp`)), put("tRooms", layers(`${D}rooms.webp`)),
]));
/** the ground at full sharpness, for devices that can hold it */
export const sharpen = () => (second ??= loadPhotos().then(() => Promise.all([
  put("tNear", picture(`${D}near.webp`, { aniso: 8 })), put("tFar", picture(`${D}far.webp`, { aniso: 8, wrap: MirroredRepeatWrapping })),
])));

/** ground and roofs, seen from straight above: 1.2 km around the tower in detail, 3.6 km in all */
export const LAND = /* glsl */ `
uniform sampler2D tNear, tFar;
vec3 land(vec2 p) {
  float k = max(abs(p.x), abs(p.y));
  vec3 f = texture2D(tFar, (p + 1800.0) / 3600.0).rgb * vec3(0.98, 1.04, 1.01), n = texture2D(tNear, (p + 600.0) / 1200.0).rgb;
  return mix(n, f, smoothstep(540.0, 596.0, k));
}`;
