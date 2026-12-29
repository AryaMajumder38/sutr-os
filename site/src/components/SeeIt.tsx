"use client";
import { beats } from "@/lib/run";

export const PLAY_FROM = "sutr:play-from";

/** A link that jumps to the replay and plays one chapter of it. */
export function SeeIt({ chapter }: { chapter: string }) {
  const beat = beats.find((b) => b.short === chapter)!;
  return (
    <a href="#replay" onClick={() => window.dispatchEvent(new CustomEvent(PLAY_FROM, { detail: beat.from + 0.001 }))}>
      Watch it happen<span className="sr">: {beat.title}</span>
    </a>
  );
}
