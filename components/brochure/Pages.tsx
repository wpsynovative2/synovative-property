/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import { amenities } from "@/data/amenities";
import { brochure as b } from "@/data/brochure";
import { homes } from "@/data/inventory";
import { destinations, groups, routeOf } from "@/data/location";
import { shots } from "@/data/media";
import { plans, type PlanId } from "@/data/plans";
import { project } from "@/data/project";
import { Mark } from "../ui/Icon";
import { PlanSvg } from "../PlanSvg";

/**
 * The pages of the brochure, all landscape. Sizes are in cqw (hundredths of the page width), so a page scales like print.
 * The book copies these nodes, so nothing here may depend on React events or state.
 */
const pic = (id: string) => `/assets/brochure/${id}.webp`;
const nameOf = (id: string) => shots.find((s) => s.id === id)?.name ?? "";
const facts = project.facts.map(([k, v]) => [k, v || String(homes.length)]);
const PLAN_ORDER: PlanId[] = ["corner", "grand", "classic"];
const sample = (id: PlanId) => homes.find((h) => h.plan === id)!;
const sqft = (n: number) => `${n.toLocaleString("en-IN")} sq ft`;

/** `light` sets the page number in white, for a page whose outer corner is a photo or a dark ground */
function Page({ n, tone = "paper", hard, light, children }: { n: number; tone?: "paper" | "olive" | "ink"; hard?: boolean; light?: boolean; children: ReactNode }) {
  return (
    <div className={`bk-page bk-${tone} ${n % 2 ? "bk-l" : "bk-r"}`} data-density={hard ? "hard" : "soft"}>
      {children}
      {!hard && <footer className="bk-foot" data-light={light || undefined}><b>{n}</b><span>{project.name}</span></footer>}
    </div>
  );
}
const Note = () => <span className="bk-note">{project.imageNote}</span>;
const Photo = ({ id, className = "", note = true, alt }: { id: string; className?: string; note?: boolean; alt?: string }) => (
  <figure className={`${className.includes("absolute") ? "" : "relative "}overflow-hidden ${className}`}>
    <img className="bk-img" src={pic(id)} alt={alt ?? nameOf(id)} draggable={false} />
    {note && <Note />}
  </figure>
);
const Head = ({ kicker, title, className = "" }: { kicker: string; title: string; className?: string }) => (
  <div className={className}><p className="bk-k">{kicker}</p><h2 className="bk-h mt-[0.8cqw]">{title}</h2></div>
);

