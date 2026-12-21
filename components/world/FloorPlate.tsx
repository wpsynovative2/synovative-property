"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BufferGeometry, CustomBlending, DoubleSide, Float32BufferAttribute, Group, OneFactor, OneMinusSrcAlphaFactor, Path, Shape, ShaderMaterial, ShapeGeometry, Vector2 } from "three";
import { floorAt, type Home, type Status } from "@/data/inventory";
import { plans, type Pt } from "@/data/plans";
import { outline, put } from "@/lib/geometry";
import { go, useRoute } from "@/lib/route";
import { useApp } from "@/lib/store";
import { bakeDepth, homeMaterial } from "./homeLook";
import { shapeOf } from "./homeShape";
import { CUT, U, yOf } from "./shared";
import { PANO, PANO_GLSL } from "./sky";

export const STATUS_COLOR: Record<Status, string> = { available: "#58c7ab", hold: "#e6ab45", sold: "#8b8f92" };

const flat = (h: Home) => outline(plans[h.plan]).map((p) => new Vector2(...put(p, h.place)));
const area = (h: Home) => { const g = new ShapeGeometry(new Shape(flat(h))); g.rotateX(-Math.PI / 2); return g; };
/** a slim line along the edge of a home, `w` metres wide */
function rim(h: Home, w: number) {
  let v = flat(h); if (v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]; return s + a.x * b.y - b.x * a.y; }, 0) < 0) v = v.reverse();
  const inner = v.map((p, i) => {
    const a = v[(i + v.length - 1) % v.length], b = v[(i + 1) % v.length], u = p.clone().sub(a).normalize(), t = b.clone().sub(p).normalize(), n = new Vector2(-u.y - t.y, u.x + t.x).normalize();
    return p.clone().addScaledVector(n, w / Math.max(n.dot(new Vector2(-t.y, t.x)), 0.4));
  });
  const s = new Shape(v); s.holes.push(new Path(inner.reverse())); const g = new ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
}

