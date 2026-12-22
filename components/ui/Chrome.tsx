"use client";
import { project } from "@/data/project";
import { go, useRoute, type Section } from "@/lib/route";
import { isDark } from "@/lib/light";
import { useApp } from "@/lib/store";
import { Icon, Logo } from "./Icon";
import { SunButton, SunDial } from "./SunDial";

const items: [Section, string][] = [["residences", "Residences"], ["amenities", "Amenities"], ["views", "Views"], ["location", "Location"], ["gallery", "Gallery"], ["brochure", "Brochure"], ["project", "Project"]];
const full = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); };

export function Chrome() {
  const route = useRoute(), saved = useApp((s) => s.shortlist.length), dark = useApp((s) => isDark(s.hour));
  const deep = route.section === "residences" && !!route.floor;
  const photo = route.section === "gallery" || (route.section === "amenities" && !!route.item);
  const sheet = route.section === "project" || route.section === "shortlist" || route.section === "brochure";
  if (deep) return null;
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-[var(--gap)] [&>*]:pointer-events-auto">
        <button className="panel flex min-h-14 items-center px-4 max-sm:min-h-[50px] max-sm:px-3" onClick={() => go("/")} aria-label={`${project.name}, home`}><span className="max-sm:hidden"><Logo name={project.name} size={36} light={dark} /></span><span className="sm:hidden"><Logo name={project.name} size={30} light={dark} /></span></button>
        <div className="flex items-start gap-3">
          <button className="round relative" onClick={() => go("/shortlist")} aria-label={`Shortlist, ${saved} saved`}>
            <Icon name="heart" fill={saved > 0} />
            {saved > 0 && <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-brass px-1 text-[13px] font-bold text-ink">{saved}</span>}
          </button>
          <button className="round max-sm:hidden" onClick={full} aria-label="Full screen"><Icon name="full" /></button>
          {!photo && !sheet && <><div className="max-md:hidden"><SunDial /></div><div className="md:hidden"><SunButton /></div></>}
        </div>
      </header>
      <nav className="nav panel scroll absolute bottom-[var(--gap)] left-[var(--gap)] z-20 flex max-w-[calc(100vw-2*var(--gap))] [scrollbar-width:none]" aria-label="Main">
        {items.map(([id, name]) => <button key={id} aria-current={route.section === id ? "page" : undefined} onClick={() => go(`/${id}`)}>{name}</button>)}
      </nav>
    </>
  );
}