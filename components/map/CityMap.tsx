"use client";
import { Map as MapGL, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { destinations, routeOf, type Destination } from "@/data/location";
import { project } from "@/data/project";
import { skyMix } from "@/lib/light";
import { all, geo, lineOf, streets } from "@/lib/streets";
import { useApp } from "@/lib/store";
import { inksAt, paints, styleFor, type Mix } from "./look";
import { towerLayer } from "./towerLayer";

setWorkerUrl("/assets/map/worker.mjs");
type Flag = { at: [number, number]; el: HTMLElement; lift: number; w: number; h: number };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The street map of the Location screen: real streets and buildings, our tower in 3D, and the way to each place along the roads. */
export default function CityMap({ shown }: { shown: boolean }) {
  const box = useRef<HTMLDivElement>(null), name = useRef<HTMLDivElement>(null), map = useRef<MapGL | null>(null), flags = useRef(new Map<string, Flag>());
  const [ready, setReady] = useState(false), [flat, setFlat] = useState(false), [turn, setTurn] = useState(0);
  const tower = useRef<ReturnType<typeof towerLayer> | null>(null);
  const group = useApp((s) => s.group), dest = useApp((s) => s.dest), wide = useApp((s) => s.wide), set = useApp((s) => s.set);
  const pins = destinations.filter((d) => (dest ? d.id === dest : d.group === group));

  /** keeps the names clear of each other: the nearest place has the shortest pole, the ones behind it stand higher */
  const place = useCallback(() => {
    const m = map.current; if (!m) return;
    const top = tower.current?.point(182), el = name.current, taken: [number, number, number, number][] = [];
    if (top && el) { el.style.transform = `translate(${top[0].toFixed(1)}px, ${top[1].toFixed(1)}px) translate(-50%, -100%)`; const w = el.offsetWidth / 2; taken.push([top[0] - w, top[1] - el.offsetHeight, top[0] + w, top[1]]); }
    const list = [...flags.current.values()].map((f) => ({ f, p: m.project(f.at) })).sort((a, b) => b.p.y - a.p.y);
    let busy = false;
    for (const { f, p } of list) {
      if (!f.w) { f.w = f.el.offsetWidth; f.h = f.el.offsetHeight; }
      let lift = 30;
      for (let k = 0; k < 12; k++) {
        const hit = taken.find((r) => p.x - f.w / 2 < r[2] + 6 && p.x + f.w / 2 > r[0] - 6 && p.y - lift - f.h < r[3] + 6 && p.y - lift > r[1] - 6);
        if (!hit) break;
        lift = p.y - hit[1] + 7;
      }
      if (Math.abs(lift - f.lift) > 0.5) { f.lift += (lift - f.lift) * 0.22; busy = true; }
      taken.push([p.x - f.w / 2, p.y - f.lift - f.h, p.x + f.w / 2, p.y - f.lift]);
      f.el.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - f.lift).toFixed(1)}px) translate(-50%, -100%)`; f.el.style.setProperty("--lift", `${f.lift.toFixed(1)}px`); f.el.style.opacity = "1";
    }
    if (busy) m.triggerRepaint();
  }, []);

  // draw the map once
  useEffect(() => {
    let off = false, m: MapGL | undefined, stop = () => {};
    const start = async () => {
      const data = await streets(); if (off || !box.current) return;
      let w = skyMix(useApp.getState().hour) as Mix;
      const mix = new Vector3(...w), solid = towerLayer(mix); tower.current = solid;
      const font = getComputedStyle(document.body).fontFamily.split(",")[0].replace(/["']/g, "").trim();
      m = new MapGL({
        container: box.current, style: styleFor(data, inksAt(w), font), center: geo(0, 0), zoom: 16.1, pitch: 60, bearing: -46, minZoom: 12.2, maxZoom: 18, maxPitch: 64, maxBounds: [geo(-6200, 6200), geo(6200, -6200)],
        attributionControl: false, canvasContextAttributes: { antialias: true }, pixelRatio: Math.min(window.devicePixelRatio || 1, 1.75), fadeDuration: 200, rollEnabled: false,
      });
      map.current = m;
      m.on("load", () => { m!.addLayer(solid, "way-ghost"); setReady(true); });
      m.on("render", place); m.on("rotate", () => setTurn(Math.round(m!.getBearing())));
      m.on("error", (e) => { if (process.env.NODE_ENV !== "production") console.error("map", e.error); });
      if (process.env.NODE_ENV !== "production") Object.assign(window, { cityMap: m });
      const air = (ink: string) => box.current?.parentElement?.style.setProperty("--air", ink);
      air(inksAt(w).land);
      const paint = (hour: number) => {
        const n = skyMix(hour) as Mix;
        if (Math.max(...n.map((v, i) => Math.abs(v - w[i]))) < 0.012 && !(n.some((v) => v === 1) && n.some((v, i) => v !== w[i]))) return;
        w = n; mix.set(...w); const c = inksAt(w);
        air(c.land);
        for (const [id, key, value] of paints(c)) m!.setPaintProperty(id, key as never, value as never);
        light();
      };
      const light = () => m!.setLight({ anchor: "map", color: inksAt(w).sun, intensity: 0.42 * w[0] + 0.5 * w[1] + 0.3 * w[2], position: [1.4, 215 * w[0] + 262 * w[1] + 200 * w[2], 38 * w[0] + 62 * w[1] + 40 * w[2]] });
      m.once("style.load", light);
      stop = useApp.subscribe((s, p) => { if (s.hour !== p.hour && m!.isStyleLoaded() !== undefined) paint(s.hour); });
    };
    // without the map data the view from the air still works
    start().catch(() => { if (!off) useApp.getState().set({ mapView: "aerial" }); });
    return () => { off = true; stop(); map.current = null; m?.remove(); };
  }, [place]);
  useEffect(() => { set({ mapReady: ready }); return () => set({ mapReady: false }); }, [ready, set]);

  // frame the chosen way, or all places of the group
  const fit = useCallback((ms: number, level = flat) => {
    const m = map.current; if (!m) return;
    const s = useApp.getState(), at = s.dest ? routeOf(s.dest as Destination["id"]).pts : [[0, 0], ...destinations.filter((d) => d.group === s.group).map((d) => routeOf(d.id).at)];
    const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), { clientWidth: W, clientHeight: H } = m.getCanvas();
    const padding = s.wide ? { left: Math.min(555, W * 0.52), right: 180, top: 190, bottom: 130 } : { left: 90, right: W < 700 ? 80 : 170, top: 170, bottom: Math.min(H * 0.36 + 150, H * 0.55) };
    m.fitBounds([geo(Math.min(...xs), Math.max(...ys)), geo(Math.max(...xs), Math.min(...ys))], { padding, absolutePadding: true, linear: true, maxZoom: 16.3, pitch: level ? 0 : 54, bearing: level ? 0 : -16, duration: calm() ? 0 : ms, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) });
  }, [flat]);
  useEffect(() => { if (ready && shown) { map.current?.resize(); fit(dest ? 1500 : 2200); } }, [ready, shown, dest, group, wide]); // eslint-disable-line react-hooks/exhaustive-deps

  // a station that has a pin does not need its name twice
  const pinned = group === "Travel";
  useEffect(() => { if (ready) map.current?.setFilter("places", ["in", ["get", "k"], ["literal", pinned ? [0] : [0, 2]]]); }, [ready, pinned]);

  // the way draws itself from the door to the place
  useEffect(() => {
    const m = map.current; if (!ready || !m) return;
    const src = m.getSource("way") as GeoJSONSource, c = inksAt(skyMix(useApp.getState().hour) as Mix);
    if (!dest) { src.setData(all([])); return; }
    src.setData(all([lineOf(routeOf(dest as Destination["id"]).pts)]));
    const none = "rgba(0,0,0,0)", colour = { "way-case": c.case, way: c.route, "way-ghost": c.route };
    const upTo = (t: number) => { for (const [id, ink] of Object.entries(colour)) m.setPaintProperty(id, "line-gradient", ["step", ["line-progress"], ink, Math.max(Math.min(t, 0.9999), 0.0001), t >= 1 ? ink : none]); };
    let raf = 0; const t0 = performance.now() + (calm() ? -1e4 : 700);
    const step = (now: number) => { const t = Math.min(Math.max((now - t0) / 1500, 0), 1); upTo(1 - (1 - t) ** 3); if (t < 1) raf = requestAnimationFrame(step); };
    upTo(0); raf = requestAnimationFrame(step);
    const undo = useApp.subscribe((s, p) => { if (s.hour === p.hour) return; const n = inksAt(skyMix(s.hour) as Mix); Object.assign(colour, { "way-case": n.case, way: n.route, "way-ghost": n.route }); if (performance.now() - t0 > 1500) upTo(1); });
    return () => { cancelAnimationFrame(raf); undo(); };
  }, [dest, ready]);

  const hold = (d: Destination) => (el: HTMLElement | null) => { if (!el) return; const r = routeOf(d.id); flags.current.set(d.id, { at: geo(r.at[0], r.at[1]), el, lift: 30, w: 0, h: 0 }); map.current?.triggerRepaint(); return () => { flags.current.delete(d.id); }; };
  const act = (what: "in" | "out" | "tilt") => {
    const m = map.current; if (!m) return;
    if (what !== "tilt") { m.zoomTo(m.getZoom() + (what === "in" ? 0.8 : -0.8), { duration: 450 }); return; }
    setFlat(!flat); m.easeTo({ pitch: flat ? 54 : 0, bearing: flat ? -16 : 0, duration: calm() ? 0 : 900 });
  };
  return (
    <div className="citymap" data-on={(shown && ready) || undefined} aria-hidden={!shown}>
      <div ref={box} className="absolute inset-0" />
      <div className="citymap-air" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div ref={name} className="absolute left-0 top-0"><div className="pin pin-home">{project.name}</div></div>
        {pins.map((d) => (
          <div key={d.id + (dest ?? "")} ref={hold(d)} className="flag">
            <button className="pin pointer-events-auto" data-on={d.id === dest || undefined} tabIndex={shown ? 0 : -1} onClick={() => set({ dest: d.id === dest ? null : d.id })}>{d.name}{d.id === dest && <b>{Math.max(1, Math.round(routeOf(d.id).min))} min</b>}</button>
          </div>
        ))}
      </div>
      {shown && (
        <div className="citymap-tools" role="group" aria-label="Map controls">
          <div className="panel flex flex-col overflow-hidden !rounded-[28px] max-sm:portrait:hidden">
            <button className="tool" aria-label="Zoom in" onClick={() => act("in")}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" /></svg></button>
            <button className="tool" aria-label="Zoom out" onClick={() => act("out")}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M5 12h14" /></svg></button>
          </div>
          <button className="round text-[17px] font-semibold !flex items-center justify-center" aria-label={flat ? "Tilt the map" : "Look straight down"} onClick={() => act("tilt")}>{flat ? "3D" : "2D"}</button>
          <button className="round" aria-label="Back to the tower" onClick={() => fit(1200)}><svg width="26" height="26" viewBox="0 0 26 26" style={{ transform: `rotate(${-turn}deg)` }} aria-hidden><path d="M13 3l4.6 10H8.4z" fill="#e0a43a" /><path d="M13 23l4.6-10H8.4z" fill="currentColor" opacity="0.45" /></svg></button>
        </div>
      )}
    </div>
  );
}
