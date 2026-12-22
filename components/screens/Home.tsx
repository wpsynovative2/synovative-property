"use client";
import { project } from "@/data/project";
import { go } from "@/lib/route";
import { useApp } from "@/lib/store";
import { Icon } from "../ui/Icon";

export function Home() {
  const tour = useApp((s) => s.tour), set = useApp((s) => s.set), dark = useApp((s) => s.hour > 18.3), noon = useApp((s) => s.hour > 9 && s.hour < 16.4);
  const tall = useApp((s) => !s.wide), haze = dark ? "33 32 24" : noon ? "248 240 234" : "248 236 226", [a, b] = dark ? [0.6, 0.36] : [0.84, 0.6];
  return (
    <section className="pointer-events-none absolute inset-0 z-10">
      <div className="fade absolute inset-0 transition-opacity duration-700" style={{ opacity: tour ? 0.35 : 1, background: tall ? `linear-gradient(0deg, rgb(${haze} / .92) 0%, rgb(${haze} / .8) 26%, rgb(${haze} / 0) 52%)` : `linear-gradient(98deg, rgb(${haze} / ${a}) 0%, rgb(${haze} / ${b}) 26%, rgb(${haze} / 0) 52%)` }} />
      <div className="fade absolute bottom-[calc(var(--gap)*2.1+var(--bar))] left-[var(--gap)] max-w-[min(92vw,11.5em)] text-[clamp(17px,1.35vw,26px)]" style={{ animationDelay: "1.2s", animationDuration: "1.2s", color: dark ? "#fff" : "#231b16", textShadow: dark ? "0 1px 24px rgb(35 27 22 / .6)" : "0 1px 28px rgb(255 240 215 / .75)", width: "44em", maxWidth: "min(88vw, 46vw + 160px)" }}>
        <h1 className="hero">{project.headline}</h1>
        <p className="mt-5 mb-7 max-w-[32em] font-medium">{project.intro}</p>
        <div className="pointer-events-auto flex flex-wrap gap-3">
          <button className="btn btn-main" onClick={() => go("/residences")}>Choose a floor</button>
          <button className="btn text-fg" onClick={() => set({ tour: !tour })}><Icon name={tour ? "pause" : "play"} fill={!tour} size={20} />{tour ? "Stop turning" : "Turn the tower"}</button>
        </div>
      </div>
    </section>
  );
}
