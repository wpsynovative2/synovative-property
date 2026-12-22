"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { floorAt, floors } from "@/data/inventory";
import { Icon } from "./Icon";

const TOP = floors.length, LIVED = floors.filter((f) => f.homes.length).map((f) => f.level), LOW = Math.min(...LIVED), HIGH = Math.max(...LIVED);
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
/** height of the marker in pixels, larger on tall displays */
const carOf = (H: number) => clamp(H * 0.05, 40, 64);

/** the least height at which every floor can carry its number */
const ROW = 12;

/** Where a height in the tower (0 is the ground, TOP the roof) sits on the strip. On a short screen the strip opens up around the chosen floor, so its neighbours stay easy to read and tap. */
const scale = (H: number, focus: number | null) => {
  const per = H / TOP, k = focus === null || per >= ROW ? 0 : clamp(24 / per - 1, 0, 2.2), g = (x: number) => ((k + 1) * x) / (k * x + 1);
  return (u: number) => {
    if (focus === null || !k) return u * per;
    const p = focus * per;
    return u >= focus ? p + (H - p) * g((u - focus) / (TOP - focus)) : p - p * g((focus - u) / focus);
  };
};

type Which = "main" | "second";
type Props = {
  /** homes to point out on each floor */ counts: Map<number, number>;
  value: number | null; /** a second marker, for comparing */ second?: number | null;
  /** open the strip up around the chosen floor */ zoom?: boolean; /** buttons for one floor up and down */ steps?: boolean;
  /** what the marker says next to the floor number */ say?: (count: number) => string;
  /** a card beside the strip about the floor under the finger */ preview?: (floor: number, dragging: boolean) => ReactNode;
  onHover?: (floor: number | null) => void; onPick: (floor: number, which: Which) => void; /** every floor passed while the marker is dragged */ onSlide?: (floor: number) => void;
  className?: string;
};

