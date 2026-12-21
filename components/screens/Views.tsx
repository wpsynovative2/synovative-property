"use client";
import { useState } from "react";
import { openOn } from "@/data/inventory";
import { compass } from "@/lib/geometry";
import { go } from "@/lib/route";
import { PanoView } from "../PanoView";
import { Compass } from "../PlanSvg";
import { Lift } from "../ui/Lift";

const WAYS: [string, number][] = [["North", 0], ["East", 90], ["South", 180], ["West", 270]];

export function Views() {
  const [level, setLevel] = useState(28), [look, setLook] = useState(0), [aim, setAim] = useState({ h: 0, n: 0 });
  return (
    <section className="absolute inset-0 z-10">
      <PanoView src="city" level={level} heading={aim.h} turnKey={aim.n} pitch={-7} onHeading={(d) => setLook((o) => (Math.abs(o - d) > 1 ? d : o))} className="fade" />
      <div className="panel pointer-events-none absolute left-[var(--gap)] top-[calc(var(--gap)+76px)] px-6 pb-4 pt-5">
        <h1 className="flex items-baseline gap-3">
          <span className="text-[clamp(20px,1.6vw,30px)] font-medium">Floor</span>
          <span className="numeral text-[clamp(60px,5.6vw,116px)]">{level}</span>
        </h1>
        <p className="mt-4 max-w-[20em] text-soft" aria-live="polite">You are looking {compass(look).toLowerCase()}. Drag the photo, or slide the lift to change floor.</p>
      </div>
      <div className="pointer-events-none absolute bottom-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+146px)] flex items-end gap-4 max-sm:top-[272px] portrait:bottom-[calc(var(--gap)*2+var(--bar))] [&>*]:pointer-events-auto">
        <div className="flex flex-col items-end gap-3">
          <Compass heading={look} size={76} />
          <div className="panel flex gap-1.5 p-2 max-md:hidden">
            {WAYS.map(([n, h]) => <button key={n} className="choice" aria-pressed={compass(look) === n} onClick={() => setAim({ h, n: aim.n + 1 })}>{n}</button>)}
          </div>
          <button className="btn btn-main" onClick={() => go(`/residences/${level}`)}>See homes on floor {level}</button>
        </div>
        <div className="panel flex h-full w-[var(--lift)] p-2.5 max-sm:p-2"><Lift className="min-w-0 flex-1" counts={openOn} value={level} onPick={setLevel} onSlide={setLevel} /></div>
      </div>
    </section>
  );
}
