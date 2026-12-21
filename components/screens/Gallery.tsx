"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { shots, type Shot } from "@/data/media";
import { project } from "@/data/project";
import { Icon } from "../ui/Icon";

type Group = "All" | Shot["group"];
const groups: Group[] = ["All", ...new Set(shots.map((s) => s.group))];

export function Gallery() {
  const [group, setGroup] = useState<Group>("All"), [i, setI] = useState(0);
  const list = shots.filter((s) => group === "All" || s.group === group), s = list[i % list.length], n = list.length;
  const strip = useRef<HTMLDivElement>(null), start = useRef(0);
  const step = (d: number) => setI((v) => (v + d + n) % n);
  useEffect(() => { strip.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); }, [i, group]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI((v) => (v + 1) % n); if (e.key === "ArrowLeft") setI((v) => (v - 1 + n) % n); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [n]);
  return (
    <section className="absolute inset-0 z-10 bg-ink text-white">
      <div className="absolute inset-0 touch-pan-y" onPointerDown={(e) => { start.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - start.current; if (Math.abs(d) > 60) step(d > 0 ? -1 : 1); }}>
        {s.video ? (
          <video key={s.id} src={s.videoSmall && window.innerWidth < 900 ? s.videoSmall : s.video} poster={s.src} className="fade h-full w-full object-cover" autoPlay muted loop playsInline />
        ) : (
          <>
            <img key={`${s.id}-s`} src={s.thumb} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
            <img key={s.id} src={s.src} alt={`${s.name}, artist's impression`} className="fade absolute inset-0 h-full w-full object-cover" draggable={false} />
          </>
        )}
        <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(0deg, rgb(16 38 46 / .94) 0%, rgb(16 38 46 / .66) 28%, rgb(16 38 46 / .22) 46%, rgb(16 38 46 / 0) 60%, rgb(16 38 46 / .25) 100%)" }} />
      </div>
      <div className="pointer-events-none absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] right-[var(--gap)] [&_button]:pointer-events-auto">
        <div className="mb-5 flex items-end justify-between gap-6">
          <div><h1 className="text-[clamp(34px,4vw,76px)]">{s.name}</h1><p className="mt-3 text-[0.9em] opacity-85">{project.imageNote}</p></div>
          <div className="flex gap-3 text-fg">
            <button className="round" onClick={() => step(-1)} aria-label="Previous picture"><Icon name="left" /></button>
            <button className="round" onClick={() => step(1)} aria-label="Next picture"><Icon name="right" /></button>
          </div>
        </div>
        <div ref={strip} className="pointer-events-auto flex gap-2.5 overflow-x-auto [scrollbar-width:none]">
          {list.map((x, k) => (
            <button key={x.id} onClick={() => setI(k)} aria-label={x.name} aria-current={k === i} className="h-[74px] w-[128px] flex-none overflow-hidden rounded-xl border-[3px] transition-opacity" style={{ opacity: k === i ? 1 : 0.62, borderColor: k === i ? "#e0a43a" : "transparent" }}>
              <img src={x.thumb} alt="" className="h-full w-full rounded-lg object-cover" draggable={false} />
            </button>
          ))}
        </div>
      </div>
      <div className="absolute bottom-[var(--gap)] right-[var(--gap)] flex gap-1.5 rounded-[22px] bg-ink/80 p-2 max-xl:bottom-auto max-xl:top-[calc(var(--gap)+76px)]">
        {groups.map((g) => (
          <button key={g} className="min-h-[60px] rounded-[14px] px-5 font-semibold max-md:px-3" style={{ background: g === group ? "#fff" : "transparent", color: g === group ? "#10262e" : "#fff" }} aria-pressed={g === group} onClick={() => { setGroup(g); setI(0); }}>{g}</button>
        ))}
      </div>
    </section>
  );
}