/** The tower as a lift: drag the marker, tap any floor, or go one floor at a time. The green part of a floor is the share of its homes that `counts` points out. */
export function Lift({ counts, value, second = null, zoom = true, steps = true, say = (c) => `${c} left`, preview, onHover, onPick, onSlide, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null), held = useRef<{ y: number; off: number; moved: boolean; which: Which } | null>(null);
  const [H, setH] = useState(0), [drag, setDrag] = useState<{ u: number; which: Which } | null>(null), [peek, setPeek] = useState<number | null>(null);
  useEffect(() => { const el = box.current!, o = new ResizeObserver(() => setH(el.clientHeight)); o.observe(el); return () => o.disconnect(); }, []);

  const CAR = carOf(H), main = drag?.which === "main" ? drag.u : value === null ? null : value - 0.5;
  const p = scale(H, zoom ? main : null), floorOf = (u: number) => clamp(Math.floor(u) + 1, LOW, HIGH);
  const sub = drag?.which === "second" ? drag.u : second === null ? null : second - 0.5;
  const place = (u: number) => clamp(p(u), CAR / 2, Math.max(H - CAR / 2, CAR / 2));
  const up = (e: React.PointerEvent) => H - (e.clientY - box.current!.getBoundingClientRect().top);
  const on = (h: number, u: number | null) => u !== null && Math.abs(h - place(u)) < CAR / 2;
  const hit = (h: number) => {
    if (value !== null && on(h, main)) return value;
    if (second !== null && on(h, sub)) return second;
    for (let n = 1; n < TOP; n++) if (h < p(n)) return n;
    return TOP;
  };
  const point = (n: number | null) => { setPeek(n); onHover?.(n); };
  const ok = (n: number) => n >= LOW && n <= HIGH;

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    const h = up(e), which: Which = second !== null && on(h, sub) && !on(h, main) ? "second" : "main", u = which === "second" ? sub : main;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = { y: h, off: u !== null && on(h, u) ? h - place(u) : 0, moved: false, which };
    point(hit(h));
  };
  /** the height the held marker is at; read from the finger itself, so a slow screen cannot leave it behind */
  const heldAt = (h: number, d: { off: number }) => clamp(((h - d.off) / H) * TOP, LOW - 0.5, HIGH - 0.5);
  const move = (e: React.PointerEvent) => {
    const h = up(e), d = held.current;
    if (!d) { if (e.pointerType === "mouse") { const n = hit(h); if (n !== peek) point(n); } return; }
    if (!d.moved && Math.abs(h - d.y) < 5) return;
    d.moved = true;
    const u = heldAt(h, d);
    setDrag({ u, which: d.which });
    const n = floorOf(u); if (n !== peek) { point(n); onSlide?.(n); }
  };
  const drop = (e: React.PointerEvent) => {
    const d = held.current; if (!d) return;
    held.current = null; const h = up(e), n = d.moved || Math.abs(h - d.y) >= 5 ? floorOf(heldAt(h, d)) : hit(h); setDrag(null); point(null);
    if (ok(n)) onPick(n, d.which);
  };
  const keys = (e: React.KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5, Home: -TOP, End: TOP }[e.key], from = value ?? LOW;
    if (by) { e.preventDefault(); const n = clamp(from + by, LOW, HIGH); if (steps) onPick(n, "main"); else onHover?.(n); }
    if (e.key === "Enter" && value !== null && ok(value)) onPick(value, "main");
  };

  const shown = drag?.which === "main" ? floorOf(drag.u) : value, other = drag?.which === "second" ? floorOf(drag.u) : second;
  const cars = [main, sub].filter((u) => u !== null).map(place);
  // numbers never run into each other: every fifth floor first, then whatever still fits
  const marks: number[] = [], mid = (n: number) => p(n - 0.5);
  for (const n of [...floors.map((f) => f.level)].sort((a, b) => Number(b % 5 === 0) - Number(a % 5 === 0) || a - b))
    if (H && marks.every((m) => Math.abs(mid(m) - mid(n)) >= ROW - 0.01) && cars.every((c) => Math.abs(c - mid(n)) > CAR / 2 + 5)) marks.push(n);
  const about = peek !== null && (peek !== value || drag) && preview ? preview(peek, !!drag) : null, tip = peek === null ? 0 : drag ? place(drag.u) : clamp(mid(peek), 0, H);

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {steps && <button className="choice grid !min-h-11 flex-none place-items-center !px-0 disabled:opacity-35" disabled={value === null || value >= HIGH} onClick={() => value !== null && onPick(value + 1, "main")} aria-label="One floor up"><Icon name="up" size={22} /></button>}
      <div
        ref={box} className="group relative min-h-0 flex-1 cursor-pointer touch-none select-none" role="slider" tabIndex={0} aria-label="Floor" aria-orientation="vertical" aria-valuemin={LOW} aria-valuemax={HIGH} aria-valuenow={value ?? LOW}
        aria-valuetext={value === null ? "No floor chosen" : [`Floor ${value}`, say(counts.get(value) ?? 0)].filter(Boolean).join(", ")} data-drag={drag ? true : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => { held.current = null; setDrag(null); point(null); }} onPointerLeave={() => { if (!held.current) point(null); }} onKeyDown={keys}
      >
        {H > 0 && floors.map(({ level: n, homes, name }) => {
          const h = p(n) - p(n - 1), c = counts.get(n) ?? 0, hot = n === peek, thick = clamp(h - 2, 1.2, Math.max(14, h * 0.5));
          return (
            <span key={n} className="pointer-events-none absolute inset-x-0 flex items-center gap-1.5 transition-[bottom,height] duration-300 ease-out group-data-drag:transition-none" style={{ bottom: p(n - 1), height: h }}>
              <span className="w-[1.75em] flex-none text-right text-[clamp(11.5px,0.68vw,18px)] leading-none tabular-nums" style={{ fontWeight: hot ? 700 : 500, color: hot || c ? "var(--fg)" : "var(--soft)", opacity: hot || c ? 1 : 0.7 }}>{marks.includes(n) || (hot && h > 9) ? n : ""}</span>
              {homes.length || h < ROW ? (
                <span className="relative flex-1 overflow-hidden rounded-[4px] transition-colors" style={{ height: thick, background: hot ? "color-mix(in srgb, var(--fg) 34%, transparent)" : "var(--press)" }}>
                  <span className="absolute inset-y-0 left-0 rounded-[4px] bg-open transition-[width] duration-300" style={{ width: `${homes.length ? (c / homes.length) * 100 : 0}%` }} />
                </span>
              ) : <span className="flex-1 overflow-hidden whitespace-nowrap text-[clamp(11px,0.64vw,17px)] leading-none text-soft">{name.split(" ")[0]}</span>}
            </span>
          );
        })}
        {H > 0 && other !== null && sub !== null && <Car second size={CAR} y={place(sub)} floor={other} text={say(counts.get(other) ?? 0)} />}
        {H > 0 && shown !== null && main !== null && <Car size={CAR} y={place(main)} floor={shown} text={floorAt(shown)?.homes.length ? say(counts.get(shown) ?? 0) : ""} />}
        {about && (
          <>
            <i className="pointer-events-none absolute right-[calc(100%+13px)] z-10 h-4 w-4 translate-y-1/2 rotate-45 rounded-[3px] bg-[var(--sheet)]" style={{ bottom: tip }} />
            <div className="pointer-events-none absolute right-[calc(100%+20px)] translate-y-1/2" style={{ bottom: clamp(tip, 130, Math.max(H - 130, 130)) }}><div className="panel sheet shadow-[0_12px_40px_rgb(35_27_22/.28)]">{about}</div></div>
          </>
        )}
      </div>
      {steps && <button className="choice grid !min-h-11 flex-none place-items-center !px-0 disabled:opacity-35" disabled={value === null || value <= LOW} onClick={() => value !== null && onPick(value - 1, "main")} aria-label="One floor down"><Icon name="down" size={22} /></button>}
    </div>
  );
}

function Car({ y, size, floor, text, second }: { y: number; size: number; floor: number; text: string; second?: boolean }) {
  return (
    <span className="lift-car" data-second={second} style={{ bottom: y, height: size }}>
      <b>{floor}</b>{text && <span>{text}</span>}
    </span>
  );
}
