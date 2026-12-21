"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Float32BufferAttribute, Material, Matrix4, Mesh, MeshDepthMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, RGBADepthPacking, Vector4,
} from "three";
import { floors, homes, matches } from "@/data/inventory";
import { go, useRoute } from "@/lib/route";
import { useApp } from "@/lib/store";
import { BASE, PITCH, U, towerDepth, towerShader, yOf } from "./shared";
import { PANO, PANO_GLSL } from "./sky";
import { TEX } from "./tex";

const URL_ = "/assets/models/tower.glb";
useGLTF.preload(URL_, false, true);

/**
 * What you see in a pane of glass, worked out for every pixel: a photographed room with real depth behind it,
 * and the neighbourhood mirrored on top. Each pane sits a hair out of line with the next, as real ones do.
 */
const GLASS = /* glsl */ `
uniform mediump sampler2DArray tRooms; uniform float uPick;
vec3 roomLook(vec3 n, vec3 t, vec3 V, float u, float y, float fl, float glow) {
  const float W = 5.625, H = 3.7, D = 6.4;
  float cell = floor(u / W), face = floor(atan(n.z, n.x) * 3.0 + 9.5);
  vec3 d = vec3(dot(V, t) + 1e-5, V.y + 1e-5, max(-dot(V, n), 0.04)), ro = vec3(u - cell * W, clamp(y, 0.01, H - 0.01), 0.0), iv = 1.0 / d;
  float tx = (d.x > 0.0 ? W - ro.x : -ro.x) * iv.x, ty = (d.y > 0.0 ? H - ro.y : -ro.y) * iv.y, tz = D * iv.z;
  vec3 h = ro + d * min(tx, min(ty, tz));
  fl = floor(fl + 0.5);
  float s = h1(vec3(cell, fl, face)), s2 = h1(vec3(cell + 9.0, fl * 1.7, face + 3.0)), s3 = h1(vec3(fl, face + 2.0, cell * 1.3));
  // the photo was taken looking straight in, with the back wall at half size: put each point of the room back where the lens saw it
  vec2 q = (h.xy / vec2(W, H) - 0.5) / (1.0 + h.z / D); if (s3 > 0.5) q.x = -q.x;
  float lod = log2(max(max(fwidth(u) / W, fwidth(V.y) * 0.5) * 512.0, 1.0));
  vec3 photo = textureLod(tRooms, vec3(0.5 + q.x, 0.5 - q.y, floor(s2 * 15.99)), min(lod, 6.0)).rgb;
  float on = mix(step(s, uLit * 0.6) * (1.0 - 0.85 * uPick), 1.0, glow);
  vec3 lamp = mix(vec3(1.0, 0.72, 0.44), vec3(1.0, 0.9, 0.76), s2) * mix(0.22 + 1.25 * s3 * s3, 0.7 + 0.7 * s3, glow);
  vec3 dayIn = uSky * uDay;
  vec3 c = photo * (lamp * on * mix(0.55 + 1.15 * uLit, 2.1 - 0.3 * uLit, glow) + dayIn * 0.3 * exp(-h.z * 0.16));
  // curtains: gathered at the sides, or drawn as a thin sheer
  float folds = 0.86 + 0.14 * sin(ro.x * 30.0 + sin(ro.x * 7.0) * 2.0) * (1.0 - smoothstep(0.03, 0.12, fwidth(u)));
  float cw = 0.25 + s * 0.8, side = step(0.3, s2) * max(step(ro.x, cw), step(W - cw, ro.x)), sheer = step(0.72, s3) * step(ro.x, W * (0.4 + s));
  vec3 cloth = mix(vec3(0.62, 0.57, 0.5), vec3(0.3, 0.28, 0.27), step(0.8, s2)) * folds;
  c = mix(c, cloth * (dayIn * 0.42 + lamp * on * 0.5), max(side * 0.94, sheer * 0.62));
  return c;
}
vec3 glassLook(float tint, float mirror, float glow) {
  vec3 V = normalize(vWorldP - cameraPosition), n = normalize(vec3(vWorldN.x + 1e-4, 0.0, vWorldN.z)), t = vec3(-n.z, 0.0, n.x);
  float u = dot(vWorldP, t); vec2 pane = vec2(u / 1.875, vLocal.y / 3.7), id = floor(pane), f = fract(pane) - 0.5;
  float a = h1(vec3(id.x, vFloor, 3.0)) - 0.5, b = h1(vec3(id.x, vFloor, 8.0)) - 0.5;
  vec3 m = normalize(n + t * (a * 0.007 + f.x * 0.008) + vec3(0.0, b * 0.006 + f.y * 0.007, 0.0));
  float c = clamp(-dot(V, n), 0.0, 1.0), F = (mirror + (1.0 - mirror) * pow(1.0 - c, 5.0)) * (1.0 - 0.5 * glow);
  vec3 r = reflect(V, m);
  // the streets mirror softer and darker than the sky
  float low = 1.0 - smoothstep(-0.2, 0.01, r.y);
  vec3 out_ = pano(r, 1.0 + 2.2 * low + 2.6 * (1.0 - smoothstep(-0.75, -0.35, r.y))) * vec3(0.86, 0.97, 1.04) * mix(1.0, 0.62, low); out_ = mix(out_, vec3(dot(out_, vec3(0.3, 0.6, 0.1))), 0.22); out_ = mix(out_, vec3(dot(out_, vec3(0.3, 0.6, 0.1))), 0.5 * low + 0.4 * (1.0 - smoothstep(-0.75, -0.35, r.y)));
  return (tint > 0.0 ? roomLook(n, t, V, u, vLocal.y, vFloor, glow) * vec3(0.8, 0.9, 0.87) : vec3(0.012, 0.016, 0.018) * uSky * uDay * 6.0) * (1.0 - F) + out_ * F;
}`;
const TINT = /* glsl */ `
int fi = int(clamp(vFloor + 0.5, 0.0, 36.0)); vec4 tint = uTint[fi];
// up to about 0.8 the floor only has its lamps on; above that it is marked in colour as well
float ts = tint.a * uTintOn, glow = min(ts * 1.25, 1.0), mark = smoothstep(0.84, 0.98, tint.a) * uTintOn;`;

