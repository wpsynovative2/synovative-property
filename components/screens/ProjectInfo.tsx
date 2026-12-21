"use client";
import type { CSSProperties } from "react";
import { homes } from "@/data/inventory";
import { attribution } from "@/data/location";
import { project } from "@/data/project";
import { Mark } from "../ui/Icon";

export function ProjectInfo() {
  return (
    <section className="slide scroll panel sheet absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+76px)] z-10 p-[clamp(24px,3.4vw,64px)]" style={{ "--from": "0px" } as CSSProperties}>
      <div className="grid gap-x-[6vw] gap-y-12 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <h1 className="text-[clamp(38px,4.6vw,88px)]">One tower, open on every side</h1>
          {project.about.map((t) => <p key={t} className="mt-6 max-w-[36em] text-[1.15em]">{t}</p>)}
        </div>
        <dl className="rows self-start">
          {project.facts.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-6 py-3.5"><dt className="text-soft">{k}</dt><dd className="text-[1.4em] font-medium">{v || homes.length}</dd></div>
          ))}
        </dl>
        <div>
          <h2 className="title">The developer</h2>
          <div className="mt-5 flex gap-5"><Mark size={64} /><div><p className="font-semibold">{project.developer.name}</p><p className="mt-1 max-w-[34em] text-soft">{project.developer.text}</p></div></div>
        </div>
        <div>
          <h2 className="title">Registration</h2>
          <div className="mt-5 flex gap-5">
            <div className="grid h-24 w-24 flex-none place-items-center rounded-xl border-2 border-dashed border-line text-center text-[13px] text-soft">QR code here</div>
            <div><p className="font-semibold">{project.rera.number}</p><p className="mt-1 text-soft">{project.rera.note}</p></div>
          </div>
        </div>
        <div className="border-t border-line pt-6 text-[0.92em] text-soft lg:col-span-2">
          <h2 className="group-name !text-fg">Please note</h2>
          <p className="max-w-[80ch]">{project.disclaimer}</p>
          <p className="mt-2">{attribution}.</p>
        </div>
      </div>
    </section>
  );
}
