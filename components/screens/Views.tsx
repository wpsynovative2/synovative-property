"use client";
import { useState, useSyncExternalStore } from "react";
import { floorAt, openOn, statusText } from "@/data/inventory";
import { compass } from "@/lib/geometry";
import { go } from "@/lib/route";
import { PanoView } from "../PanoView";
import { Compass, KeyPlan, bearingOf } from "../PlanSvg";
import { Icon } from "../ui/Icon";
import { Lift } from "../ui/Lift";

const WAYS: [string, number][] = [["North", 0], ["East", 90], ["South", 180], ["West", 270]];
/** half the width the photo shows, in degrees: PanoView shows 68° top to bottom, and never more than about 96° across */
const onResize = (f: () => void) => { window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); };
const halfWidth = () => Math.min((Math.atan(Math.tan((34 * Math.PI) / 180) * (window.innerWidth / window.innerHeight)) * 180) / Math.PI, 48);
const turnTo = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

export function Views() {
  const [level, setLevel] = useState(28), [look, setLook] = useState(0), [aim, setAim] = useState({ h: 0, n: 0 });
  const half = useSyncExternalStore(onResize, halfWidth, () => 48);
  // the plan of this floor, and the home whose glass faces the way you look
  const homes = floorAt(level)?.homes ?? [], facing = homes.length ? homes.reduce((a, b) => (turnTo(bearingOf(b), look) < turnTo(bearingOf(a), look) ? b : a)) : undefined;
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
      <div className="panel absolute bottom-[calc(var(--gap)*2+var(--bar))] left-[var(--gap)] w-[clamp(250px,20vw,400px)] px-4 pb-3 pt-3.5 max-sm:hidden">
        <p className="flex items-baseline justify-between gap-3"><span className="font-display text-[1.1em]">Plan of floor {level}</span><span className="text-[14px] text-soft">Looking {compass(look).toLowerCase()}</span></p>
        <KeyPlan homes={homes} chosen={facing?.id} at={[0, 0]} heading={look} reach={48} spread={half} className="mt-2 w-full" />
        {facing && (
          <button className="mt-1.5 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl text-left text-[15px]" onClick={() => go(`/residences/${level}/${facing.id}`)}>
            <span><b>Home {facing.id}</b> faces this way<span className="block text-soft">{facing.bhk} BHK, {statusText[facing.status].toLowerCase()}</span></span>
            <Icon name="right" size={20} />
          </button>
        )}
      </div>
      <div className="pointer-events-none absolute bottom-[var(--gap)] right-[var(--gap)] top-[calc(var(--gap)+146px)] flex items-end gap-4 max-sm:top-[272px] portrait:bottom-[calc(var(--gap)*2+var(--bar))] [&>*]:pointer-events-auto">
        <div className="flex flex-col items-end gap-3">
          <div className="glass-disc rounded-full"><Compass heading={look} size={76} /></div>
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
