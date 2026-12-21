"use client";
import { useEffect, useRef } from "react";

/** Pinch, wheel and drag on anything inside. */
export function ZoomPane({ children, className = "", pad = "0" }: { children: React.ReactNode; className?: string; pad?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, s = { x: 0, y: 0, k: 1 }, pts = new Map<number, [number, number]>();
    let pinch = 0, moved = 0;
    const place = () => {
      const mx = (el.clientWidth * (s.k - 1)) / 2 + 40, my = (el.clientHeight * (s.k - 1)) / 2 + 40;
      s.x = Math.min(Math.max(s.x, -mx), mx); s.y = Math.min(Math.max(s.y, -my), my);
      inner.current!.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.k})`;
    };
    const zoom = (f: number, cx: number, cy: number) => {
      const r = el.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
      const k = Math.min(Math.max(s.k * f, 1), 6), q = k / s.k;
      s.x = px - (px - s.x) * q; s.y = py - (py - s.y) * q; s.k = k; place();
    };
    const down = (e: PointerEvent) => { pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; if (pts.size === 1) moved = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy);
      if (pts.size === 1) { s.x += dx; s.y += dy; place(); return; }
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch = d;
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
    const click = (e: MouseEvent) => { if (moved > 10) { e.stopPropagation(); e.preventDefault(); } };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY); };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel); el.removeEventListener("click", click, true);
    };
  }, []);
  return (
    <div ref={box} className={`touch-none overflow-hidden ${className}`}>
      <div ref={inner} className="flex h-full w-full items-center justify-center" style={{ padding: pad }}>{children}</div>
    </div>
  );
}
