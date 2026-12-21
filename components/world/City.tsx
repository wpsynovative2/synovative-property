"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry } from "three";
import head from "@/public/assets/city/city.json";
import { useApp } from "@/lib/store";
import { U } from "./shared";
import { FOG, PANO, PANO_GLSL } from "./sky";
import { LAND, loadPhotos, sharpen, TEX } from "./tex";
import { forest, glowing } from "./trees";

type Buf = { offset: number; count: number; type: string; size: number; scale: number };
const B = head.buffers as Record<string, Buf>;
let cache: Promise<ArrayBuffer> | null = null;
/** the file is gzip on disk so it stays small on any host */
export const loadCity = () =>
  (cache ??= fetch(`/assets/city/${head.file}`).then(async (r) => {
    const raw = await r.arrayBuffer(), b = new Uint8Array(raw);
    if (b[0] !== 0x1f || b[1] !== 0x8b) return raw; // the server already unpacked it
    return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }));

const view = (buf: ArrayBuffer, k: string) => {
  const { offset, count, type } = B[k];
  const C = { i2: Int16Array, i1: Int8Array, u1: Uint8Array, u4: Uint32Array, f4: Float32Array }[type]!;
  return new C(buf, offset, count);
};
const floats = (buf: ArrayBuffer, k: string) => { const a = view(buf, k), s = B[k].scale, o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / s; return o; };

