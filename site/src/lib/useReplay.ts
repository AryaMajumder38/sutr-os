"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { beats, run } from "./run";

/** Every moment at which something on screen changes. */
const moments = [
  ...run.messages.map((m) => m.t),
  ...run.asks.flatMap((a) => [a.t, a.answered]),
  ...run.log.map((l) => l.t),
  ...run.payouts.flatMap((p) => [p.sent, p.recorded]),
  ...run.stock.map((s) => s.t),
  ...run.workers.flatMap((w) => [w.from, w.to ?? 0]),
  ...beats.map((b) => b.from),
].sort((a, b) => a - b);

const countBefore = (t: number) => moments.findLastIndex((m) => m <= t);
export const beatAt = (t: number) => Math.max(0, beats.findLastIndex((b) => b.from <= t));

export interface Replay {
  /** Time of the last thing that happened. Changes only when something happens. */
  now: number;
  beat: number;
  playing: boolean;
  ended: boolean;
  toggle(): void;
  seek(t: number): void;
  playFrom(t: number): void;
  /** Called on every frame with the exact time. */
  onFrame(fn: (t: number) => void): () => void;
}

export function useReplay(stage: React.RefObject<HTMLElement | null>): Replay {
  const time = useRef(0);
  const listeners = useRef(new Set<(t: number) => void>());
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const seen = useRef(-1);

  const show = useCallback((t: number) => {
    time.current = t;
    listeners.current.forEach((fn) => fn(t));
    const n = countBefore(t);
    if (n !== seen.current) {
      seen.current = n;
      setNow(t);
    }
  }, []);

  // Start by itself, unless the visitor asked for less motion. Then show the finished run.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) show(run.end);
    else setPlaying(true);
  }, [show]);

  // Start when the replay reaches the upper part of the window, and stop when it leaves.
  useEffect(() => {
    if (!stage.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "0px 0px -60% 0px" });
    io.observe(stage.current);
    return () => io.disconnect();
  }, [stage]);

  useEffect(() => {
    if (!playing || !visible) return;
    let last = performance.now();
    let id = requestAnimationFrame(function step(at) {
      const dt = Math.min(0.1, (at - last) / 1000);
      last = at;
      const b = beats[beatAt(time.current)];
      const next = Math.min(run.end, time.current + (dt * (b.to - b.from)) / b.play);
      show(next);
      if (next >= run.end) setPlaying(false);
      else id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, visible, show]);

  const seek = useCallback((t: number) => show(Math.max(0, Math.min(run.end, t))), [show]);
  const toggle = useCallback(() => {
    if (time.current >= run.end) {
      show(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  }, [show]);
  const playFrom = useCallback((t: number) => {
    show(t);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
  }, [show]);
  const onFrame = useCallback((fn: (t: number) => void) => {
    listeners.current.add(fn);
    fn(time.current);
    return () => void listeners.current.delete(fn);
  }, []);

  return { now, beat: beatAt(now), playing, ended: now >= moments[moments.length - 1] && !playing, toggle, seek, playFrom, onFrame };
}
