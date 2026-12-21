"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo } from "react";
import { Matrix4, Vector3 } from "three";
import { amenities } from "@/data/amenities";
import { floorAt, statusText } from "@/data/inventory";
import { destinations, routeOf } from "@/data/location";
import { plans } from "@/data/plans";
import { project } from "@/data/project";
import { centre, put } from "@/lib/geometry";
import { go, useRoute } from "@/lib/route";
import { useApp } from "@/lib/store";
import { U, yOf } from "./shared";

type Spot = { at: [number, number, number]; opened: boolean; spread: boolean; w: number; h: number; dy: number; x: number; y: number; tx: number; ty: number; on: boolean };
const live = new Map<HTMLElement, Spot>();
/** labels stay clear of the panel at the side or bottom; `aside` hangs them left and right of the tower on narrow screens */
const edge = { left: 0, bottom: 34, aside: false };

/** A normal HTML label that follows a point in the scene. Labels you can tap also move apart when they would overlap. */
function Pin({ at: [x, y, z], opened = false, touch = false, children }: { at: [number, number, number]; opened?: boolean; touch?: boolean; children: React.ReactNode }) {
  const ref = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    live.set(el, { at: [x, y, z], opened, spread: touch, w: 0, h: 0, dy: 0, x: 0, y: 0, tx: 0, ty: 0, on: false });
    return () => { live.delete(el); };
  }, [x, y, z, opened, touch]);
  return (
    <div ref={ref} className="absolute left-0 top-0 opacity-0 transition-opacity duration-300 will-change-transform" style={{ pointerEvents: touch ? "auto" : "none" }}>
      {touch && <i className="stem" />}{children}
    </div>
  );
}

/** Runs inside the canvas and moves every label once per frame. */
export function PinDriver() {
  const { camera, size } = useThree();
  const v = useMemo(() => new Vector3(), []), m = useMemo(() => new Matrix4(), []);
  useFrame((_, dt) => {
    if (!live.size) return;
    camera.updateMatrixWorld();
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const group: Spot[] = [];
    live.forEach((s, el) => {
      v.set(...s.at).applyMatrix4(m);
      if (!s.w) { s.w = el.offsetWidth; s.h = el.offsetHeight; }
      s.x = (v.x * 0.5 + 0.5) * size.width; s.y = s.ty = (0.5 - v.y * 0.5) * size.height; s.tx = s.x;
      s.on = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15 && s.x - s.w / 2 > edge.left && s.y < size.height - edge.bottom + 90 && (!s.opened || U.uOpen.value > 0.75);
      if (s.on && s.spread) group.push(s);
    });
    group.sort((p, q) => p.y - q.y);
    if (edge.aside && group.length) {
      const mid = size.width / 2;
      for (const s of group) s.tx = Math.min(Math.max(s.x + (s.x < mid ? -1 : 1) * (s.w / 2 - 12), s.w / 2 + 10), size.width - s.w / 2 - 10);
    }
    for (let k = 0; k < 24; k++) {
      for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        const p = group[i], q = group[j], gap = (p.h + q.h) / 2 + 6 - (q.ty - p.ty);
        if (gap > 0 && Math.abs(p.tx - q.tx) < (p.w + q.w) / 2 + 6) { p.ty -= gap / 2; q.ty += gap / 2; }
      }
      for (const p of group) if (p.y > 0 && p.y < size.height) p.ty = Math.min(Math.max(p.ty, edge.aside ? 128 : 40), size.height - edge.bottom);
    }
    const f = 1 - Math.exp(-dt * 8);
    live.forEach((s, el) => {
      el.style.opacity = s.on ? "1" : "0"; el.style.visibility = s.on ? "visible" : "hidden";
      if (!s.on) return;
      s.dy += (s.ty - s.y - s.dy) * f;
      el.style.transform = `translate(-50%, -50%) translate(${s.tx.toFixed(1)}px, ${(s.y + s.dy).toFixed(1)}px)`;
      if (s.spread) { const st = (el.firstChild as HTMLElement).style, l = Math.abs(s.dy); st.left = `calc(50% + ${(s.x - s.tx - 1).toFixed(1)}px)`; st.height = `${l.toFixed(1)}px`; st.top = `calc(50% - ${Math.max(s.dy, 0).toFixed(1)}px)`; st.opacity = l > s.h * 0.62 ? "1" : "0"; }
    });
  });
  return null;
}

/** All labels of the current screen, in one layer between the scene and the panels. */
export function Pins() {
  const route = useRoute(), started = useApp((s) => s.started), mode = useApp((s) => s.mode), hover = useApp((s) => s.hoverHome), room = useApp((s) => s.room), dest = useApp((s) => s.dest), set = useApp((s) => s.set);
  const wide = useApp((s) => s.wide), aerial = useApp((s) => s.mapView === "aerial"), group = useApp((s) => s.group);
  useEffect(() => {
    const list = route.section === "location" || (route.section === "amenities" && !route.item);
    edge.left = wide && list ? 455 : 0; edge.aside = !wide && route.section === "amenities"; edge.bottom = !wide && list ? window.innerHeight * 0.36 + 150 : 34;
  }, [wide, route]);
  if (!started) return null;
  const list = (route.section === "residences" && route.floor && mode === "inside" && floorAt(route.floor)?.homes) || [], y = yOf(route.floor ?? 1), chosen = list.find((h) => h.id === route.home);
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {!chosen && list.map((h) => {
        const b = plans[h.plan].box, p = put(h.plan === "corner" ? [28, 12] : [(b[0] + b[2]) / 2, 17], h.place);
        return <Pin key={h.id} at={[p[0], y + 2.4, -p[1]]} opened><div className="tag" data-status={h.status} data-hot={h.id === hover || undefined}><b>{h.id}</b><span>{h.bhk} BHK</span><i>{statusText[h.status]}</i></div></Pin>;
      })}
      {chosen && plans[chosen.plan].rooms.filter((r) => r.name && (r.kind !== "utility" || chosen.plan === "corner")).map((r) => {
        const p = put(centre(r), chosen.place);
        return (
          <Pin key={`${chosen.id}${r.id}`} at={[p[0], y + 1.9, -p[1]]} opened touch={!!r.image}>
            {r.image ? <button className="spot spot-room" data-on={room === r.id || undefined} onClick={() => set({ room: r.id })}>{r.name}</button> : <span className="roomname">{r.name}</span>}
          </Pin>
        );
      })}
      {route.section === "amenities" && !route.item && amenities.map((a) => <Pin key={a.id} at={a.at} touch><button className="spot" onClick={() => go(`/amenities/${a.id}`)}>{a.name}</button></Pin>)}
      {route.section === "location" && aerial && (
        <>
          {destinations.filter((d) => (dest ? d.id === dest : d.group === group)).map((d) => {
            const r = routeOf(d.id);
            return <Pin key={d.id} at={[r.at[0], 40, r.at[1]]} touch><button className="pin" data-on={d.id === dest || undefined} onClick={() => set({ dest: d.id === dest ? null : d.id })}>{d.name}{d.id === dest && <b>{Math.max(1, Math.round(r.min))} min</b>}</button></Pin>;
          })}
          <Pin at={[0, 176, 0]}><div className="pin pin-home">{project.name}</div></Pin>
        </>
      )}
    </div>
  );
}
