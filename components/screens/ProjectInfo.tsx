"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { homes } from "@/data/inventory";
import { attribution } from "@/data/location";
import { project } from "@/data/project";
import { go } from "@/lib/route";
import { Logo } from "../ui/Icon";

/** a document page, so it stays light whatever the time of day in the 3D scene */
export function ProjectInfo() {
  const p = project.page;
  return (
    <section data-dark="false" className="slide scroll panel sheet absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+76px)] z-10 p-[clamp(20px,2.6vw,52px)] shadow-[0_20px_60px_rgb(8_19_36/.18)]" style={{ "--from": "0px" } as CSSProperties}>
      <div className="grid gap-[clamp(24px,3vw,56px)] lg:grid-cols-[1.12fr_0.88fr]">
        <div className="flex flex-col">
          <p className="flex items-center gap-2 font-semibold text-soft"><i className="h-2 w-2 rounded-full bg-brass" />{project.place}</p>
          <h1 className="mt-4 max-w-[14ch] text-[clamp(36px,3.7vw,74px)]">{p.title}</h1>
          <div className="mt-6 max-w-[38em] space-y-4 text-[1.08em] leading-relaxed">{project.about.map((t) => <p key={t}>{t}</p>)}</div>
          <dl className="mt-auto grid grid-cols-3 gap-3 pt-10 max-sm:grid-cols-2">
            {project.facts.map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse rounded-2xl border border-line bg-white/70 px-5 pb-4 pt-5">
                <dt className="mt-1.5 text-[0.9em] text-soft">{k}</dt>
                <dd className="whitespace-nowrap text-[clamp(22px,1.7vw,34px)] font-bold max-sm:text-[19px] leading-none tracking-[-0.03em]">{v || homes.length}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="relative min-h-[360px] overflow-hidden rounded-3xl bg-haze max-lg:aspect-[4/3]">
          <img src={p.image} alt={`${project.name}, artist's impression`} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "41% 50%" }} />
          <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/80 to-transparent p-5 pt-20 text-white">
            <span><b className="block text-[1.2em]">{project.name}</b><span className="text-[0.92em] opacity-90">{project.facts[0][1]} storeys, {project.place}</span></span>
            <span className="text-right text-[12.5px] opacity-90">{project.imageNote}</span>
          </figcaption>
        </figure>
      </div>

      <div className="mt-[clamp(24px,3vw,48px)] grid gap-4 lg:grid-cols-3">
        <article className="rounded-2xl border border-line bg-white/70 p-6">
          <h2 className="text-[1.25em]">The developer</h2>
          <div className="mt-5"><Logo name={project.name} size={46} /></div>
          <p className="mt-4 text-soft">{project.developer.text}</p>
        </article>
        <article className="rounded-2xl border border-line bg-white/70 p-6">
          <h2 className="text-[1.25em]">Registration</h2>
          <div className="mt-5 flex gap-5">
            <div className="grid h-24 w-24 flex-none place-items-center rounded-xl border-2 border-dashed border-line bg-white text-center text-[13px] leading-tight text-soft">QR code<br />here</div>
            <div><p className="font-semibold">{project.rera.number}</p><p className="mt-1 text-soft">{project.rera.note}</p></div>
          </div>
        </article>
        <article className="flex flex-col rounded-2xl bg-ink p-6 text-white">
          <h2 className="text-[1.25em]">{project.contact.label}</h2>
          <p className="mt-2 opacity-85">{project.contact.value}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <button className="btn !bg-brass !text-ink" onClick={() => go("/residences")}>Choose a floor</button>
            <button className="btn !bg-white/10 !text-white" onClick={() => go("/location")}>See the location</button>
          </div>
        </article>
      </div>

      <footer className="mt-8 border-t border-line pt-5 text-[0.86em] text-soft">
        <p className="max-w-[90ch]"><b className="font-semibold text-fg">Please note. </b>{project.disclaimer}</p>
        <p className="mt-1.5">{attribution}.</p>
      </footer>
    </section>
  );
}
