"use client";
import gsap from "gsap";
import { useRef } from "react";
import { HOURS, clock } from "@/lib/light";
import { useApp } from "@/lib/store";
import { Icon } from "./Icon";

const [A, Z] = HOURS;
const presets: [string, number][] = [["Day", 14], ["Sunset", 17.75], ["Night", 20.4]];
/** track position in percent for an hour: the evening gets most of the room, because that is where the light changes */
const stops: [number, number][] = [[A, 0], [14, 20], [17.75, 52], [20.4, 86], [Z, 100]];
const between = (v: number, from: 0 | 1) => {
  const to = from ? 0 : 1; let i = 0;
  while (i < stops.length - 2 && v > stops[i + 1][from]) i++;
  const a = stops[i], b = stops[i + 1], t = Math.min(Math.max((v - a[from]) / (b[from] - a[from]), 0), 1);
  return a[to] + (b[to] - a[to]) * t;
};

const glide = (h: number) => { const o = { h: useApp.getState().hour }; gsap.to(o, { h, duration: 1.8, ease: "sine.inOut", onUpdate: () => useApp.getState().set({ hour: o.h }) }); };

/** One button for small screens: day, sunset, night, and round again. */
export function SunButton() {
  const hour = useApp((s) => s.hour), i = hour < 16 ? 1 : hour < 19 ? 2 : 0, next = presets[i];
  return <button className="round" onClick={() => glide(next[1])} aria-label={`Show ${next[0].toLowerCase()}`}><Icon name={i === 0 ? "sun" : i === 1 ? "dusk" : "moon"} /></button>;
}

/** Drag the sun to change the hour everywhere: the tower, the city and the views. */
export function SunDial() {
  const hour = useApp((s) => s.hour), set = useApp((s) => s.set), track = useRef<HTMLDivElement>(null);
  const x = between(hour, 0), dark = hour > 18.7;
  const drag = (e: React.PointerEvent) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = track.current!.getBoundingClientRect();
    set({ hour: between(Math.min(Math.max(((e.clientX - r.left) / r.width) * 100, 0), 100), 1) });
  };
  return (
    <div className="panel w-[272px] px-7 pb-1 pt-2">
      <div
        className="relative h-11 cursor-ew-resize touch-none" role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={A} aria-valuemax={Z} aria-valuenow={Math.round(hour * 10) / 10} aria-valuetext={clock(hour)}
        onPointerDown={drag} onPointerMove={drag}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 0.5 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -0.5 : 0; if (d) { e.preventDefault(); set({ hour: Math.min(Math.max(hour + d, A), Z) }); } }}
      >
        <div ref={track} className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full" style={{ background: "linear-gradient(90deg, #f0b98a 0%, #9cc3d8 16%, #8db9d2 32%, #f2b877 50%, #d98a6d 60%, #42568a 76%, #14233f 100%)" }} />
        <div className="absolute top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-[0_2px_10px_rgb(16_38_46/.35)]" style={{ left: `${x}%`, background: dark ? "#2a3c66" : "#e0a43a" }} />
      </div>
      <div className="relative h-11 text-[15px] font-medium">
        {presets.map(([n, h]) => <button key={n} className="absolute top-0 min-h-11 -translate-x-1/2 px-2" style={{ left: `${between(h, 0)}%` }} onClick={() => glide(h)}>{n}</button>)}
      </div>
    </div>
  );
}