const PARS = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec3 vD; varying vec2 vB;
uniform float uLit, uTime, uDay, uReach; uniform vec2 uEdge; uniform vec3 uSky;
float hh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i.xyx), hh((i + vec2(1, 0)).xyx), f.x), mix(hh((i + vec2(0, 1)).xyx), hh((i + 1.0).xyx), f.x), f.y); }
// gravel, dust and leaves too small for the photo, only where the camera is close enough to miss them
vec3 grit(vec3 c, vec2 p) { float px = max(fwidth(p.x), fwidth(p.y)); return c * (1.0 + (grain(p * 2.3) - 0.5) * 0.34 * (1.0 - smoothstep(0.12, 0.4, px)) + (grain(p * 9.0) - 0.5) * 0.3 * (1.0 - smoothstep(0.03, 0.1, px))); }`;
/** `melt` lets a flat surface dissolve into the photo where the modelled city ends */
const link = (m: MeshStandardMaterial, o: { attrs?: string; pass: string; pars?: string; color: string; glow?: string; melt?: boolean }) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLit: U.uLit, uTime: U.uTime, uDay: U.uDay, uSky: U.uSky, uReach: U.uReach, uEdge: U.uEdge }, FOG, TEX, PANO);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${o.attrs ?? ""} varying vec3 vP; varying vec3 vN; varying vec3 vD; varying vec2 vB;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvP = position; vN = normal; vB = vec2(0.0); vD = vec3(0.0);\n${o.pass}`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${PARS}\n${LAND}\n${o.pars ?? ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${o.color}${o.melt ? "\ndiffuseColor.a = 1.0 - smoothstep(uEdge.x, uEdge.y, length(vP.xz)); if (diffuseColor.a < 0.004) discard;" : ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${o.glow ?? ""}`);
  };
  // without its own key three.js would reuse the first of these shaders for all of them
  m.customProgramCacheKey = () => o.color + (o.glow ?? "");
  return m;
};
const STREETLIGHT = "vec3(1.0, 0.6, 0.28)";

export function City({ onReady }: { onReady?: () => void }) {
  const [buf, setBuf] = useState<ArrayBuffer | null>(null);
  const started = useApp((s) => s.started), quality = useApp((s) => s.quality), gl = useThree((s) => s.gl);
  useEffect(() => { let on = true; Promise.all([loadCity(), loadPhotos()]).then(([b]) => on && setBuf(b)); return () => { on = false; }; }, []);
  useEffect(() => { if (buf) onReady?.(); }, [buf, onReady]);
  useEffect(() => { if (started && quality && gl.capabilities.maxTextureSize >= 4096) void sharpen(); }, [started, quality, gl]);

  const built = useMemo(() => {
    if (!buf) return null;
    const geo = (n: string, data: string, extra: boolean) => {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(floats(buf, `${n}.position`), 3));
      if (extra) { g.setAttribute("normal", new BufferAttribute(view(buf, `${n}.normal`) as Int8Array, 3, true)); g.setAttribute("aBay", new BufferAttribute(floats(buf, `${n}.uv`), 2)); }
      else { const c = B[`${n}.position`].count, a = new Float32Array(c); for (let i = 1; i < c; i += 3) a[i] = 1; g.setAttribute("normal", new BufferAttribute(a, 3)); }
      const d = view(buf, `${n}.${data}`);
      g.setAttribute("aData", new BufferAttribute(d as Uint8Array, B[`${n}.${data}`].size));
      g.setIndex(new BufferAttribute(view(buf, `${n}.index`) as Uint32Array, 1));
      if (extra) {
        // the middle of each building, so a whole building comes and goes at once
        const v = B[`${n}.${data}`].count / 3, e = d as Uint8Array, q = g.attributes.position.array, mid = new Float32Array(v * 2);
        for (let a = 0, b = 0; a < v; a = b) {
          let x = 0, z = 0;
          for (b = a; b < v && e[b * 3] === e[a * 3] && e[b * 3 + 1] === e[a * 3 + 1] && e[b * 3 + 2] === e[a * 3 + 2]; b++) { x += q[b * 3]; z += q[b * 3 + 2]; }
          for (let i = a; i < b; i++) { mid[i * 2] = x / (b - a); mid[i * 2 + 1] = z / (b - a); }
        }
        g.setAttribute("aMid", new BufferAttribute(mid, 2));
      }
      return g;
    };
    // walls are photographed fronts, four windows by four storeys at a time; roofs are the same photo as the ground
    const building = link(new MeshStandardMaterial({ roughness: 0.92 }), {
      attrs: "attribute vec3 aData; attribute vec2 aBay; attribute vec2 aMid; uniform vec2 uEdge;", pass: "vD = aData; vB = aBay; if (length(aMid) > mix(uEdge.x, uEdge.y, aData.x / 255.0)) transformed = vec3(0.0, -400.0, 0.0);", pars: "uniform mediump sampler2DArray tFronts;", color: /* glsl */ `
      float sd = vD.x / 255.0, ht = vD.y, lamp = 0.0; bool roof = vN.y > 0.5; vec3 pal;
      if (roof) { pal = grit(land(vP.xz), vP.xz); pal = mix(pal, vec3(dot(pal, vec3(0.3, 0.6, 0.1))), 0.6 * uLit); }
      else {
        float layer = floor(hh(vec3(sd * 71.0, ht, 3.0)) * 15.99), rows = floor((ht - 0.6) / 3.05 + 0.5);
        vec2 q = vec2(vB.x, -vB.y - floor(sd * 37.0)) * 0.25;
        vec4 f = texture(tFronts, vec3(q, layer));
        // the parapet above the last storey is bare wall
        vec3 bare = texture(tFronts, vec3(q.x, 0.004, layer), 2.0).rgb;
        float par = smoothstep(-0.02, 0.02, vB.y - max(rows, 1.0));
        pal = mix(mix(f.rgb, bare, 0.1), bare, par); pal = mix(vec3(dot(pal, vec3(0.3, 0.6, 0.1))), pal, 0.84); lamp = f.a * (1.0 - par);
        pal *= mix(0.6, 1.0, smoothstep(0.0, 9.0, vP.y)) * (0.86 + 0.2 * hh(vec3(sd * 13.0, 5.0, ht)));
      }
      diffuseColor.rgb = min(pal * (roof ? 0.92 : 1.1), 0.95);`, glow: /* glsl */ `
      if (roof) totalEmissiveRadiance += diffuseColor.rgb * ${STREETLIGHT} * uLit * uLit * 0.05;
      else {
        vec2 cell = floor(vB); float r1 = hh(vec3(cell, sd * 91.0));
        vec3 warm = mix(vec3(1.0, 0.6, 0.27), vec3(1.0, 0.9, 0.74), hh(vec3(cell.yx, sd * 17.0)));
        totalEmissiveRadiance += warm * lamp * step(r1, 0.78) * uLit * (0.12 + r1 * r1 * 2.4) * 2.2;
        // the street lights the lowest storeys
        totalEmissiveRadiance += diffuseColor.rgb * ${STREETLIGHT} * uLit * uLit * (0.05 + 0.75 * exp(-vP.y / 4.5));
      }`,
    });
    const road = link(new MeshStandardMaterial({ roughness: 0.95, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
      melt: true, attrs: "attribute vec3 aData;", pass: "vD = aData;", color: /* glsl */ `
      float dash = step(0.5, fract(vD.y / 9.0)) * step(abs(abs(vD.z) - 0.34), 0.012) * step(0.4, vD.x) * step(vD.x, 1.2);
      diffuseColor.rgb = mix(grit(land(vP.xz), vP.xz), vec3(0.62), dash * 0.4);`, glow: /* glsl */ `
      if (vD.x < 1.5) {
        float pool = exp(-pow(abs(fract(vD.y / 34.0) - 0.5) * 2.0, 2.0) * 5.0);
        totalEmissiveRadiance += ${STREETLIGHT} * uLit * uLit * (0.035 + pool * (0.08 + 0.34 * step(0.4, vD.x)));
        float side = vD.z > 0.0 ? 1.0 : -1.0, ph = fract(vD.y / 46.0 - side * uTime * 0.2 + side * 0.31), lane = smoothstep(0.2, 0.0, abs(abs(vD.z) - 0.45));
        float car = smoothstep(0.03, 0.0, abs(ph - 0.5)) * lane * step(0.4, vD.x);
        totalEmissiveRadiance += (side > 0.0 ? vec3(1.0, 0.93, 0.8) : vec3(1.0, 0.13, 0.06)) * car * uLit * 2.6;
      }`,
    });
    // ponds and creeks mirror the sky; the rest of the green areas is already in the ground photo
    const water = link(new MeshStandardMaterial({ roughness: 0.4, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), {
      melt: true, attrs: "attribute float aData;", pass: "vD = vec3(aData);", pars: PANO_GLSL, color: "if (vD.x < 1.5) discard; diffuseColor.rgb = land(vP.xz) * 0.55;", glow: /* glsl */ `
      vec3 e = normalize(vP - cameraPosition), wn = normalize(vec3(grain(vP.xz * 0.7 + uTime * 0.3) - 0.5, 14.0, grain(vP.zx * 0.7 - uTime * 0.25) - 0.5));
      totalEmissiveRadiance += pano(reflect(e, wn), 1.0) * (0.04 + 0.8 * pow(1.0 - clamp(dot(-e, wn), 0.0, 1.0), 4.0));`,
    });

    const t = floats(buf, "tree.data"), list: number[] = [];
    for (let i = 0; i < t.length; i += 3) { const k = Math.abs(Math.sin(t[i] * 7.1 + t[i + 1] * 3.3) * 9431.7) % 1; if (k > 0.24) list.push(t[i], 0, t[i + 1], t[i + 2] * (0.62 + k * 0.72)); }
    const trees = glowing(forest(new Float32Array(list)), false);

    // stair heads and water tanks
    const R = view(buf, "roof.data") as Float32Array, count = R.length / 8, o = new Object3D();
    const piece = (k: number, g: BufferGeometry, m: MeshStandardMaterial) => {
      const ids = Array.from({ length: count }, (_, i) => i).filter((i) => R[i * 8 + 7] === k), im = new InstancedMesh(g, m, ids.length);
      ids.forEach((i, at) => { const [x, y, z, w, h, d, a] = R.subarray(i * 8, i * 8 + 8); o.position.set(x, y + h / 2, z); o.rotation.set(0, -a, 0); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(at, o.matrix); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
    };
    const bit = (m: MeshStandardMaterial, color: string) => link(m, { attrs: "uniform vec2 uEdge;", pass: "vP = (instanceMatrix * vec4(position, 1.0)).xyz; if (length(instanceMatrix[3].xz) > uEdge.x) transformed.y = -400.0;", color });
    const bits = [
      piece(0, new BoxGeometry(1, 1, 1), bit(new MeshStandardMaterial({ roughness: 0.95 }), "diffuseColor.rgb = vec3(0.40, 0.37, 0.32) * (0.75 + 0.5 * grain(vP.xz * 0.9 + vP.y));")),
      piece(1, new CylinderGeometry(0.5, 0.5, 1, 14), bit(new MeshStandardMaterial({ roughness: 0.5 }), "diffuseColor.rgb = hh(floor(vP * 0.2)) < 0.72 ? vec3(0.018, 0.019, 0.022) : vec3(0.62, 0.62, 0.6);")),
    ];
    return { bg: geo("building", "data", true), rg: geo("road", "data", false), gg: geo("green", "kind", false), building, road, water, trees, bits };
  }, [buf]);

  const ground = useMemo(() => {
    const m = link(new MeshStandardMaterial({ roughness: 1, transparent: true }), {
      melt: true, pass: "", color: "diffuseColor.rgb = grit(land(vP.xz), vP.xz);",
      glow: `totalEmissiveRadiance += diffuseColor.rgb * ${STREETLIGHT} * uLit * uLit * (0.12 + 0.5 * smoothstep(0.5, 0.8, grain(vP.xz * 0.045)));`,
    });
    return { m, g: new PlaneGeometry(24000, 24000).rotateX(-Math.PI / 2) };
  }, []);
  useFrame((_, dt) => { U.uTime.value += Math.min(dt, 0.1); });

  return (
    <group>
      <mesh geometry={ground.g} material={ground.m} renderOrder={-3} receiveShadow />
      {built && (
        <>
          <mesh geometry={built.gg} material={built.water} renderOrder={-2} receiveShadow />
          <mesh geometry={built.rg} material={built.road} renderOrder={-1} receiveShadow />
          <mesh geometry={built.bg} material={built.building} castShadow receiveShadow />
          {built.bits.map((m, i) => <primitive key={i} object={m} />)}
          <primitive object={built.trees} />
        </>
      )}
    </group>
  );
}
