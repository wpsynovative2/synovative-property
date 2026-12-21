"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute, ShaderMaterial } from "three";
import { destinations, routeOf } from "@/data/location";
import { useApp } from "@/lib/store";
import { U } from "./shared";

/** The line keeps the width of a lane up close and never gets thinner than a few pixels from afar, so the corners stay on the street. */
function ribbon(pts: number[][]) {
  const p: number[] = [], d: number[] = [], out: number[] = [], idx: number[] = []; let L = 0;
  const way = (a: number[], b: number[]) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  pts.forEach((q, i) => {
    const u = way(pts[Math.max(i - 1, 0)], pts[Math.max(i, 1)]), v = way(pts[Math.min(i, pts.length - 2)], pts[Math.min(i + 1, pts.length - 1)]);
    // both sides meet on the line that halves the corner
    const tx = u[0] + v[0], tz = u[1] + v[1], l = Math.hypot(tx, tz) || 1, m = 1 / Math.max(Math.sqrt((1 + u[0] * v[0] + u[1] * v[1]) / 2), 0.45);
    if (i) L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
    for (const s of [1, -1]) { p.push(q[0], 1.2, q[1]); out.push((-tz / l) * m * s, (tx / l) * m * s); d.push(L, s); }
    if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j, j - 1, j + 1); }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("aD", new Float32BufferAttribute(d, 2)); g.setAttribute("aOut", new Float32BufferAttribute(out, 2)); g.setIndex(idx);
  return { g, L };
}

/** drawn twice: solid where the street can be seen, faint where a building stands in front */
function Way({ id, faint = false }: { id: (typeof destinations)[number]["id"]; faint?: boolean }) {
  const { g, L } = useMemo(() => { const r = routeOf(id); return ribbon(r.pts); }, [id]);
  const m = useMemo(() => new ShaderMaterial({
    transparent: true, depthTest: !faint, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, uniforms: { t: { value: 0 }, L: { value: L }, uPx: U.uPx, a: { value: faint ? 0.34 : 1 } },
    vertexShader: "attribute vec2 aD, aOut; varying vec2 v; uniform float uPx; void main() { v = aD; vec3 q = position; float w = max(4.5, distance(q, cameraPosition) * uPx * 7.0); q.xz += aOut * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }",
    fragmentShader: `varying vec2 v; uniform float t, L, a;
      void main() {
        if (v.x > L * min(t * 0.62, 1.0)) discard;
        float y = abs(v.y), px = fwidth(v.y), run = exp(-pow((fract((v.x - t * 210.0) / 420.0) - 0.5) * 11.0, 2.0));
        vec3 c = mix(vec3(0.95, 0.42, 0.03), vec3(1.6, 1.25, 0.7), run);
        c = mix(c, vec3(0.006, 0.02, 0.028), smoothstep(0.62 - px, 0.62, y));
        gl_FragColor = vec4(c, smoothstep(1.0, 1.0 - px * 1.5, y) * a);
        #include <colorspace_fragment>
      }`,
  }), [L, faint]);
  useFrame((_, dt) => { m.uniforms.t.value += dt; });
  useEffect(() => () => { g.dispose(); m.dispose(); }, [g, m]);
  return <mesh geometry={g} material={m} renderOrder={faint ? 20 : 21} frustumCulled={false} />;
}

/** the way from the tower to the chosen place */
export function Routes() {
  const dest = useApp((s) => s.dest), chosen = destinations.find((d) => d.id === dest);
  return chosen ? <group key={chosen.id}><Way id={chosen.id} faint /><Way id={chosen.id} /></group> : null;
}