export function Pages() {
  const sky = amenities.filter((a) => a.level === "Level 34"), club = amenities.filter((a) => a.level === "Level 1" || a.level === "Level 2");
  return [
    // cover
    <Page key="cover" n={0} tone="ink" hard>
      <img className="bk-img absolute inset-0" src={pic("tower-sunset")} alt="" draggable={false} />
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgb(35_27_22/.92)_0%,rgb(35_27_22/.72)_42%,rgb(35_27_22/0)_75%)]" />
      <div className="absolute inset-y-0 left-0 flex w-[56%] flex-col justify-center gap-[2.4cqw] pl-[7cqw]">
        <span className="bk-mark w-[8cqw]"><Mark light /></span>
        <h1 className="bk-h !text-[7.4cqw] !leading-[0.98]">{project.name}</h1>
        <p className="bk-k !text-[4.4cqw] !text-[#d6ae82]">{project.place}</p>
        <p className="bk-p max-w-[30cqw] opacity-85">{b.cover.line}</p>
      </div>
      <Note />
    </Page>,
    // welcome
    <Page key="welcome" n={1} light>
      <Photo id="tower-day" className="absolute inset-0" alt="The tower on a clear morning" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(35_27_22/.82)_0%,rgb(35_27_22/.4)_36%,rgb(35_27_22/0)_60%)]" />
      <div className="absolute bottom-[7cqw] left-[6cqw] max-w-[60cqw] text-[#fbf5f0]">
        <p className="bk-k !text-[#d6ae82]">{b.welcome.kicker}</p>
        <h2 className="bk-h !text-[6cqw]">{b.welcome.title}</h2>
        <p className="bk-p mt-[1.4cqw]">{project.intro}</p>
      </div>
    </Page>,
    // about
    <Page key="about" n={2} light tone="olive">
      <div className="absolute inset-y-0 left-0 flex w-[44%] flex-col justify-center gap-[2cqw] px-[5.5cqw]">
        <Head kicker="The project" title={project.page.title} />
        {project.about.map((t) => <p key={t} className="bk-p opacity-90">{t}</p>)}
      </div>
      <Photo id="tower-crown" className="absolute inset-y-0 right-0 w-[56%]" />
    </Page>,
    // at a glance
    <Page key="glance" n={3}>
      <div className="absolute inset-y-0 left-0 flex w-[54%] flex-col justify-center px-[6cqw]">
        <Head kicker={b.glance.kicker} title={b.glance.title} />
        <dl className="mt-[3.4cqw] grid grid-cols-2 gap-x-[4cqw] gap-y-[2.6cqw]">
          {facts.map(([k, v]) => (
            <div key={k} className="border-t border-[#231b16]/15 pt-[1.2cqw]">
              <dd className="font-display text-[4.4cqw] font-semibold leading-none [font-variant-numeric:lining-nums]">{v}</dd>
              <dt className="bk-p mt-[0.6cqw] text-[#74665d]">{k}</dt>
            </div>
          ))}
        </dl>
      </div>
      <Photo id="tower-arrival" className="absolute inset-y-[5cqw] right-[5cqw] w-[36%] rounded-[1.2cqw]" />
    </Page>,
    // residences
    <Page key="homes" n={4}>
      <Photo id="living" className="absolute inset-y-0 left-0 w-[52%]" />
      <div className="absolute inset-y-0 right-0 flex w-[48%] flex-col justify-center px-[5cqw]">
        <Head kicker={b.homes.kicker} title={b.homes.title} />
        <p className="bk-p mt-[1.6cqw] text-[#4d423b]">{b.homes.text}</p>
        <ul className="mt-[2.4cqw]">
          {PLAN_ORDER.map((id) => (
            <li key={id} className="flex items-baseline justify-between border-t border-[#231b16]/15 py-[1.1cqw]">
              <span className="font-display text-[2.3cqw]">{plans[id].name}</span>
              <span className="bk-p text-[#74665d]">{plans[id].bhk} BHK, {sqft(sample(id).area)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Page>,
    // one page per plan
    ...PLAN_ORDER.map((id, i) => (
      <Page key={id} n={5 + i}>
        <div className="absolute inset-y-0 left-0 flex w-[34%] flex-col justify-center pl-[6cqw] pr-[2cqw]">
          <Head kicker={`${plans[id].bhk} BHK`} title={plans[id].name} />
          <p className="font-display mt-[1.6cqw] text-[2.6cqw] text-[#a4733f]">{sqft(sample(id).area)}</p>
          <p className="bk-p mt-[1.4cqw] text-[#4d423b]">{b.plans[id]}</p>
          <p className="mt-[2.4cqw] text-[1.2cqw] leading-snug text-[#74665d]">{b.planNote}</p>
        </div>
        <div className="absolute inset-y-[4.5cqw] right-[4.5cqw] grid w-[58%] place-items-center rounded-[1.2cqw] bg-[#f4ece5] p-[2cqw]">
          <PlanSvg home={sample(id)} className="h-full w-full" />
        </div>
      </Page>
    )),
    // interiors
    <Page key="inside" n={8}>
      <Head kicker={b.interiors.kicker} title={b.interiors.title} className="absolute left-[5cqw] top-[4cqw]" />
      <div className="absolute inset-x-[5cqw] bottom-[6cqw] top-[15cqw] grid grid-cols-4 gap-[1.4cqw]">
        {b.interiors.rooms.map((id) => (
          <div key={id} className="flex flex-col gap-[0.8cqw]">
            <Photo id={id} className="flex-1 rounded-[0.8cqw]" note={false} />
            <span className="text-[1.45cqw] font-bold">{nameOf(id)}</span>
          </div>
        ))}
      </div>
      <span className="bk-note !right-[5cqw] !top-[5.4cqw] !text-[#74665d] ![text-shadow:none]">{project.imageNote}</span>
    </Page>,
    <Page key="inside2" n={9} light>
      <Photo id="bedroom" className="absolute inset-y-0 left-0 w-[50%]" />
      <Photo id="bath" className="absolute right-0 top-0 h-[56%] w-[50%]" />
      <div className="absolute bottom-[6cqw] right-0 w-[50%] px-[4.5cqw]">
        <p className="font-display text-[2.4cqw]">{nameOf("bedroom")} and {nameOf("bath").toLowerCase()}</p>
        <p className="bk-p mt-[1cqw] text-[#4d423b]">{b.interiors.text}</p>
      </div>
    </Page>,
    // shared spaces
    <Page key="sky" n={10} light tone="olive">
      <Head kicker={b.sky.kicker} title={b.sky.title} className="absolute left-[5cqw] top-[4cqw]" />
      <div className="absolute inset-x-[5cqw] bottom-[6.5cqw] top-[15cqw] grid grid-cols-3 gap-[2cqw]">
        {sky.map((a) => (
          <div key={a.id} className="flex flex-col gap-[1cqw]">
            <Photo id={a.image} className="flex-1 rounded-[0.8cqw]" />
            <span className="font-display text-[2cqw]">{a.name}</span>
            <span className="text-[1.35cqw] leading-snug opacity-80">{a.text}</span>
          </div>
        ))}
      </div>
    </Page>,
    <Page key="club" n={11}>
      <Head kicker={b.club.kicker} title={b.club.title} className="absolute left-[5cqw] top-[4cqw]" />
      <div className="absolute inset-x-[5cqw] bottom-[6.5cqw] top-[15cqw] grid grid-cols-3 grid-rows-2 gap-x-[1.6cqw] gap-y-[1.4cqw]">
        {club.map((a) => (
          <div key={a.id} className="flex min-h-0 flex-col gap-[0.6cqw]">
            <Photo id={a.image} className="min-h-0 flex-1 rounded-[0.8cqw]" note={false} />
            <span className="text-[1.4cqw] font-bold">{a.name}, <span className="font-normal text-[#74665d]">{a.level}</span></span>
          </div>
        ))}
      </div>
      <span className="bk-note !right-[5cqw] !top-[5.4cqw] !text-[#74665d] ![text-shadow:none]">{project.imageNote}</span>
    </Page>,
    // the view
    <Page key="view" n={12} light tone="ink">
      <figure className="absolute inset-x-0 top-0 h-[64%] overflow-hidden">
        <img className="bk-img !object-[50%_60%]" src={pic("view-sunset")} alt="The city and the hills at sunset" draggable={false} />
        <Note />
      </figure>
      <div className="absolute inset-x-0 bottom-[6cqw] flex items-end justify-between gap-[5cqw] px-[5.5cqw]">
        <Head kicker={b.view.kicker} title={b.view.title} />
        <p className="bk-p max-w-[40cqw] opacity-85">{b.view.text}</p>
      </div>
    </Page>,
    // location
    <Page key="place" n={13}>
      <Head kicker={b.place.kicker} title={b.place.title} className="absolute left-[5cqw] top-[4cqw]" />
      <div className="absolute inset-x-[5cqw] top-[15.5cqw] grid grid-cols-2 gap-x-[5cqw] gap-y-[2.2cqw]">
        {groups.map((g) => (
          <div key={g}>
            <p className="font-display text-[2cqw] text-[#a4733f]">{g}</p>
            <ul className="mt-[0.6cqw]">
              {destinations.filter((d) => d.group === g).map((d) => { const r = routeOf(d.id); return (
                <li key={d.id} className="flex justify-between border-t border-[#231b16]/12 py-[0.55cqw] text-[1.45cqw]">
                  <span>{d.name}</span><span className="text-[#74665d]"><b className="text-[#231b16]">{Math.max(1, Math.round(r.min))} min</b>, {r.km.toFixed(1)} km</span>
                </li>
              ); })}
            </ul>
          </div>
        ))}
      </div>
      <p className="absolute bottom-[5.6cqw] left-[5cqw] text-[1.2cqw] text-[#74665d]">{b.place.note} Map data © OpenStreetMap contributors.</p>
    </Page>,
    // contact
    <Page key="contact" n={14} light tone="olive">
      <Photo id="tower-night" className="absolute inset-y-0 right-0 w-[42%]" />
      <div className="absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center gap-[2.4cqw] px-[5.5cqw]">
        <Head kicker={b.contact.kicker} title={b.contact.title} />
        <div className="grid grid-cols-2 gap-[2.4cqw]">
          <div><p className="font-display text-[2cqw]">{project.contact.label}</p><p className="bk-p mt-[0.5cqw] opacity-85">{project.contact.value}</p></div>
          <div><p className="font-display text-[2cqw]">The developer</p><p className="mt-[0.5cqw] text-[1.35cqw] leading-snug opacity-85">{project.developer.text}</p></div>
        </div>
        <div className="flex items-center gap-[2cqw]">
          <div className="grid h-[9cqw] w-[9cqw] flex-none place-items-center rounded-[0.8cqw] border-2 border-dashed border-white/40 text-center text-[1.2cqw] leading-tight opacity-80">QR code<br />here</div>
          <p className="text-[1.35cqw] leading-snug opacity-85"><b>{project.rera.number}</b><br />{project.rera.note}</p>
        </div>
      </div>
    </Page>,
    // back cover
    <Page key="back" n={15} tone="ink" hard>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[2cqw] px-[12cqw] text-center">
        <span className="bk-mark w-[6cqw]"><Mark light /></span>
        <p className="font-display text-[3.6cqw]">{project.name}</p>
        <p className="bk-k !text-[3.4cqw] !text-[#d6ae82]">{b.back.line}</p>
        <p className="mt-[2cqw] max-w-[62cqw] text-[1.4cqw] leading-relaxed opacity-70">{project.disclaimer}</p>
      </div>
    </Page>,
  ];
}
