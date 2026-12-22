"use client";
import { useMemo, useState } from "react";
import { floorAt, homeById, openOn, statusText, type Home } from "@/data/inventory";
import { roomPanos } from "@/data/media";
import { plans, type Pt } from "@/data/plans";
import { project } from "@/data/project";
import { bounds, compass, put, roomArea, turnHeading } from "@/lib/geometry";
import { clock } from "@/lib/light";
import { go } from "@/lib/route";
import { useApp, type Mode } from "@/lib/store";
import { PanoView } from "../PanoView";
import { Compass, KeyPlan, PlanSvg, feet } from "../PlanSvg";
import { Icon } from "../ui/Icon";
import { Lift } from "../ui/Lift";
import { SunButton, SunDial } from "../ui/SunDial";
import { ZoomPane } from "../ui/ZoomPane";

type VP = { at: Pt; heading: number; room?: string };
const CORNERS: VP[] = [
  { at: [33, 20.6], heading: 45 }, { at: [33, -20.6], heading: 135 }, { at: [-33, -20.6], heading: 225 }, { at: [-33, 20.6], heading: 315 },
];
const MODES: [Mode, string][] = [["inside", "Inside"], ["view", "Balcony view"], ["plan", "Plan"]];

export function FloorDetail({ floor, homeId }: { floor: number; homeId?: string }) {
  const { mode, viewpoint, sidebar, compare, room, shortlist, hour, set, toggleSaved } = useApp();
  const [picking, setPicking] = useState(false);
  const [look, setLook] = useState<number | null>(null);
  const f = floorAt(floor), home = homeById(homeId);
  const views: VP[] = useMemo(
    () =>
      home
        ? plans[home.plan].views.map((v) => ({ at: put(v.at, home.place), heading: turnHeading(v.heading, home.place), room: plans[home.plan].rooms.find((r) => r.id === v.room)?.name }))
        : CORNERS,
    [home],
  );
  if (!f?.homes.length) return null;

  const vp = views[viewpoint % views.length];
  const facing = mode === "view" && look !== null ? look : vp.heading;
  const way = compass(facing).toLowerCase();
  const turned = (d: number) => setLook((o) => (o === null || Math.abs(o - d) > 1 ? d : o));
  const step = (n: number) => set({ viewpoint: (viewpoint + n + views.length) % views.length });
  /** stay on the same home when the other floor has one, so floors compare fairly */
  const sameOn = (n: number) => home && floorAt(n)?.homes.find((h) => h.plan === home.plan && h.place.sx === home.place.sx && h.place.sy === home.place.sy && h.place.dx === home.place.dx);
  const move = (n: number) => {
    const same = sameOn(n);
    set({ compare: compare === n ? null : compare, room: null });
    go(`/residences/${n}${same ? `/${same.id}` : ""}`);
  };
  const pickFloor = (n: number, which: "main" | "second") => {
    if (!picking && which === "main") { if (n !== floor) move(n); return; }
    setPicking(false);
    if (n !== floor) set({ compare: n, mode: "view", room: null });
  };
  /** what the card beside the lift says about the floor under the finger */
  const about = (n: number, dragging: boolean) => {
    const p = floorAt(n), same = sameOn(n);
    if (!p) return null;
    return (
      <div className="w-[clamp(250px,17vw,420px)] p-5">
        <p className="flex items-baseline justify-between gap-3 whitespace-nowrap"><b className="text-[1.45em] font-semibold leading-none">Floor {n}</b><span className="text-[0.92em] text-soft">{p.homes.length ? `${openOn.get(n)} of ${p.homes.length} available` : p.name}</span></p>
        {p.homes.length ? <KeyPlan homes={p.homes} chosen={same?.id} labels className="mt-3 w-full" /> : <p className="mt-3">Shared by everyone who lives here.</p>}
        {p.homes.length > 0 && <p className="mt-3 text-[0.92em] font-semibold">{picking ? `Compare its view with floor ${floor}` : same ? `Home ${same.id}: ${statusText[same.status].toLowerCase()}` : home ? "This home type is not on this floor" : dragging ? "Let go to open" : "Tap to open"}</p>}
      </div>
    );
  };
  const pickHome = (h: Home) => { set({ viewpoint: 0, room: null }); go(`/residences/${floor}/${h.id}`); };
  const back = () => {
    if (mode !== "inside") set({ mode: "inside", compare: null });
    else go(home ? `/residences/${floor}` : "/residences");
  };

  const where = home ? `home ${home.id}` : "whole floor";
  const hint =
    mode === "view" ? (compare ? `Floors ${floor} and ${compare} from the same point, facing ${way}` : `Floor ${floor}, ${where}, facing ${way} at ${clock(hour)}`)
    : mode === "plan" ? `Floor ${floor}, ${where}. Pinch or scroll to zoom`
    : home ? `Floor ${floor}, ${where}. Tap a room to step inside`
    : `Floor ${floor}, ${where}. Tap a home to look closer`;
  const right = "right-[var(--right)]";
  const chosenRoom = home && room ? plans[home.plan].rooms.find((r) => r.id === room) : undefined;

  return (
    <section className="floorview pointer-events-none absolute inset-0 z-10 [&>*]:pointer-events-auto" data-side={sidebar || undefined}>
      {mode === "view" && (
        <div className="fade absolute inset-x-0 bottom-[var(--sb)] top-0 grid" style={{ gridTemplateRows: compare ? "1fr 1fr" : "1fr", gap: 4, background: "var(--panel)" }}>
          <div className="relative min-h-0">
            <PanoView src="city" framed level={floor} heading={vp.heading} pitch={-5} range={78} turnKey={`${homeId}-${viewpoint}`} onHeading={turned} />
          </div>
          {compare && (
            <div className="relative min-h-0">
              <PanoView src="city" framed level={compare} heading={vp.heading} pitch={-5} range={78} turnKey={`${homeId}-${viewpoint}`} />
              <span className="panel absolute left-[var(--gap)] top-4 flex items-center gap-3 py-2 pl-5 pr-2 text-[1.3em] font-semibold">
                Floor {compare}
                <button className="grid h-11 w-11 place-items-center" onClick={() => set({ compare: null })} aria-label="Stop comparing"><Icon name="close" size={20} /></button>
              </span>
            </div>
          )}
        </div>
      )}
      {mode === "plan" && (
        <div className="fade absolute inset-0 bg-[#f4eee2]">
          <ZoomPane key={homeId ?? "floor"} pad={home ? "clamp(150px, 21dvh, 230px) 5% 112px" : "190px 4% 110px"} className="absolute bottom-[var(--sb)] left-0 right-[calc(var(--right)-var(--gap))] top-0">
            {home
              ? <PlanSvg home={home} view={viewpoint} onView={(i) => set({ viewpoint: i, mode: "view" })} className="h-full w-full overflow-visible" />
              : <KeyPlan homes={f.homes} onPick={pickHome} labels className="h-full w-full" />}
          </ZoomPane>
        </div>
      )}

      <header className={`!pointer-events-none absolute left-[var(--gap)] top-[var(--gap)] ${right} flex items-start justify-between gap-4 portrait:right-[var(--gap)]`}>
        <div className="panel fade px-6 pb-4 pt-5" key={floor}>
          <h1 className="flex items-baseline gap-3">
            <span className="text-[clamp(20px,1.6vw,30px)] font-medium">Floor</span>
            <span className="numeral text-[clamp(60px,5.6vw,116px)]">{floor}</span>
          </h1>
          <p className="mt-4 max-w-[24em] text-soft" aria-live="polite">{hint}</p>
        </div>
        <div className="pointer-events-auto flex gap-3">
          <button className="round" onClick={back} aria-label="Back"><Icon name="left" /></button>
          {!sidebar && <button className="round" onClick={() => set({ sidebar: true })} aria-label="Show floor and plan"><Icon name="panel" /></button>}
          <button className="round" onClick={() => go("/residences")} aria-label="Close floor"><Icon name="close" /></button>
        </div>
      </header>

      <div className={`!pointer-events-none absolute bottom-[calc(var(--gap)+var(--sb))] left-[var(--gap)] ${right} flex flex-wrap items-end justify-between gap-4 [&>*]:pointer-events-auto`}>
        {mode === "inside" && <p className="!pointer-events-none absolute bottom-full left-1 pb-2 text-[13px] text-white/90 [text-shadow:0_1px_8px_rgb(35_27_22/.8)]">{project.imageNote}</p>}
        <div className="panel flex gap-1.5 p-2" role="tablist" aria-label="What to show">
          {MODES.map(([m, n]) => (
            <button key={m} role="tab" className="choice whitespace-nowrap !min-h-14 !px-4 max-md:!px-3 max-sm:!px-2.5 max-sm:text-[14.5px] 2xl:!px-6" aria-selected={mode === m} onClick={() => set({ mode: m, room: null, compare: m === "view" ? compare : null })}>{n}</button>
          ))}
        </div>
        {mode === "view" && (
          <div className="flex items-center gap-3">
            <button className="round max-[1560px]:hidden" onClick={() => step(-1)} aria-label="Previous viewpoint"><Icon name="left" /></button>
            <div className="panel flex items-center gap-1.5 p-2 min-[1560px]:pl-5">
              <span className="mr-3 whitespace-nowrap font-semibold max-[1560px]:hidden">Balcony, pt {viewpoint + 1}</span>
              {views.map((v, i) => (
                <button key={i} className="choice !min-h-14 min-w-12 !px-0 2xl:min-w-14" aria-pressed={i === viewpoint} aria-label={`Viewpoint ${i + 1}${v.room ? `, ${v.room}` : ""}`} onClick={() => set({ viewpoint: i })}>{i + 1}</button>
              ))}
            </div>
            <button className="round max-[1560px]:hidden" onClick={() => step(1)} aria-label="Next viewpoint"><Icon name="right" /></button>
          </div>
        )}
        {mode !== "plan" && <><div className={`portrait:hidden ${mode === "view" ? "max-[1560px]:hidden" : "max-lg:hidden"}`}><SunDial /></div><div className={`portrait:block ${mode === "view" ? "min-[1560px]:hidden" : "lg:hidden"}`}><SunButton /></div></>}
      </div>

      {sidebar && (
        <aside className="panel slide scroll absolute bottom-[var(--gap)] right-[var(--gap)] p-5 portrait:left-[var(--gap)] portrait:h-[40dvh] landscape:right-[calc(var(--lift)+var(--gap)+12px)] landscape:top-[var(--gap)] landscape:w-[var(--side)]" aria-label="Floor and plan">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[1.45em]">{home ? `Home ${home.id}` : `${openOn.get(floor)} of ${f.homes.length} available`}</h2>
            <button className="round !h-12 !w-12 !bg-[var(--raise)]" onClick={() => set({ sidebar: false })} aria-label="Hide this panel"><Icon name="right" size={20} /></button>
          </div>
          <div className="portrait:sm:grid portrait:sm:grid-cols-2 portrait:sm:gap-8">
          <div className="mt-4 self-start">
              {home ? (
                <button className="relative block w-full overflow-hidden rounded-xl bg-[#f4eee2]" onClick={() => set({ mode: "plan", compare: null })} aria-label="Enlarge plan">
                  <PlanSvg home={home} view={viewpoint} heading={mode === "view" ? facing : undefined} active={room} detail={false} className="block h-[clamp(200px,28dvh,330px)] w-full" />
                  <span className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-ink text-white"><Icon name="expand" size={18} /></span>
                </button>
              ) : (
                <>
                  <KeyPlan homes={f.homes} onPick={pickHome} labels className="w-full" at={mode === "view" ? vp.at : undefined} heading={facing} />
                  <p className="mt-3 text-soft">Tap a home on the plan or in the model. Slide the lift to see other floors.</p>
                </>
              )}
              <button className="choice mt-3 w-full" aria-pressed={picking || !!compare} onClick={() => (compare ? set({ compare: null }) : setPicking(!picking))}>{compare ? `Stop comparing with floor ${compare}` : picking ? "Tap a floor on the lift, or cancel" : "Compare with another floor"}</button>
          </div>
          <div>
          {home ? (
            <HomeFacts home={home} saved={shortlist.includes(home.id)} onSave={() => toggleSaved(home.id)} homes={f.homes} onPick={pickHome} active={room} onRoom={(id) => set({ room: id === room ? null : id })} />
          ) : (
            <ul className="rows mt-5">
              {f.homes.map((h) => (
                <li key={h.id}>
                  <button className="flex min-h-14 w-full items-center gap-3 py-2 font-medium" onClick={() => pickHome(h)} onPointerEnter={() => set({ hoverHome: h.id })} onPointerLeave={() => set({ hoverHome: null })}>
                    <span className="w-[2.9em] text-[1.1em] font-bold">{h.id}</span>
                    <span className="flex-1">{h.bhk} BHK<span className="block whitespace-nowrap text-[0.85em] font-normal text-soft">{h.area.toLocaleString("en-IN")} sq ft, {h.facing.toLowerCase()}</span></span>
                    <StatusMark s={h.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          </div>
          </div>
        </aside>
      )}
      <div className="panel absolute bottom-[calc(var(--gap)+var(--sb))] right-[var(--gap)] top-[var(--gap)] z-[15] flex w-[var(--lift)] p-2.5 portrait:top-[calc(var(--gap)+68px)] max-sm:p-2">
        <Lift className="min-w-0 flex-1" counts={openOn} value={floor} second={compare} onPick={pickFloor} preview={about} />
      </div>
      {chosenRoom && home && (
        <RoomWindow key={chosenRoom.id} title={chosenRoom.name} home={home} image={chosenRoom.image} pano={chosenRoom.pano} area={roomArea(chosenRoom)} onClose={() => set({ room: null })} className={right} />
      )}
    </section>
  );
}

function StatusMark({ s }: { s: Home["status"] }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap text-[0.92em] font-semibold">
      <i className="h-2.5 w-2.5 rounded-full" style={{ background: s === "available" ? "#737f4c" : s === "hold" ? "#d6ae82" : "#a89a90" }} />
      {statusText[s]}
    </span>
  );
}

type FactsProps = { home: Home; saved: boolean; onSave: () => void; homes: Home[]; onPick: (h: Home) => void; active: string | null; onRoom: (id: string) => void };
function HomeFacts({ home, saved, onSave, homes: list, onPick, active, onRoom }: FactsProps) {
  const plan = plans[home.plan];
  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[1.15em] font-semibold">{home.bhk} BHK, {plan.name.toLowerCase()}</p>
          <p className="text-soft">Faces {home.facing.toLowerCase()}</p>
        </div>
        <StatusMark s={home.status} />
      </div>
      <button className="btn btn-main mt-4 w-full" onClick={onSave}><Icon name="heart" fill={saved} size={20} />{saved ? "Saved to shortlist" : "Save to shortlist"}</button>
      <table className="mt-5 w-full text-[0.95em]">
        <caption className="sr-only">Carpet area by room</caption>
        <thead>
          <tr className="border-b border-line text-left">
            <th className="py-2 font-semibold" colSpan={2}>Carpet area</th>
            <th className="whitespace-nowrap py-2 text-right font-semibold">{home.area.toLocaleString("en-IN")} sq ft</th>
          </tr>
        </thead>
        <tbody>
          {plan.rooms.filter((r) => r.name).map((r) => {
            const b = bounds(r.poly);
            return (
              <tr key={r.id} className="border-b border-line" style={active === r.id ? { background: "rgb(214 174 130 / .38)" } : undefined}>
                <td className="py-1">
                  {r.image
                    ? <button className="min-h-10 font-medium underline decoration-brass decoration-2 underline-offset-4" onClick={() => onRoom(r.id)}>{r.name}</button>
                    : <span className="flex min-h-10 items-center">{r.name}</span>}
                </td>
                <td className="whitespace-nowrap px-2 text-soft">{feet(b.x1 - b.x0)} × {feet(b.y1 - b.y0)}</td>
                <td className="text-right">{Math.round(roomArea(r))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-5 flex items-center gap-4"><KeyPlan homes={list} chosen={home.id} onPick={onPick} className="min-w-0 flex-1" /><Compass /></div>
      <p className="mt-4 text-[0.85em] text-soft">Sample layout and areas. {project.imageNote}.</p>
    </>
  );
}

type RoomProps = { title: string; home: Home; image?: string; pano?: string; area: number; onClose: () => void; className: string };
function RoomWindow({ title, home, image, pano, area, onClose, className }: RoomProps) {
  const [head, setHead] = useState(0);
  return (
    <div className={`panel fade absolute bottom-[calc(var(--gap)*2+76px+var(--sb))] left-[var(--gap)] top-[var(--gap)] z-20 overflow-hidden ${className}`} role="dialog" aria-label={title}>
      {pano ? (
        <PanoView src={roomPanos[pano]} heading={20} onHeading={(d) => setHead((o) => (Math.abs(o - d) > 1 ? d : o))} className="absolute inset-0" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/assets/images/${image}.webp`} alt={`${title}, artist's impression`} className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/85 to-transparent p-6 pt-24 text-white">
        <div><h2 className="title">{title}</h2><p className="mt-2">Home {home.id}, {Math.round(area)} sq ft.{pano ? " Drag to look around." : ""}</p></div>
        <p className="text-right text-[0.85em]">{project.imageNote}</p>
      </div>
      <div className="absolute right-4 top-4 flex gap-3">
        {pano && <Compass heading={head} />}
        <button className="round text-fg" onClick={onClose} aria-label="Close room"><Icon name="close" /></button>
      </div>
    </div>
  );
}
