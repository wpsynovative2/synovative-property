"use client";
import type { PageFlip } from "page-flip";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { rustle } from "@/lib/paper";
import { Pages } from "../brochure/Pages";
import { Icon } from "../ui/Icon";

/** page proportions: landscape, as wide as 3 by 2 */
const RATIO = 1.5;
const ZOOM = 1.7;

/**
 * The brochure as a book whose pages curl when turned: drag a corner, swipe, tap a page, use the arrows or the keyboard.
 * React renders the pages once, out of sight; the book works on copies of them in an element it owns and removes itself.
 */
export function Brochure() {
  const stage = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), source = useRef<HTMLDivElement>(null);
  const book = useRef<PageFlip | null>(null), at = useRef(0), sound = useRef(true);
  const [size, setSize] = useState({ w: 0, h: 0 }), [page, setPage] = useState(0), [count, setCount] = useState(0), [zoom, setZoom] = useState(false), [loud, setLoud] = useState(true);
  // one page at a time on an upright screen, two side by side otherwise
  const single = size.h > 0 && size.w / size.h < 1.25;
  const fit = single ? Math.min(size.w, size.h * RATIO) : Math.min(size.w, size.h * RATIO * 2), width = Math.floor(fit * (zoom ? ZOOM : 1));

  useLayoutEffect(() => {
    const el = stage.current!, ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // build the book; build it again only when it changes between one page and two
  const ready = size.w > 0;
  useEffect(() => {
    if (!ready) return;
    let gone = false, made: PageFlip | null = null;
    void import("page-flip").then(({ PageFlip }) => {
      if (gone || !host.current || !source.current) return;
      const root = document.createElement("div");
      host.current.appendChild(root);
      const pages = Array.from(source.current.children, (n) => n.cloneNode(true) as HTMLElement);
      made = new PageFlip(root, {
        width: 1200, height: 1200 / RATIO, size: "stretch", minWidth: single ? 100000 : 1, maxWidth: 6000, minHeight: 1, maxHeight: 6000,
        showCover: true, usePortrait: true, drawShadow: true, maxShadowOpacity: 0.45, flippingTime: 900, startPage: at.current,
        mobileScrollSupport: false, showPageCorners: true, disableFlipByClick: false, swipeDistance: 30, autoSize: true,
      });
      made.on("init", () => { setCount(made!.getPageCount()); setPage(made!.getCurrentPageIndex()); });
      made.on("flip", (e) => { at.current = e.data; setPage(e.data); });
      made.on("changeState", (e) => { if (e.data === "flipping" && sound.current) rustle(0.45); });
      made.loadFromHTML(pages);
      // the book asks for a minimum width to force one page; the space it really has is set by the host
      root.style.minWidth = ""; root.style.minHeight = "";
      book.current = made;
    });
    return () => { gone = true; made?.destroy(); book.current = null; };
  }, [ready, single]);

  // a new size for the host: let the book measure again, and keep a zoomed book centred
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      book.current?.update();
      const s = scroller.current;
      if (s) { s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; s.scrollTop = (s.scrollHeight - s.clientHeight) / 2; }
    });
    return () => cancelAnimationFrame(id);
  }, [width]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== "range") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); book.current?.flipNext(); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); book.current?.flipPrev(); }
      if (e.key === "Home") book.current?.flip(0);
      if (e.key === "End" && count) book.current?.flip(count - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [count]);

  const inner = Math.max(count - 2, 0), last = count - 1;
  const label = !count ? "" : page === 0 ? "Cover" : page >= last ? "Back cover" : single || page + 1 >= last ? `Page ${page} of ${inner}` : `Pages ${page}–${page + 1} of ${inner}`;
  const toggleSound = () => { sound.current = !loud; setLoud(!loud); };

  return (
    <section data-dark="false" className="brochure fade absolute inset-0 z-10" aria-label="Brochure">
      <div ref={stage} className="absolute bottom-[calc(var(--gap)*2+var(--bar)+68px)] left-[calc(var(--gap)+76px)] right-[calc(var(--gap)+76px)] top-[calc(var(--gap)+86px)] max-md:left-[var(--gap)] max-md:right-[var(--gap)] max-md:bottom-[calc(var(--gap)*2+var(--bar)+128px)]">
        <div ref={scroller} className="scroll absolute inset-0 flex" style={{ overflow: zoom ? "auto" : "hidden" }}>
          <div ref={host} className="brochure-book m-auto flex-none" data-spread={!single || undefined} style={{ width }} />
        </div>
      </div>
      <button className="round absolute left-[var(--gap)] top-1/2 -translate-y-1/2 max-md:hidden" onClick={() => book.current?.flipPrev()} disabled={page === 0} aria-label="Previous page"><Icon name="left" /></button>
      <button className="round absolute right-[var(--gap)] top-1/2 -translate-y-1/2 max-md:hidden" onClick={() => book.current?.flipNext()} disabled={page >= last} aria-label="Next page"><Icon name="right" /></button>

      <div className="panel absolute bottom-[calc(var(--gap)*1.4+var(--bar))] left-1/2 flex w-[min(640px,calc(100vw-2*var(--gap)))] -translate-x-1/2 items-center gap-2 p-1.5 max-md:bottom-[calc(var(--gap)*1.4+var(--bar)+4px)]">
        <button className="round !h-11 !w-11 !shadow-none md:hidden" onClick={() => book.current?.flipPrev()} disabled={page === 0} aria-label="Previous page"><Icon name="left" size={20} /></button>
        <label className="flex min-w-0 flex-1 flex-col gap-1 px-3">
          <span className="text-[14px] font-bold tabular-nums" aria-live="polite">{label}</span>
          <input type="range" className="brochure-track" min={0} max={Math.max(last, 0)} value={page} onChange={(e) => book.current?.flip(Number(e.target.value))} aria-label="Go to page" />
        </label>
        <button className="round !h-11 !w-11 !shadow-none md:hidden" onClick={() => book.current?.flipNext()} disabled={page >= last} aria-label="Next page"><Icon name="right" size={20} /></button>
        <button className="round !h-11 !w-11 !shadow-none" onClick={() => setZoom(!zoom)} aria-pressed={zoom} aria-label={zoom ? "Zoom out" : "Zoom in"}><Icon name={zoom ? "minus" : "plus"} size={20} /></button>
        <button className="round !h-11 !w-11 !shadow-none" onClick={toggleSound} aria-pressed={loud} aria-label={loud ? "Turn page sound off" : "Turn page sound on"}><Icon name={loud ? "sound" : "mute"} size={20} /></button>
      </div>

      <div ref={source} hidden><Pages /></div>
    </section>
  );
}
