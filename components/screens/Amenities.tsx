"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { amenities } from "@/data/amenities";
import { project } from "@/data/project";
import { go } from "@/lib/route";
import { Icon } from "../ui/Icon";

const levels = [...new Set(amenities.map((x) => x.level))];

export function Amenities({ item }: { item?: string }) {
  const i = amenities.findIndex((a) => a.id === item), a = amenities[i];
  if (!a)
    return (
      <aside className="panel slide scroll absolute left-[var(--gap)] top-[calc(var(--gap)+76px)] z-10 max-h-[calc(100dvh-var(--gap)*3-var(--bar)-76px)] w-[min(420px,calc(100vw-2*var(--gap)))] p-6 portrait:top-auto portrait:bottom-[calc(var(--gap)*2+var(--bar))] portrait:max-h-[36dvh] portrait:w-auto portrait:right-[var(--gap)]" style={{ "--from": "-40px" } as CSSProperties}>
        <h1 className="title">Shared spaces</h1>
        <p className="mt-3 text-soft">Two club floors above the lobby and one deck at the top. Tap a marker or a name.</p>
        {levels.map((l) => (
          <div key={l} className="mt-5">
            <h2 className="group-name">{l}</h2>
            <ul className="rows">
              {amenities.filter((x) => x.level === l).map((x) => (
                <li key={x.id}>
                  <button className="flex min-h-[72px] w-full items-center gap-4 py-2 font-semibold" onClick={() => go(`/amenities/${x.id}`)}>
                    <img src={`/assets/images/${x.image}-s.webp`} alt="" className="h-14 w-24 rounded-xl object-cover" />{x.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
    );
  const step = (n: number) => go(`/amenities/${amenities[(i + n + amenities.length) % amenities.length].id}`);
  return (
    <section className="absolute inset-0 z-10 text-white">
      <div className="fade absolute inset-0 bg-ink" style={{ animationDelay: "0.9s", animationDuration: "0.9s" }} key={a.id}>
        <img src={`/assets/images/${a.image}-s.webp`} alt="" className="absolute inset-0 h-full w-full object-cover blur-md" />
        <img src={`/assets/images/${a.image}.webp`} alt={`${a.name}, artist's impression`} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
      </div>
      <div className="fade absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] right-[var(--gap)] flex flex-wrap items-end justify-between gap-6" style={{ animationDelay: "1.2s" }}>
        <div className="max-w-[36em]">
          <h1 className="text-[clamp(40px,5.2vw,96px)]">{a.name}</h1>
          <p className="mt-4 text-[1.15em]">{a.text}</p>
          <p className="mt-3 text-[0.88em] opacity-85">{a.level}. {project.imageNote}.</p>
        </div>
        <div className="flex gap-3 text-fg">
          <button className="round" onClick={() => step(-1)} aria-label="Previous space"><Icon name="left" /></button>
          <button className="round" onClick={() => step(1)} aria-label="Next space"><Icon name="right" /></button>
          <button className="round" onClick={() => go("/amenities")} aria-label="Back to the tower"><Icon name="close" /></button>
        </div>
      </div>
    </section>
  );
}