/** the glass line all the way round the floor, as an upright band from the floor to the cut */
let band: BufferGeometry | null = null;
function glassBand() {
  if (band) return band;
  const [, , x1, y1] = plans.corner.box, arc = plans.corner.rooms[0].poly.slice(2, -1), q: Pt[] = [[x1, 0], ...arc, [0, y1]];
  const turn: Pt[] = [...q, ...[...q].reverse().slice(1).map(([x, y]): Pt => [-x, y]), ...q.slice(1).map(([x, y]): Pt => [-x, -y]), ...[...q].reverse().slice(1).map(([x, y]): Pt => [x, -y])];
  const p: number[] = [], n: number[] = [], u: number[] = []; let run = 0;
  for (let i = 1; i < turn.length; i++) {
    const [a, b] = [turn[i - 1], turn[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue;
    const nx = (b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, A = [a[0], -a[1]], B = [b[0], -b[1]];
    for (const [c, y, s] of [[A, 0, 0], [B, 0, 1], [B, 1, 1], [A, 0, 0], [B, 1, 1], [A, 1, 0]] as [number[], number, number][]) { p.push(c[0], y * CUT, c[1]); n.push(nx, 0, nz); u.push(run + s * l, y * CUT); }
    run += l;
  }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("normal", new Float32BufferAttribute(n, 3)); g.setAttribute("uv", new Float32BufferAttribute(u, 2));
  return (band = g);
}
const opened = { value: 0 };
/** clear glass: it mirrors the real surroundings, more so at a low angle, and shows a bright line where it was cut */
const glass = new ShaderMaterial({
  side: DoubleSide, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { ...PANO, uShow: opened },
  vertexShader: "varying vec3 w, n; varying vec2 q; void main() { q = uv; n = normal; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: /* glsl */ `
    varying vec3 w, n; varying vec2 q; uniform float uShow;
    ${PANO_GLSL}
    void main() {
      vec3 v = normalize(w - cameraPosition), m = normalize(n); if (dot(v, m) > 0.0) m = -m;
      float F = 0.07 + 0.93 * pow(1.0 - clamp(-dot(v, m), 0.0, 1.0), 4.0), edge = smoothstep(${(CUT - 0.07).toFixed(2)}, ${(CUT - 0.03).toFixed(2)}, q.y);
      vec3 r = pano(reflect(v, m), 1.0) * F * 0.8;
      float a = F * 0.45 + 0.05; vec3 c = r + vec3(0.02, 0.035, 0.034) * 0.6;
      c = mix(c, pano(vec3(0.0, 0.9, 0.3), 5.0) * vec3(0.85, 1.0, 0.98) + 0.03, edge * 0.7); a = mix(a, 0.85, edge * 0.7);
      gl_FragColor = vec4(c, a) * uShow;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** evening sun through the glass: one broad slanting shaft for each window bay, brighter where it enters */
const BAY = 1.875, REACH = 6.5;
const rays = new ShaderMaterial({
  side: DoubleSide, transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { uShow: opened, uTime: { value: 0 }, pW: PANO.pW },
  vertexShader: "varying vec2 q; varying float face; void main() { q = uv; vec4 p = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal); face = abs(dot(n, normalize(cameraPosition - p.xyz))); gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: `varying vec2 q; varying float face; uniform float uShow, uTime; uniform vec3 pW;
    void main() {
      float along = q.x, across = q.y, d = 0.75 + 0.25 * sin(along * 9.0 - uTime * 0.22 + across * 5.0) * sin(along * 4.0 + uTime * 0.13);
      float a = smoothstep(0.0, 0.05, along) * pow(max(1.0 - along, 0.0), 1.6) * smoothstep(0.0, 0.35, across) * smoothstep(1.0, 0.65, across) * d * smoothstep(0.1, 0.5, face);
      gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * a * uShow * (pW.y * 0.17 + pW.x * 0.03), 1.0);
    }`,
});
const beams = new Map<string, BufferGeometry>();
/** the light of one layout, on its long window side */
function beamsOf(id: Home["plan"]) {
  const hit = beams.get(id); if (hit) return hit;
  const [x0, , x1, y1] = plans[id].box, p: number[] = [], n: number[] = [], u: number[] = [], lean = 0.62, N = Math.floor((x1 - x0 - (id === "corner" ? 4.7 : 0)) / BAY);
  for (let i = 0; i < N; i++) {
    // from the top of the glass down to the floor, further in, in the direction the light falls in the photos
    const x = x0 + (i + 0.5) * BAY, L = REACH * (0.75 + 0.35 * (((i * 7) % 5) / 5)), z = -(y1 - 0.12);
    const a = [x - 0.78, CUT, z], b = [x + 0.78, CUT, z], c = [x + 0.95 + L * lean, 0.12, z + L], e = [x - 0.95 + L * lean, 0.12, z + L];
    for (const [v, s, t] of [[a, 0, 0], [b, 0, 1], [c, 1, 1], [a, 0, 0], [c, 1, 1], [e, 1, 0]] as [number[], number, number][]) { p.push(...v); n.push(0, 0.97, 0.24); u.push(s, t); }
  }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("normal", new Float32BufferAttribute(n, 3)); g.setAttribute("uv", new Float32BufferAttribute(u, 2));
  beams.set(id, g); return g;
}
/** a dark veil just under the opened floor: the city stays there, but the home has the light to itself */
const veil = new ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, uniforms: { uShow: opened, uDeep: { value: 0 }, pW: PANO.pW },
  vertexShader: "varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 q; uniform float uShow, uDeep; uniform vec3 pW; void main() { float r = length(q), k = mix(0.5, 0.74, uDeep) * (pW.x * 0.94 + pW.y * 1.02 + pW.z * 0.8); gl_FragColor = vec4(vec3(0.008, 0.012, 0.018), k * uShow * (1.0 - 0.55 * smoothstep(120.0, 1500.0, r))); }",
});
const deepen = (to: number, dt: number) => { const u = veil.uniforms.uDeep; u.value += (to - u.value) * (1 - Math.exp(-dt * 3)); };

export function FloorPlate({ level }: { level: number }) {
  const floor = floorAt(level), route = useRoute(), gl = useThree((s) => s.gl);
  const hover = useApp((s) => s.hoverHome), set = useApp((s) => s.set);
  const group = useRef<Group>(null), down = useRef<[number, number]>([0, 0]);
  const list = useMemo(() => floor?.homes ?? [], [floor]);
  const looks = useMemo(() => list.map((h) => homeMaterial(h.plan)), [list]);
  const core = useMemo(() => homeMaterial("core"), []);
  const picks = useMemo(() => list.map(area), [list]), rims = useMemo(() => list.map((h) => rim(h, 0.2)), [list]);
  useEffect(() => () => { looks.forEach((l) => l.m.dispose()); picks.forEach((g) => g.dispose()); rims.forEach((g) => g.dispose()); }, [looks, picks, rims]);
  useEffect(() => { for (const id of new Set(list.map((h) => h.plan))) bakeDepth(gl, id); bakeDepth(gl, "core"); }, [list, gl]);
  const chosen = list.find((h) => h.id === route.home);
  useFrame((_, dt) => {
    if (group.current) group.current.visible = U.uOpen.value > 0.02;
    opened.value = U.uOpen.value;
    deepen(chosen ? 1 : 0, Math.min(dt, 0.1));
    const fine = useApp.getState().quality > 0, t = Math.min(dt, 0.1);
    looks.forEach((l, i) => { const h = list[i], on = h.id === chosen?.id, hot = h.id === hover && !on; l.tick(t, fine && on, { dim: chosen && !on ? (hot ? 0.35 : 1) : 0, sold: !chosen && h.status === "sold" && !hot ? 1 : 0, hot: hot ? 1 : 0, rank: on ? 0 : 1 + (i % 2) }); });
    core.tick(t, false, { dim: chosen ? 1 : 0.26, sold: 0, hot: 0 });
    rays.uniforms.uTime.value += t;
  });
  if (!floor || !list.length) return null;
  return (
    <group ref={group} position={[0, yOf(level), 0]}>
      <mesh material={veil} position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><circleGeometry args={[3600, 64]} /></mesh>
      {/* first of all, so everything they hide is skipped */}
      <mesh geometry={shapeOf("core")} material={core.m} renderOrder={-2} />
      {list.map((h, i) => {
        const on = h.id === route.home, hot = h.id === hover, sold = h.status === "sold";
        return (
          <group key={h.id}>
            <mesh geometry={shapeOf(h.plan)} material={looks[i].m} position={[h.place.dx, 0, 0]} scale={[h.place.sx, 1, h.place.sy]} renderOrder={on ? -4 : -3} />
            {(on || (!chosen && !sold)) && <mesh geometry={beamsOf(h.plan)} material={rays} position={[h.place.dx, 0, 0]} scale={[h.place.sx, 1, h.place.sy]} renderOrder={5} />}
            {!chosen && <mesh geometry={rims[i]} position={[0, CUT + 0.02, 0]} renderOrder={3}>
              <meshBasicMaterial color={hot ? "#ffd07a" : STATUS_COLOR[h.status]} transparent opacity={hot ? 1 : sold ? 0.22 : 0.9} depthWrite={false} toneMapped={false} blending={hot ? AdditiveBlending : undefined} />
            </mesh>}
            <mesh
              geometry={picks[i]} position={[0, chosen && !on ? CUT + 0.06 : 0.075, 0]} visible={!on}
              onPointerOver={(e) => { e.stopPropagation(); set({ hoverHome: h.id }); document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { set({ hoverHome: null }); document.body.style.cursor = ""; }}
              onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }}
              onClick={(e) => { if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 8) return; e.stopPropagation(); document.body.style.cursor = ""; set({ viewpoint: 0, room: null }); go(`/residences/${level}/${h.id}`); }}
            >
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
        );
      })}
      <mesh geometry={glassBand()} material={glass} renderOrder={4} />
    </group>
  );
}
