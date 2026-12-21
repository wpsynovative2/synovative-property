"use client";
import { useMemo } from "react";
import { ExtrudeGeometry, MeshStandardMaterial, Path, Shape, ShapeGeometry } from "three";
import { U } from "./shared";
import { FOG, PANO, PANO_GLSL } from "./sky";
import { TEX } from "./tex";
import { forest, glowing } from "./trees";

const round = (w: number, d: number, r: number, S: typeof Shape | typeof Path = Shape) => {
  const s = new S(), a = w / 2, b = d / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
const flat = (s: Shape, y: number) => { const g = new ShapeGeometry(s, 20); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

/** Evening light for the grounds: spill from the lobby, a ring of low garden lights, and lamps under the trees. */
const lamps = (m: MeshStandardMaterial, glow: string, color = "", pars = "") => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, FOG, PANO, { uLit: U.uLit, uTime: U.uTime, tPlot: TEX.tPlot });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vG;").replace("#include <project_vertex>", `#include <project_vertex>
      vec4 g4 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        g4 = instanceMatrix * g4;
      #endif
      vG = (modelMatrix * g4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vG; uniform float uLit, uTime; uniform sampler2D tPlot;
        ${pars}
        const vec3 LAMP = vec3(1.0, 0.68, 0.36);
        float spill() { return exp(-length(max(abs(vG.xz) - vec2(34.5, 22.0), 0.0)) / 6.0); }
        float ringOf() { vec2 a = abs(vG.xz) - vec2(41.0, 29.0); float d = max(a.x, a.y), along = a.x > a.y ? vG.z : vG.x; vec2 p = vec2(d, (fract(along / 8.0) - 0.5) * 8.0); return exp(-dot(p, p) / 5.0); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${color}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${glow}`);
  };
  m.customProgramCacheKey = () => glow + color + pars.length;
  return m;
};
const GROUND = "totalEmissiveRadiance += diffuseColor.rgb * LAMP * uLit * uLit * (spill() * 1.5 + ringOf() * 1.9);";

/** the grounds as one photo from above, 132.5 by 106 metres */
const PHOTO = "diffuseColor.rgb = texture2D(tPlot, vG.xz / vec2(132.5, 106.0) + 0.5).rgb * 0.92;";

/** The plot around the tower: paving, garden, reflecting pool and trees. */
export function Site() {
  const kit = useMemo(() => {
    const lawn = round(122, 98, 16) as Shape; lawn.holes.push(round(92, 68, 12, Path) as Path);
    const paving = flat(round(92, 68, 12) as Shape, 0.2), ring = flat(round(130, 106, 20) as Shape, 0.14);
    const photo = lamps(new MeshStandardMaterial({ roughness: 0.85 }), GROUND, PHOTO);
    const water = lamps(new MeshStandardMaterial({ roughness: 0.3 }), `
      vec3 e = normalize(vG - cameraPosition);
      vec2 w = vec2(sin(vG.x * 1.9 + uTime * 0.9 + sin(vG.z * 1.3)) + sin(vG.x * 4.3 - uTime * 1.4 + vG.z * 2.1), sin(vG.z * 2.3 + uTime * 0.8 + sin(vG.x * 1.1)) + sin(vG.z * 5.1 + uTime * 1.3 - vG.x * 1.7)) * 0.008;
      vec3 wn = normalize(vec3(w.x, 1.0, w.y));
      totalEmissiveRadiance += pano(reflect(e, wn), 0.0) * (0.03 + 0.85 * pow(1.0 - clamp(dot(-e, wn), 0.0, 1.0), 4.0)) + vec3(0.012, 0.085, 0.1) * uLit * uLit * (0.7 + 0.5 * smoothstep(20.0, 0.0, abs(vG.x)));`,
      `${PHOTO} diffuseColor.rgb *= 0.55;`, PANO_GLSL);
    const base = lamps(new MeshStandardMaterial({ color: "#9c907c", roughness: 0.85 }), "totalEmissiveRadiance += diffuseColor.rgb * LAMP * uLit * uLit * (0.25 + 0.9 * exp(-vG.y / 1.1));");
    const kerb = new ExtrudeGeometry(lawn, { depth: 0.55, bevelEnabled: false, curveSegments: 16 }); kerb.rotateX(-Math.PI / 2); kerb.translate(0, 0.1, 0);
    const pool = flat(round(46, 7, 1.2) as Shape, 0.42), rim = flat(round(48, 9, 2) as Shape, 0.4); rim.translate(0, 0, 28); pool.translate(0, 0, 28);
    // garden trees and palms
    const spots: number[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2, k = Math.sin(i * 7.7) * 0.5 + 0.5, x = Math.cos(a) * (53 + k * 6), z = Math.sin(a) * (41 + k * 5);
      if (Math.abs(x) < 17 && z > 0) continue;
      spots.push(Math.sign(x) * Math.min(Math.abs(x) * 1.16, 57), 0.6, Math.sign(z) * Math.min(Math.abs(z) * 1.18, 45), 6 + k * 5);
    }
    const trees = glowing(forest(new Float32Array(spots), [8, 9, 8, 0, 3, 13, 15, 4, 12, 9]), true);
    return { photo, water, base, paving, ring, kerb, pool, rim, trees };
  }, []);
  return (
    <group>
      <mesh geometry={kit.ring} material={kit.photo} receiveShadow />
      <mesh geometry={kit.kerb} material={kit.photo} receiveShadow castShadow />
      <mesh geometry={kit.paving} material={kit.photo} receiveShadow />
      <mesh geometry={kit.rim} material={kit.photo} receiveShadow />
      <mesh geometry={kit.pool} material={kit.water} />
      <primitive object={kit.trees} />
      <mesh position={[0, 1.2, 0]} material={kit.base} receiveShadow castShadow><boxGeometry args={[69, 2.4, 44]} /></mesh>
    </group>
  );
}
