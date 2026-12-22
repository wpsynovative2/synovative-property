"use client";
import { project } from "@/data/project";
import { useApp } from "@/lib/store";
import { Mark } from "../ui/Icon";

export function Start({ onBegin }: { onBegin: () => void }) {
  const ready = useApp((s) => s.ready);
  return (
    <button className="start-veil absolute inset-0 z-30 flex cursor-pointer flex-col justify-between p-[clamp(24px,5vw,84px)] text-ink disabled:cursor-progress" onClick={onBegin} disabled={!ready}>
      <Mark size={84} />
      <span className="block portrait:mt-auto portrait:mb-9">
        <span className="hero block max-w-[9ch]">{project.name}</span>
        <span className="script mt-5 block text-[clamp(30px,2.6vw,48px)]">{project.place}</span>
      </span>
      <span className="btn btn-main self-start !min-h-16 !px-9 text-[clamp(18px,1.3vw,24px)]" aria-live="polite">{ready ? "Tap to begin" : "Building the city"}</span>
      <span className="finish-note" data-on>{project.imageNote}</span>
    </button>
  );
}
