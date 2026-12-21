"use client";
import { useMemo, useState } from "react";
import { floorAt, homes, matches, noFilter, type Filter } from "@/data/inventory";
import { go } from "@/lib/route";
import { useApp } from "@/lib/store";
import { Lift } from "../ui/Lift";

function Choice<K extends keyof Filter>({ label, k, options }: { label: string; k: K; options: [Filter[K], string][] }) {
  const v = useApp((s) => s.filter[k]), setFilter = useApp((s) => s.setFilter);
  return (
    <fieldset className="mt-4"><legend className="mb-1.5 text-soft">{label}</legend>
      <div className="flex gap-1.5">{options.map(([o, n]) => <button key={n} className="choice flex-1 !px-1.5" aria-pressed={v === o} onClick={() => setFilter({ [k]: o } as Partial<Filter>)}>{n}</button>)}</div>
    </fieldset>
  );
}

export function Residences() {
  const filter = useApp((s) => s.filter), hover = useApp((s) => s.hoverFloor), set = useApp((s) => s.set), reset = useApp((s) => s.resetFilter);
  const found = useMemo(() => homes.filter((h) => matches(h, filter)), [filter]);
  const counts = useMemo(() => { const m = new Map<number, number>(); found.forEach((h) => m.set(h.floor, (m.get(h.floor) ?? 0) + 1)); return m; }, [found]);
  const [more, setMore] = useState(false);
  const f = hover ? floorAt(hover) : undefined, n = hover ? counts.get(hover) ?? 0 : 0;
  const changed = JSON.stringify(filter) !== JSON.stringify(noFilter);
  const best = useMemo(() => [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, 4), [counts]);
  return (
    <section className="pointer-events-none absolute inset-0 z-10">
      <aside className="panel slide scroll pointer-events-auto absolute left-[var(--gap)] top-[calc(var(--gap)+76px)] max-h-[calc(100dvh-var(--gap)*3-var(--bar)-76px)] w-[min(380px,calc(100vw-2*var(--gap)))] p-6 max-sm:p-4" style={{ "--from": "-40px" } as React.CSSProperties}>
        <h1 className="title" aria-live="polite">{found.length ? `${found.length} ${found.length === 1 ? "home" : "homes"} on ${counts.size} ${counts.size === 1 ? "floor" : "floors"}` : "No homes match"}</h1>
        <p className="mt-2 text-soft">{found.length ? "Tap a lit floor on the tower, or slide along the lift." : "Try another side or height, or clear the filters."}</p>
        <Choice label="Bedrooms" k="bhk" options={[[0, "Any"], [2, "2"], [3, "3"], [4, "4"]]} />
        <button className="mt-3 min-h-11 font-semibold underline decoration-brass decoration-2 underline-offset-4 sm:hidden" onClick={() => setMore(!more)}>{more ? "Fewer filters" : "More filters"}</button>
        <div className={more ? "" : "max-sm:hidden"}>
        <Choice label="Faces" k="side" options={[["", "Any"], ["North", "North"], ["East", "East"], ["South", "South"], ["West", "West"]]} />
        <Choice label="Height" k="band" options={[["", "Any"], ["low", "3–13"], ["mid", "14–23"], ["high", "24–33"]]} />
        <Choice label="Show" k="open" options={[[true, "Available"], [false, "All homes"]]} />
        <div className="mt-4">
          {found.length > 0 && <div><p className="mb-1.5 text-soft">Most choice</p><div className="flex flex-wrap gap-1.5">{best.map(([fl, c]) => <button key={fl} className="choice" onPointerEnter={() => set({ hoverFloor: fl })} onPointerLeave={() => set({ hoverFloor: null })} onClick={() => { set({ hoverFloor: null }); go(`/residences/${fl}`); }}>Floor {fl}: {c}</button>)}</div></div>}
          {changed && <button className="mt-4 min-h-11 font-semibold underline decoration-brass decoration-2 underline-offset-4" onClick={reset}>Clear filters</button>}
        </div>
        </div>
      </aside>
      <div className="absolute bottom-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+146px)] flex items-end gap-4 portrait:bottom-[calc(var(--gap)*2+var(--bar))] max-sm:top-auto max-sm:h-[42dvh]" style={{ display: more ? "none" : undefined }}>
        <div aria-live="polite">
          {f && <div className="panel fade min-w-[13vw] px-7 pb-5 pt-6">
            <p className="text-[clamp(18px,1.4vw,28px)] font-medium">Floor</p>
            <div className="numeral mt-3 text-[clamp(96px,10vw,210px)]">{f.level}</div>
            <p className="mt-5 whitespace-nowrap font-semibold">{f.use === "homes" ? (n ? `${n} ${n === 1 ? "home matches" : "homes match"}` : "Nothing here matches") : f.name}</p>
          </div>}
        </div>
        <div className="panel pointer-events-auto flex h-full w-[var(--lift)] p-2.5 max-sm:p-2"><Lift className="min-w-0 flex-1" zoom={false} steps={false} counts={counts} value={hover} say={() => ""} onHover={(v) => set({ hoverFloor: v })} onPick={(v) => { set({ hoverFloor: null }); go(`/residences/${v}`); }} /></div>
      </div>
    </section>
  );
}
