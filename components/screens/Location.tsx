"use client";
import type { CSSProperties } from "react";
import { attribution, destinations, groups, routeOf } from "@/data/location";
import { useApp } from "@/lib/store";

export function Location() {
  const dest = useApp((s) => s.dest), group = useApp((s) => s.group), view = useApp((s) => s.mapView), set = useApp((s) => s.set);
  return (
    <>
      <aside className="panel slide scroll absolute left-[var(--gap)] top-[calc(var(--gap)+76px)] z-10 max-h-[calc(100dvh-var(--gap)*3-var(--bar)-76px)] w-[min(400px,calc(100vw-2*var(--gap)))] p-6 portrait:right-[var(--gap)] portrait:top-auto portrait:bottom-[calc(var(--gap)*2+var(--bar))] portrait:max-h-[36dvh] portrait:w-auto" style={{ "--from": "-40px" } as CSSProperties}>
        <h1 className="title">Around the tower</h1>
        <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Kind of place">
          {groups.map((g) => <button key={g} className="choice text-[15px]" aria-pressed={g === group} onClick={() => set({ group: g, dest: null })}>{g}</button>)}
        </div>
        <ul className="rows mt-4">
          {destinations.filter((d) => d.group === group).map((d) => {
            const r = routeOf(d.id), on = d.id === dest;
            return (
              <li key={d.id}>
                <button className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2 font-medium" aria-pressed={on} onClick={() => set({ dest: on ? null : d.id })}>
                  <span className="flex items-center gap-3"><i className="h-8 w-1.5 shrink-0 rounded-full transition-colors" style={{ background: on ? "#d6ae82" : "var(--press)" }} />{d.name}</span>
                  <span className="whitespace-nowrap text-right"><b className="font-semibold">{Math.max(1, Math.round(r.min))} min</b><span className="block text-[0.85em] text-soft">{r.km} km</span></span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[15px] text-soft">Tap a place to see the way there. Times are estimates by car.</p>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-[18px] bg-[var(--raise)] p-1" role="group" aria-label="View">
          {(["map", "aerial"] as const).map((v) => <button key={v} className="swap" aria-pressed={v === view} onClick={() => set({ mapView: v })}>{v === "map" ? "Street map" : "From the air"}</button>)}
        </div>
      </aside>
      <p className="absolute bottom-3 right-4 z-10 portrait:bottom-auto portrait:right-[var(--gap)] portrait:top-[calc(var(--gap)+62px)] md:portrait:top-[calc(var(--gap)+112px)] rounded-lg bg-panel px-3 py-1 text-[13px]"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{attribution}</a></p>
    </>
  );
}