/** the file stores packed integers; turn them back into metres */
function unpack(src: Mesh): BufferGeometry {
  const g = new BufferGeometry(), p = src.geometry.attributes.position, n = src.geometry.attributes.normal;
  const P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    P.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
    N.set([n.getX(i), n.getY(i), n.getZ(i)], i * 3);
  }
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(N, 3));
  g.setIndex(src.geometry.index!.clone());
  src.updateMatrix();
  return g.applyMatrix4(src.matrix);
}

const spot = new Matrix4();
/** Floors that have lifted away are not drawn at all, and the rest are drawn from the top down, so what hides behind them costs nothing. */
const arrange = (top: number) => (p: Mesh | InstancedMesh) => {
  if (!(p instanceof InstancedMesh)) { if (p.userData.crown) p.visible = top === 34; return; }
  if (p.count === top && p.userData.set) return;
  const a = p.geometry.getAttribute("aFloor") as InstancedBufferAttribute;
  for (let i = 0; i < top; i++) { a.setX(i, top - i); p.setMatrixAt(i, spot.makeTranslation(0, BASE + PITCH * (top - i - 1), 0)); }
  a.needsUpdate = p.instanceMatrix.needsUpdate = true; p.count = top; p.userData.set = true;
};

export function Tower({ interactive }: { interactive: boolean }) {
  const { nodes } = useGLTF(URL_, false, true) as unknown as { nodes: Record<string, Mesh> };
  const route = useRoute();
  const filter = useApp((s) => s.filter);
  const hover = useApp((s) => s.hoverFloor);
  const set = useApp((s) => s.set);
  const gl = useThree((s) => s.gl);
  const down = useRef<[number, number]>([0, 0]);

  const parts = useMemo(() => {
    const frame = new MeshStandardMaterial({ color: "#7d6750", metalness: 0.7, roughness: 0.5 });
    frame.onBeforeCompile = (s) => towerShader(s, { bar: 0.04, pars: "uniform float uTintOn;", body: `${TINT} diffuseColor.rgb *= 0.92 + 0.16 * h1(vec3(floor(vWorldP.x / 1.4), vFloor, floor(vWorldP.z / 1.4))); totalEmissiveRadiance += tint.rgb * mark * 0.3; diffuseColor.rgb = mix(diffuseColor.rgb, tint.rgb, mark * 0.4);` });
    const vision = new MeshStandardMaterial({ color: "#000000", metalness: 0, roughness: 0.12 });
    vision.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, PANO, { tRooms: TEX.tRooms });
      towerShader(s, { pars: `uniform float uTintOn;\n${PANO_GLSL}\n${GLASS}`, body: `
          // the opened floor has clear glass of its own
          if (uOpen > 0.01 && abs(vFloor - uCut) < 0.5 && ign(gl_FragCoord.xy) < uOpen * 1.4) discard;
          ${TINT}
          totalEmissiveRadiance += glassLook(1.0, 0.46, glow);
          totalEmissiveRadiance = mix(totalEmissiveRadiance, tint.rgb * (0.7 + 0.5 * vLocal.y / 3.7), mark * 0.5);` });
    };
    const opaque = new MeshStandardMaterial({ color: "#07090a", metalness: 0, roughness: 0.2 });
    opaque.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, PANO, { tRooms: TEX.tRooms });
      towerShader(s, { pars: `uniform float uTintOn;\n${PANO_GLSL}\n${GLASS}`, body: `${TINT} totalEmissiveRadiance += glassLook(-1.0, 0.5, 0.0) + tint.rgb * (mark * 0.75 + glow * 0.02);` });
    };
    const clear = new MeshPhysicalMaterial({ color: "#a9c0c8", metalness: 0, roughness: 0.04, ior: 1.6, transparent: true, opacity: 0.28, depthWrite: false });
    clear.onBeforeCompile = (s) => towerShader(s, { cut: false, body: "totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * uLit * 0.05;" });
    const slab = new MeshStandardMaterial({ color: "#d9d4ca", roughness: 0.85 });
    slab.onBeforeCompile = (s) => towerShader(s, { cut: false, body: `
      // under the furnished floor the bare slab is left out
      if (uOpen > 0.3 && abs(vFloor - uCut) < 0.5 && vWorldN.y > 0.5 && length(max(abs(vLocal.xz) - vec2(30.0, 17.5), 0.0)) < 4.65) discard;
      // honed stone in 1.2 by 0.6 metre slabs
      vec2 sq = abs(vWorldN.y) > 0.5 ? vWorldP.xz : vec2(dot(vWorldP, vec3(-vWorldN.z, 0.0, vWorldN.x)), vWorldP.y); vec2 sg = sq / vec2(1.2, 0.6); sg.x += 0.5 * mod(floor(sg.y), 2.0);
      float sp = max(fwidth(sg.x), fwidth(sg.y)), joint = min(smoothstep(0.0, 0.02 + sp, min(fract(sg.x), 1.0 - fract(sg.x))), smoothstep(0.0, 0.04 + sp, min(fract(sg.y), 1.0 - fract(sg.y))));
      diffuseColor.rgb *= vec3(0.80, 0.76, 0.70) * mix(1.0, (0.93 + 0.1 * h1(vec3(floor(sg), 4.0))) * mix(0.76, 1.0, joint), 1.0 - smoothstep(0.4, 1.2, sp));
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.36) * uLit * uLit * 0.55 * step(vFloor, 0.5);` });
    const inner = new MeshStandardMaterial({ color: "#cfc7ba", roughness: 0.9 });
    inner.onBeforeCompile = (s) => towerShader(s, { body: `totalEmissiveRadiance += vec3(1.0, 0.7, 0.42) * uLit * 0.1 * step(vFloor, 0.5);
      // the opened floor is furnished; its bare columns step aside
      if (uOpen > 0.01 && abs(vFloor - uCut) < 0.5 && ign(gl_FragCoord.xy) < uOpen * 1.4) discard;` });
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    depth.onBeforeCompile = towerDepth;

    const list: (Mesh | InstancedMesh)[] = [];
    // the window bars are thinner than one dot of the shadow map, so shadows on them would only speckle
    const make = (name: string, mat: Material, from: number, n: number, cast = true) => {
      const src = nodes[name];
      const geo = unpack(src);
      if (n > 1) {
        const m = new InstancedMesh(geo, mat, n);
        geo.setAttribute("aFloor", new InstancedBufferAttribute(new Float32Array(n), 1));
        m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = mat !== frame; m.customDepthMaterial = depth; list.push(m); arrange(n)(m);
      } else {
        geo.setAttribute("aFloor", new Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(from), 1));
        const m = new Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = mat !== frame; m.customDepthMaterial = depth; m.userData.crown = from === 35; list.push(m);
      }
    };
    make("floor_frame", frame, 1, 34, false); make("floor_vision", vision, 1, 34); make("floor_spandrel", opaque, 1, 34);
    make("floor_slab", slab, 1, 34); make("floor_structure", inner, 1, 34, false);
    make("base_frame", frame, 0, 1, false); make("base_glass", opaque, 0, 1); make("base_structure", inner, 0, 1); make("base_slab", slab, 0, 1); make("base_steps", slab, 0, 1);
    make("crown_frame", frame, 35, 1); make("crown_glass", clear, 35, 1, false); make("crown_slab", slab, 35, 1); make("crown_plant", inner, 35, 1);
    return list;
  }, [nodes]);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);

  // floors with a home that fits the filter have their lights on; the one under the finger and the chosen one are marked
  const tints = useMemo(() => {
    const t = Array.from({ length: 37 }, () => new Vector4(0, 0, 0, 0));
    const put = (i: number, c: string, a: number) => { const k = new Color(c); t[i].set(k.r, k.g, k.b, a); };
    if (route.section === "residences" && route.floor) put(route.floor, "#ffd6a0", 0.8);
    else if (route.section === "residences") {
      const counts = new Map<number, number>();
      homes.forEach((h) => matches(h, filter) && counts.set(h.floor, (counts.get(h.floor) ?? 0) + 1));
      counts.forEach((n, f) => put(f, "#ffd6a0", 0.5 + Math.min(n, 5) * 0.06));
      if (hover) put(hover, "#ffb648", 1);
    }
    return t;
  }, [route, filter, hover]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 9);
    // floors that have lifted away are not drawn at all
    const top = U.uCut.value && U.uOpen.value > 0.98 ? U.uCut.value : 34;
    parts.forEach(arrange(top));
    U.uTint.value.forEach((v, i) => { if (tints[i].w > 0) { if (v.w < 0.02) v.set(tints[i].x, tints[i].y, tints[i].z, v.w); v.lerp(tints[i], k); } else v.w += (0 - v.w) * k; });
    U.uTintOn.value += ((route.section === "residences" ? 1 : 0) - U.uTintOn.value) * k;
    U.uPick.value += ((route.section === "residences" && !route.floor ? 1 : 0) - U.uPick.value) * k;
  });

  const level = (e: ThreeEvent<PointerEvent | MouseEvent>) => Math.floor((e.point.y - BASE) / PITCH) + 1;
  const pick = interactive && !route.floor;
  return (
    <group>
      {parts.map((p, i) => <primitive key={i} object={p} />)}
      {/* one simple box takes every touch, so picking a floor costs nothing */}
      <mesh
        position={[0, (yOf(1) + yOf(35)) / 2, 0]}
        visible={pick}
        onPointerMove={(e) => { if (!pick || e.pointerType === "touch") return; e.stopPropagation(); const l = level(e); if (l !== useApp.getState().hoverFloor && l > 0 && l < 35) set({ hoverFloor: l }); gl.domElement.style.cursor = "pointer"; }}
        onPointerOut={() => { set({ hoverFloor: null }); gl.domElement.style.cursor = ""; }}
        onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }}
        onClick={(e) => {
          if (!pick || Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 8) return;
          e.stopPropagation();
          const l = level(e), f = floors[l - 1];
          gl.domElement.style.cursor = "";
          if (f?.use === "homes") go(`/residences/${l}`);
          else if (f) go("/amenities");
        }}
      >
        <boxGeometry args={[70.6, PITCH * 34, 45.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
