"use client";
import { useId, useMemo } from "react";
import type { Home } from "@/data/inventory";
import { EDGE_X, EDGE_Y, plans, type Pt } from "@/data/plans";
import { boxes } from "@/lib/furniture";
import { bounds, centre, outline, put, turnHeading, walls } from "@/lib/geometry";

export const feet = (m: number) => { const t = Math.round((m - 0.12) * 39.37), f = Math.floor(t / 12); return `${f}'${t % 12}"`; };
const d = (pts: Pt[], close = true) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${(-y).toFixed(2)}`).join("") + (close ? "Z" : "");
const TONE = { living: "#f0e7d8", dining: "#f0e7d8", kitchen: "#e6e4dd", master: "#ebe2d6", bedroom: "#ebe2d6", bath: "#ece3dc", hall: "#f4eee2", utility: "#e3e2dc" };

/** arc of what you can see from a point; heading in compass degrees */
export const cone = (at: Pt, heading: number, r: number, spread = 34) => {
  const p = (a: number): Pt => [at[0] + Math.sin((a * Math.PI) / 180) * r, at[1] + Math.cos((a * Math.PI) / 180) * r];
  return d([at, ...Array.from({ length: 9 }, (_, i) => p(heading - spread + (i / 8) * spread * 2))]);
};

export function PlanSvg({ home, view, heading, active, onRoom, onView, detail = true, className = "" }: {
  home: Home; view?: number; heading?: number; active?: string | null; onRoom?: (id: string) => void; onView?: (i: number) => void; detail?: boolean; className?: string;
}) {
  const plan = plans[home.plan], pl = home.place;
  const s = useMemo(() => {
    const box = bounds(outline(plan).map((p) => put(p, pl)));
    const big = plan.id === "corner" ? 1.45 : 1;
    const flip = pl.sx * pl.sy < 0;
    return {
      box, big,
      rooms: plan.rooms.map((r) => { const b = bounds(r.poly); return { r, path: d(r.poly.map((p) => put(p, pl))), c: put(centre(r), pl), w: b.x1 - b.x0, h: b.y1 - b.y0 }; }),
      walls: walls[home.plan].map((w) => ({ ...w, a: put(w.a, pl), b: put(w.b, pl) })),
      doors: plan.gaps.filter((g) => g.door).map((g) => {
        const c = put(g.at, pl), h = g.dir === "h", s1 = h ? pl.sx : pl.sy, s2 = h ? pl.sy : pl.sx, hinge: Pt = h ? [c[0] - (g.w / 2) * s1, c[1]] : [c[0], c[1] - (g.w / 2) * s1];
        const shut: Pt = h ? [c[0] + (g.w / 2) * s1, c[1]] : [c[0], c[1] + (g.w / 2) * s1], open: Pt = h ? [hinge[0], hinge[1] + g.w * s2] : [hinge[0] + g.w * s2, hinge[1]];
        const cw = (shut[0] - hinge[0]) * (open[1] - hinge[1]) - (shut[1] - hinge[1]) * (open[0] - hinge[0]) > 0 ? 0 : 1;
        return { p: `M${hinge[0]} ${-hinge[1]}L${open[0]} ${-open[1]}A${g.w} ${g.w} 0 0 ${cw ? 1 : 0} ${shut[0]} ${-shut[1]}`, entry: g.entry, c };
      }),
      glass: plan.id === "corner" ? d([[plan.box[0], EDGE_Y] as Pt, ...outline(plan).slice(2, -1).reverse(), [EDGE_X, plan.box[1]] as Pt].map((p) => put(p, pl)), false) : d([[plan.box[0], EDGE_Y] as Pt, [plan.box[2], EDGE_Y] as Pt].map((p) => put(p, pl)), false),
      items: plan.items.flatMap((it, i) => {
        const [x, y] = put(it.at, pl), tr = ((it.turn ?? 0) * Math.PI) / 180, r = Math.atan2(Math.sin(tr) * pl.sx, Math.cos(tr) * pl.sy);
        return boxes(it).filter((b) => b[3] > 0.1 && b[4] > 0.1).map((b, k) => ({ key: `${i}-${k}`, x: b[0] - b[3] / 2, y: -b[1] - b[4] / 2, w: b[3], h: b[4], t: `translate(${x.toFixed(2)} ${(-y).toFixed(2)}) rotate(${((r * 180) / Math.PI).toFixed(1)}) scale(${flip ? -1 : 1} 1)`, c: b[6], rug: it.kind === "rug" }));
      }),
      views: plan.views.map((v) => ({ at: put(v.at, pl), heading: turnHeading(v.heading, pl) })),
    };
  }, [plan, pl, home.plan]);
  const pad = 1.1, { x0, x1, y0, y1 } = s.box, T = s.big;
  return (
    <svg className={className} viewBox={`${x0 - pad} ${-y1 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} role="img" aria-label={`Plan of home ${home.id}, ${home.bhk} BHK`}>
      {s.rooms.map(({ r, path }) => (
        <path key={r.id} d={path} fill={active === r.id ? "#f3cb80" : TONE[r.kind]} onClick={onRoom && r.name ? (e) => { e.stopPropagation(); onRoom(r.id); } : undefined} style={{ cursor: onRoom && r.name ? "pointer" : undefined }} />
      ))}
      {s.items.map((i) => <rect key={i.key} transform={i.t} x={i.x} y={i.y} width={i.w} height={i.h} rx={0.05} fill={i.rug ? "#e6dbc8" : i.c} fillOpacity={i.rug ? 0.6 : 0.5} stroke={i.rug ? "none" : "#5e5344"} strokeOpacity="0.55" strokeWidth={0.025 * T} pointerEvents="none" />)}
      <path d={s.glass} fill="none" stroke="#231b16" strokeWidth={0.3} /><path d={s.glass} fill="none" stroke="#bfe0ea" strokeWidth={0.16} />
      {s.walls.map((w, i) => <line key={i} x1={w.a[0]} y1={-w.a[1]} x2={w.b[0]} y2={-w.b[1]} stroke="#231b16" strokeWidth={w.outer ? 0.3 : 0.17} strokeLinecap="square" />)}
      {s.doors.map((q, i) => <path key={i} d={q.p} fill="none" stroke={q.entry ? "#9a6a3a" : "#6f625a"} strokeWidth={q.entry ? 0.1 : 0.05} />)}
      {view !== undefined && s.views[view] && <path d={cone(s.views[view].at, heading ?? s.views[view].heading, 3.4 * T)} fill="#d6ae82" fillOpacity="0.55" pointerEvents="none" />}
      {view !== undefined && s.views.map((v, i) => (
        <g key={i} onClick={onView ? (e) => { e.stopPropagation(); onView(i); } : undefined} style={{ cursor: onView ? "pointer" : undefined }}>
          <circle cx={v.at[0]} cy={-v.at[1]} r={1.1 * T} fill="transparent" />
          <circle cx={v.at[0]} cy={-v.at[1]} r={0.48 * T} fill={i === view ? "#d6ae82" : "#231b16"} />
          <text x={v.at[0]} y={-v.at[1] + 0.2 * T} textAnchor="middle" fontSize={0.58 * T} fontWeight="640" fill={i === view ? "#231b16" : "#fff"}>{i + 1}</text>
        </g>
      ))}
      {detail && s.rooms.filter(({ r, w }) => r.name && w * T > (r.kind === "utility" ? 3 : 1.9)).map(({ r, c: mid, w, h }) => {
        const small = r.kind === "bath" || r.kind === "hall" || w < 3.4 * T * 0.8, fs = (small ? 0.36 : 0.44) * T, words = r.name.length * fs * 0.52 > w - 0.3 ? r.name.split(" ") : [r.name];
        // slide a name sideways when a viewpoint number sits on it
        const half = Math.max(...words.map((t) => t.length)) * fs * 0.29, c = [...mid];
        if (view !== undefined) s.views.forEach((v) => { const dx = mid[0] - v.at[0], room = half + 0.62 * T; if (Math.abs(mid[1] - v.at[1]) < 0.95 * T && Math.abs(dx) < room) c[0] = v.at[0] + Math.sign(dx || 1) * room; });
        return (
          <g key={r.id} pointerEvents="none" fill="#231b16" textAnchor="middle" stroke="#f4eee2" strokeWidth={fs * 0.28} strokeOpacity="0.85" paintOrder="stroke" strokeLinejoin="round">
            {words.map((t, i) => <text key={i} x={c[0]} y={-c[1] + i * fs * 1.05} fontSize={fs} fontWeight="600">{t}</text>)}
            {r.kind !== "bath" && r.kind !== "hall" && <text x={c[0]} y={-c[1] + words.length * fs * 1.1} fontSize={fs * 0.8} fontWeight="480">{feet(w)} × {feet(h)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

const SLAB = [[30, 22.5], [35, 17.5]];
/** where a home's name sits on the key plan, in plan metres */
export const homeMid = (h: Home): Pt => { const p = plans[h.plan]; return put(p.id === "corner" ? [27, 11.4] : [(p.box[0] + p.box[2]) / 2, 16.6], h.place); };
/** compass bearing from the middle of the floor to a home */
export const bearingOf = (h: Home) => { const [x, y] = homeMid(h); return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360; };

/**
 * The whole floor, with the chosen home in gold. With `at` and `heading` it shows where you look from:
 * a short gold cone, or with `reach` a long see-through one cut to the floor's outline, as wide as `spread` on each side.
 */
export function KeyPlan({ homes, chosen, onPick, className = "", labels = false, heading, at, reach, spread = 34 }: { homes: Home[]; chosen?: string; onPick?: (h: Home) => void; className?: string; labels?: boolean; heading?: number; at?: Pt; reach?: number; spread?: number }) {
  const clip = "cone" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox="-37 -24.5 74 49" role="img" aria-label="Key plan of the floor">
      <rect x="-35" y="-22.5" width="70" height="45" rx={SLAB[0][1] - SLAB[1][1]} fill="var(--raise)" />
      {homes.map((h) => {
        const on = h.id === chosen, p = plans[h.plan], c = homeMid(h);
        const fill = on ? "#d6ae82" : h.status === "available" ? "#7d8a55" : h.status === "hold" ? "#d8c08c" : "#b9aea6";
        return (
          <g key={h.id} onClick={onPick ? () => onPick(h) : undefined} style={{ cursor: onPick ? "pointer" : undefined }}>
            <path d={d(outline(p).map((q) => put(q, h.place)))} fill={fill} fillOpacity={on ? 1 : 0.62} stroke="var(--panel)" strokeWidth="0.7" />
            {labels && <text x={c[0]} y={-c[1] + 1.1} textAnchor="middle" fontSize="3.1" fontWeight="620" fill="#231b16" pointerEvents="none">{h.id}</text>}
          </g>
        );
      })}
      <rect x="-17" y="-11" width="34" height="22" rx="3" fill="var(--panel)" /><text x="0" y="1.2" textAnchor="middle" fontSize="3" fill="var(--soft)">Lifts</text>
      {at && heading !== undefined && !reach && <><path d={cone(at, heading, 12, spread)} fill="#d6ae82" fillOpacity="0.8" /><circle cx={at[0]} cy={-at[1]} r="1.5" fill="var(--fg)" /></>}
      {at && heading !== undefined && reach && (
        <g pointerEvents="none">
          <clipPath id={clip}><rect x="-35" y="-22.5" width="70" height="45" rx={SLAB[0][1] - SLAB[1][1]} /></clipPath>
          <path d={cone(at, heading, reach, spread)} fill="#c9995f" fillOpacity="0.5" stroke="#a4733f" strokeWidth="0.45" strokeLinejoin="round" clipPath={`url(#${clip})`} style={{ transition: "d 0.15s linear" }} />
          <circle cx={at[0]} cy={-at[1]} r="2.4" fill="#d6ae82" stroke="var(--fg)" strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
}
export const Compass = ({ heading = 0, size = 56 }: { heading?: number; size?: number }) => (
  <svg width={size} height={size} viewBox="-28 -28 56 56" role="img" aria-label="Compass"><circle r="26" fill="var(--disc, var(--panel))" stroke="var(--line)" strokeWidth="1.5" />
    <g transform={`rotate(${-heading})`}><path d="M0 -14L5 3L0 0L-5 3Z" fill="#d6ae82" /><path d="M0 14L5 -1L0 2L-5 -1Z" fill="var(--soft)" fillOpacity="0.5" /><text y="-16.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--fg)">N</text></g></svg>
);
