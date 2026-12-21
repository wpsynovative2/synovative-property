"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { finished } from "@/data/media";
import { project } from "@/data/project";
import { useRoute } from "@/lib/route";
import { useApp } from "@/lib/store";

/**
 * The finished look. Each picture was taken from the live scene at one of its resting views, so it lines up with it to the pixel:
 * it settles in when the camera stands still at a preset hour and melts away the moment someone touches the tower.
 */
export function Finish() {
  const route = useRoute(), started = useApp((s) => s.started), rest = useApp((s) => s.rest), hour = useApp((s) => s.hour), tour = useApp((s) => s.tour), hover = useApp((s) => s.hoverFloor), wide = useApp((s) => s.wide), set = useApp((s) => s.set);
  const [loaded, setLoaded] = useState<string[]>([]), [gone, setGone] = useState(false);
  const view = !started ? "start" : route.section === "home" ? "home" : route.section === "amenities" && !route.item ? "amenities" : null;
  const now = finished.find((f) => f.view === view && (view === "start" || (rest && !tour && hover === null && Math.abs(hour - f.hour) < 0.03 && loaded.includes(f.id))));
  const on = now?.id, covers = !!now && view !== "start";
  // once the photo has settled, the scene underneath can stop drawing
  useEffect(() => { const t = setTimeout(() => set({ still: covers }), covers ? 2200 : 0); return () => clearTimeout(t); }, [covers, on, set]);
  useEffect(() => { if (!started) return; const t = setTimeout(() => setGone(true), 2600); return () => clearTimeout(t); }, [started]);
  const load = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => { const el = e.currentTarget; void el.decode().catch(() => {}).then(() => setLoaded((l) => (l.includes(id) ? l : [...l, id]))); };
  return (
    <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden>
      {finished.filter((f) => (f.view === "start" ? !gone : started && wide)).map((f) => (
        <picture key={f.id}>
          {f.small && <source media="(max-width: 699px)" srcSet={f.small} />}
          <img src={f.src} alt="" draggable={false} onLoad={load(f.id)} fetchPriority={f.view === "start" ? "high" : "low"} className="finish" data-view={f.view} data-on={on === f.id || undefined} style={{ "--at": f.at } as CSSProperties} />
        </picture>
      ))}
      <p className="finish-note" data-on={covers || undefined}>{project.imageNote}</p>
    </div>
  );
}
