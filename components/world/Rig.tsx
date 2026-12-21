"use client";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { amenities } from "@/data/amenities";
import { homeById } from "@/data/inventory";
import { destinations, routeOf } from "@/data/location";
import { plans } from "@/data/plans";
import { put } from "@/lib/geometry";
import { useRoute, type Route } from "@/lib/route";
import { useApp } from "@/lib/store";
import { U, yOf } from "./shared";

/** Orbit shot: target, distance, azimuth and polar angle in degrees, and how far to slide the subject across the screen. */
type Shot = { x: number; y: number; z: number; r: number; az: number; pol: number; ox: number; oy: number; /** enlarges the picture without moving the camera, so finished photos still fit */ mag?: number };
type Limits = { pol: [number, number]; zoom: [number, number]; /** slow turn when nobody touches it, degrees a second */ idle?: number; /** a finished photo waits at this shot */ rest?: boolean };
/** the finished photos are 21:9; they cover any upright-to-wide landscape screen up to that */
const WIDEST = 7 / 3 + 0.01;

function shotFor(rt: Route, s: { started: boolean; dest: string | null; sidebar: boolean }, wide: boolean, phone: boolean, photo: boolean): [Shot, Limits, number] {
  const side = wide ? 1 : 0;
  if (!s.started) return [{ x: 0, y: 80, z: 0, r: 500, az: -74, pol: 84.5, ox: 0.2 * side, oy: 0 }, { pol: [76, 88], zoom: [1, 1] }, 0];
  if (rt.section === "residences") {
    if (rt.floor) {
      const y = yOf(rt.floor), h = homeById(rt.home), ox = (s.sidebar ? -0.17 : -0.03) * side, up = wide ? 0.02 : s.sidebar ? 0.19 : 0.04;
      if (h) {
        const b = plans[h.plan].box, c = put([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], h.place), big = h.plan === "corner";
        const out = (Math.atan2(big ? h.place.sx * 0.55 : 0.12 * h.place.sx, -h.place.sy) * 180) / Math.PI;
        return [{ x: c[0], y: y + 0.5, z: -c[1], r: big ? 52 : h.plan === "grand" ? 39 : 33, az: out, pol: 33, ox, oy: wide ? 0.045 : up, mag: wide ? (h.plan === "corner" ? 1.18 : 1.04) : 1 }, { pol: [8, 66], zoom: [0.5, 1.8] }, 1.5];
      }
      return [{ x: 0, y: y + 0.5, z: 0, r: wide ? 126 : phone ? 178 : 156, az: wide ? -24 : -14, pol: 38, ox, oy: up }, { pol: [6, 78], zoom: [0.45, 1.9] }, 1.9];
    }
    return [{ x: 0, y: 82, z: 0, r: 372, az: -34, pol: 80, ox: wide ? 0.03 : 0.06, oy: 0 }, { pol: [40, 90], zoom: [0.45, 1.7] }, 1.7];
  }
  if (rt.section === "amenities") {
    const a = amenities.find((q) => q.id === rt.item);
    if (a) {
      const az = (Math.atan2(a.at[0] * 0.8, a.at[2] * 1.4) * 180) / Math.PI;
      return [{ x: a.at[0] * 0.5, y: a.at[1], z: a.at[2] * 0.5, r: 120, az, pol: a.at[1] > 100 ? 68 : 80, ox: 0, oy: 0 }, { pol: [40, 90], zoom: [0.6, 1.6] }, 1.5];
    }
    return [{ x: 0, y: 77, z: 0, r: wide ? 405 : 540, az: 22, pol: 81, ox: 0.16 * side, oy: wide ? 0 : 0.17 }, { pol: [45, 90], zoom: [0.5, 1.6], rest: photo }, 1.7];
  }
  if (rt.section === "location") {
    const d = destinations.find((q) => q.id === s.dest);
    if (d) {
      const r = routeOf(d.id), xs = r.pts.map((p) => p[0]).concat(0, r.at[0]), zs = r.pts.map((p) => p[1]).concat(0, r.at[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      return [{ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, r: Math.max((x1 - x0) * 2.5, (z1 - z0) * 2.6, 900), az: 0, pol: 40, ox: 0.14 * side, oy: wide ? 0 : 0.17 }, { pol: [5, 72], zoom: [0.35, 1.6] }, 1.8];
    }
    return [{ x: -120, y: 0, z: 60, r: 2700, az: 0, pol: 44, ox: 0.14 * side, oy: wide ? 0 : 0.17 }, { pol: [5, 74], zoom: [0.25, 1.5] }, 2.4];
  }
  if (rt.section === "home") return [{ x: 0, y: 84, z: 0, r: 400, az: -40, pol: 84, ox: 0.15 * side, oy: wide ? 0 : 0.13 }, { pol: [35, 91], zoom: [0.4, 2.2], idle: photo ? 0 : 1.6, rest: photo }, 2];
  return [{ x: 0, y: 90, z: 0, r: 520, az: -62, pol: 78, ox: 0, oy: 0 }, { pol: [70, 85], zoom: [1, 1], idle: 0.8 }, 2];
}

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

export function Rig() {
  const route = useRoute();
  const started = useApp((s) => s.started), dest = useApp((s) => s.dest), sidebar = useApp((s) => s.sidebar), tour = useApp((s) => s.tour);
  const { camera, gl, size, get } = useThree();
  const wide = size.width > 900 && size.width > size.height * 1.05;
  const phone = size.width < 520, photo = wide && size.width / size.height <= WIDEST;
  const [shot, limits, secs] = useMemo(() => shotFor(route, { started, dest, sidebar }, wide, phone, photo), [route, started, dest, sidebar, wide, phone, photo]);
  useEffect(() => { useApp.getState().set({ wide }); }, [wide]);
  const base = useRef<Shot | null>(null);
  const user = useRef({ az: 0, pol: 0, zoom: 1, gaz: 0, gpol: 0, gzoom: 1, touched: 0 });
  const lim = useRef(limits);
  useEffect(() => { if (process.env.NODE_ENV !== "production") Object.assign(window, { rig: base, look: user, three: get }); }, [get]);
  const first = useRef(true), moving = useRef(false), rested = useRef(false), held = useRef(false), home = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    lim.current = limits;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!base.current) { base.current = { mag: 1, ...shot }; first.current = !started; return; }
    const b = base.current, u = user.current;
    // carry the visitor's own rotation into the move, then take the short way round
    b.az += u.az; u.az = u.gaz = 0;
    const to = { mag: 1, ...shot }; to.az = b.az + ((((shot.az - b.az) % 360) + 540) % 360) - 180;
    const opening = first.current && started; first.current = first.current && !started;
    moving.current = true; home.current?.kill(); home.current = null;
    const t = gsap.to(b, { ...to, duration: reduce ? 0 : opening ? 5.5 : secs, ease: opening ? "power2.inOut" : "power3.inOut", overwrite: true, onComplete: () => { moving.current = false; } });
    const t2 = gsap.to(u, { pol: 0, gpol: 0, zoom: 1, gzoom: 1, duration: reduce ? 0 : secs, ease: "power3.inOut", overwrite: true });
    return () => { t.kill(); t2.kill(); };
  }, [shot, limits, secs, started]);

  // floor opening
  useEffect(() => {
    const on = route.section === "residences" && !!route.floor;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (on) {
      const same = U.uCut.value === route.floor && U.uOpen.value > 0.5;
      if (same) return;
      const wasOpen = U.uOpen.value > 0.5;
      const tl = gsap.timeline();
      if (wasOpen) tl.to(U.uOpen, { value: 0, duration: reduce ? 0 : 0.55, ease: "power2.in" });
      tl.add(() => { U.uCut.value = route.floor!; });
      tl.to(U.uOpen, { value: 1, duration: reduce ? 0 : 1.15, ease: "power2.inOut" }, wasOpen ? ">" : 0.7);
      return () => { tl.kill(); };
    }
    const t = gsap.to(U.uOpen, { value: 0, duration: reduce ? 0 : 0.9, ease: "power2.inOut", onComplete: () => { U.uCut.value = 0; } });
    return () => { t.kill(); };
  }, [route.section, route.floor]);

  useEffect(() => {
    const el = gl.domElement, pts = new Map<number, [number, number]>();
    let pinch = 0;
    const u = user.current;
    // the moment someone takes hold, the live scene is back under their hand
    const wake = () => { u.touched = performance.now(); home.current?.kill(); home.current = null; if (rested.current) { rested.current = false; useApp.getState().set({ rest: false, still: false }); } };
    const down = (e: PointerEvent) => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; held.current = true; wake(); };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      u.touched = performance.now();
      if (pts.size === 1) { u.gaz -= dx * 0.22; u.gpol -= dy * 0.16; }
      else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) u.gzoom *= pinch / d; pinch = d; }
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; held.current = pts.size > 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); u.gzoom *= Math.exp(clamp(e.deltaY, -160, 160) * 0.0012); wake(); };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); el.removeEventListener("wheel", wheel); };
  }, [gl]);

  const v = useMemo(() => new Vector3(), []);
  const said = useRef(0);
  useFrame((_, dt) => {
    const b = base.current; if (!b) return;
    const u = user.current, L = lim.current, k = 1 - Math.exp(-dt * 7);
    // (while a move is under way its own path may lie outside the limits of the view it is heading for)
    u.gpol = clamp(u.gpol, Math.min(L.pol[0] - b.pol, 0), Math.max(L.pol[1] - b.pol, 0)); u.gzoom = clamp(u.gzoom, L.zoom[0], L.zoom[1]);
    const now = performance.now(), quiet = held.current ? 0 : now - u.touched, off = Math.max(Math.abs(u.az), Math.abs(u.gaz), Math.abs(u.pol), Math.abs(u.gpol), Math.abs(u.zoom - 1) * 90, Math.abs(u.gzoom - 1) * 90);
    if (tour) { u.gaz += dt * 6.4; u.touched = now; }
    else if (L.idle && quiet > 5000) u.gaz += dt * L.idle;
    // left alone for a while, the view goes back to where its finished photo was taken
    else if (L.rest && quiet > 14000 && off > 0.02 && !home.current && !moving.current) {
      const turn = ((((u.az + 180) % 360) + 360) % 360) - 180; u.gaz += turn - u.az; u.az = turn;
      home.current = gsap.to(u, { az: 0, gaz: 0, pol: 0, gpol: 0, zoom: 1, gzoom: 1, duration: 3.2, ease: "power2.inOut", onComplete: () => { home.current = null; } });
    }
    const still = !!L.rest && !tour && !moving.current && !home.current && off <= 0.02 && quiet > 700;
    if (still !== rested.current) { rested.current = still; useApp.getState().set(still ? { rest: true } : { rest: false, still: false }); }
    u.az += (u.gaz - u.az) * k; u.pol += (u.gpol - u.pol) * k; u.zoom += (u.gzoom - u.zoom) * k;
    const az = ((b.az + u.az) * Math.PI) / 180, pol = (clamp(b.pol + u.pol, 2, 91.5) * Math.PI) / 180;
    const cam = camera as PerspectiveCamera, narrow = size.width / size.height;
    const r = b.r * u.zoom * (narrow < 1 ? 1 + (1 - narrow) * (b.oy > 0.18 ? 1.5 : 1) : 1) * (b.ox < 0 && narrow < 1.75 ? 1 + (1.75 - narrow) * 0.55 : 1);
    v.set(b.x, b.y, b.z);
    cam.position.set(b.x + r * Math.sin(pol) * Math.sin(az), Math.max(b.y + r * Math.cos(pol), 3), b.z + r * Math.sin(pol) * Math.cos(az));
    cam.lookAt(v);
    U.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (gl.domElement.height || 1);
    const near = clamp(r * 0.02, 0.4, 30);
    if (Math.abs(near - cam.near) / cam.near > 0.1) cam.near = near;
    cam.zoom = b.mag ?? 1;
    cam.setViewOffset(size.width, size.height, -b.ox * size.width, b.oy * size.height, size.width, size.height);
    const head = ((((180 - (az * 180) / Math.PI) % 360) + 360) % 360);
    if (Math.abs(head - said.current) > 0.6) { said.current = head; document.documentElement.style.setProperty("--heading", `${-head}deg`); }
  });
  return null;
}
