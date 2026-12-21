"use client";
import type { CSSProperties } from "react";
import { homeById, statusText, type Home } from "@/data/inventory";
import { go } from "@/lib/route";
import { useApp } from "@/lib/store";
import { PlanSvg } from "../PlanSvg";
import { Icon } from "../ui/Icon";

export function Shortlist() {
  const ids = useApp((s) => s.shortlist), toggle = useApp((s) => s.toggleSaved), set = useApp((s) => s.set);
  const list = ids.map((i) => homeById(i)).filter((h): h is Home => !!h);
  return (
    <section className="slide panel sheet scroll absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+76px)] z-10 p-[clamp(20px,3vw,52px)]" style={{ "--from": "0px" } as CSSProperties}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(34px,4vw,72px)]">{list.length ? "Your shortlist" : "Nothing saved yet"}</h1>
        {list.length > 0 && <button className="btn btn-flat" onClick={() => set({ shortlist: [] })}>Clear for a new buyer</button>}
      </div>
      {!list.length && (
        <>
          <p className="mt-5 max-w-[34em] text-[1.1em]">Open a home and tap “Save to shortlist”. Saved homes sit here side by side so they are easy to compare.</p>
          <button className="btn btn-main mt-7" onClick={() => go("/residences")}>Choose a floor</button>
        </>
      )}
      <ul className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((h) => (
          <li key={h.id}>
            <button className="block w-full overflow-hidden rounded-2xl bg-[#f4eee2]" onClick={() => go(`/residences/${h.floor}/${h.id}`)} aria-label={`Open home ${h.id}`}>
              <PlanSvg home={h} detail={false} className="h-[min(34vh,380px)] w-full p-3" />
            </button>
            <div className="mt-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[1.6em]">{h.id}</h2>
                <p className="mt-1.5">{h.bhk} BHK on floor {h.floor}</p>
                <p className="text-soft">{h.area.toLocaleString("en-IN")} sq ft, faces {h.facing.toLowerCase()}. {statusText[h.status]}</p>
              </div>
              <button className="round !bg-[var(--raise)]" onClick={() => toggle(h.id)} aria-label={`Remove home ${h.id}`}><Icon name="close" /></button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
