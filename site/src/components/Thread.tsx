"use client";
import { useEffect, useRef } from "react";
import { beats, clock, run, rupees } from "@/lib/run";
import type { Replay } from "@/lib/useReplay";

// The order drawn as a thread. Time runs left to right at a constant scale, so
// the picture is also the timeline. Everything is placed from the recorded
// times; only the vertical lanes are chosen by hand.
const W = 1240;
const H = 322;
const X0 = 92;
const PX = (W - X0 - 28) / run.end;
const x = (t: number) => X0 + t * PX;
const OWNER = 22;
const MID = 136;
const CLOTH = 246;
const SERVER = 300;

/** Height of a strand over time: flat between the given points, eased across them. */
type Bend = [t: number, y: number];
const yAt = (bends: Bend[], t: number) => {
  if (t <= bends[0][0]) return bends[0][1];
  for (let i = 1; i < bends.length; i++) {
    const [t1, y1] = bends[i];
    if (t < t1) {
      const [t0, y0] = bends[i - 1];
      const k = (t - t0) / (t1 - t0);
      return y0 + (y1 - y0) * k * k * (3 - 2 * k);
    }
  }
  return bends[bends.length - 1][1];
};

interface Strand { from: number; to: number; bends: Bend[]; pieces: number; kind?: "wait" | "cloth" }

const paid = (lot: string) => run.payouts.find((p) => p.lot === lot)!;
const lot = (c: string) => run.lots.find((l) => l.code === c)!;
const sewn = 71.44; // stitching complete, embroidery starts
const RAFIQ = MID - 62, RAFIQ2 = MID, SALMA = MID + 56, IMRAN = MID - 42, NASREEN = MID + 42;

const strands: Strand[] = [
  { from: 0, to: 17.97, bends: [[0, MID]], pieces: 200 },
  { from: 31.98, to: 32.3, bends: [[0, MID]], pieces: 200 },
  { from: 32.3, to: paid("M0052").recorded, bends: [[32.3, MID], [38, RAFIQ]], pieces: 110 },
  { from: 32.3, to: paid("M0053").recorded, bends: [[32.3, MID], [38, SALMA]], pieces: 90 },
  { from: lot("M0054").from, to: paid("M0054").recorded, bends: [[lot("M0054").from, SALMA], [62.5, RAFIQ2]], pieces: 50 },
  { from: paid("M0052").recorded, to: sewn, bends: [[66, RAFIQ], [sewn, MID]], pieces: 110, kind: "wait" },
  { from: paid("M0053").recorded, to: sewn, bends: [[66, SALMA], [sewn, MID]], pieces: 38, kind: "wait" },
  { from: sewn, to: paid("M0055").recorded, bends: [[sewn, MID], [77, IMRAN]], pieces: 106 },
  { from: sewn, to: paid("M0056").recorded, bends: [[sewn, MID], [77, NASREEN]], pieces: 92 },
  { from: paid("M0056").recorded, to: 144.5, bends: [[139.5, NASREEN], [144.5, MID]], pieces: 92, kind: "wait" },
  { from: 144.48, to: 162.2, bends: [[144.48, IMRAN], [147.5, MID]], pieces: 198 },
  { from: 144.8, to: 188.9, bends: [[0, CLOTH]], pieces: 60, kind: "cloth" },
];

const path = (s: Strand) => {
  const points: string[] = [];
  for (let t = s.from; t < s.to; t += 0.4) points.push(`${x(t).toFixed(1)} ${yAt(s.bends, t).toFixed(1)}`);
  points.push(`${x(s.to).toFixed(1)} ${yAt(s.bends, s.to).toFixed(1)}`);
  return "M" + points.join("L");
};
const weight = (s: Strand) => (s.kind === "wait" ? 1.6 : 3 + s.pieces / 30);

const labels: { t: number; y: number; name: string; note: string; below?: boolean }[] = [
  { t: 0.6, y: MID, name: "The dyer", note: "320 m" },
  { t: 39, y: RAFIQ, name: "Rafiq", note: "110" },
  { t: 39, y: SALMA, name: "Salma", note: "90", below: true },
  { t: 62, y: RAFIQ2, name: "Rafiq", note: "50" },
  { t: 78, y: IMRAN, name: "Imran", note: "106" },
  { t: 78, y: NASREEN, name: "Nasreen", note: "92", below: true },
  { t: 147.6, y: MID, name: "Sunita", note: "198" },
];
/** Amounts that would sit on another strand go below their knot instead. */
const amountBelow = new Set(["M0053", "M0054", "M0057"]);
const cuts = [17.97, 31.98];

export function Thread({ replay }: { replay: Replay }) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clip = useRef<SVGRectElement>(null);
  const head = useRef<SVGGElement>(null);
  const needles = useRef<(SVGGElement | null)[]>([]);
  const { onFrame, now, seek } = replay;

  useEffect(() => {
    const move = (t: number) => {
      clip.current?.setAttribute("width", String(x(t)));
      head.current?.setAttribute("transform", `translate(${x(t)} 0)`);
      strands.forEach((s, i) => {
        const n = needles.current[i];
        if (!n) return;
        const on = t > s.from && t < s.to;
        n.style.opacity = on ? "1" : "0";
        if (!on) return;
        const y = yAt(s.bends, t);
        const slope = (yAt(s.bends, t + 0.4) - y) / (0.4 * PX);
        n.setAttribute("transform", `translate(${x(t)} ${y}) rotate(${(Math.atan(slope) * 180) / Math.PI})`);
      });
      // On narrow screens the picture is wider than the box, so follow the needle.
      if (box.current && svg.current) {
        const view = box.current.clientWidth;
        const full = svg.current.clientWidth;
        const at = (x(t) / W) * full;
        const shift = Math.max(0, Math.min(full - view, at - view * 0.62));
        svg.current.style.transform = `translateX(${-shift}px)`;
      }
    };
    const stop = onFrame(move);
    return stop;
  }, [onFrame]);

  const seekTo = (e: React.MouseEvent) => {
    const r = svg.current!.getBoundingClientRect();
    seek((((e.clientX - r.left) / r.width) * W - X0) / PX);
  };
  const shown = (t: number) => (now >= t ? "on" : "off");
  const dead = run.workers[0].to!;
  const back = run.workers[1].from;

  return (
    <div className="thread" ref={box}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" onClick={seekTo}
        aria-label="The order drawn as a thread from left to right. It splits between karigars, stops while the server is down, and joins again before delivery.">
        <defs>
          <clipPath id="sewn"><rect ref={clip} x="0" y="0" width="0" height={H} /></clipPath>
        </defs>

        {/* The plan, in tailor's chalk */}
        <g className="chalk">
          {strands.map((s, i) => <path key={i} d={path(s)} />)}
          <path d={`M${x(cuts[0])} ${MID}L${x(cuts[1])} ${MID}`} />
          <path d={`M${x(0)} ${SERVER}L${x(run.end)} ${SERVER}`} />
          <path d={`M${x(0)} ${OWNER}L${x(run.end)} ${OWNER}`} />
        </g>
        <g className="lanes">
          <text x="0" y={OWNER + 4}>Owner</text>
          <text x="0" y={MID + 4}>The order</text>
          <text x="0" y={CLOTH + 4}>Buying cloth</text>
          <text x="0" y={SERVER + 4}>Server</text>
        </g>

        {/* What has actually happened */}
        <g clipPath="url(#sewn)">
          {strands.map((s, i) => (
            <g key={i} className={s.kind ?? "work"}>
              {s.kind !== "wait" && <path className="dent" d={path(s)} strokeWidth={weight(s) + 1.5} />}
              <path className="stitch" d={path(s)} strokeWidth={weight(s)} />
            </g>
          ))}
          <path className="server" d={`M${x(0)} ${SERVER}L${x(dead)} ${SERVER}`} />
          <path className="server" d={`M${x(back)} ${SERVER}L${x(run.end)} ${SERVER}`} />
          {run.asks.map((a) => (
            <path key={a.t} className="ask" d={`M${x(a.t)} ${OWNER}L${x(a.answered)} ${OWNER}`} />
          ))}
        </g>

        {labels.map((l) => (
          <text key={l.name + l.t} className={`who ${shown(l.t - 1)}`} x={x(l.t)} y={l.y + (l.below ? 25 : -14)}>
            {l.name} <tspan>{l.note}</tspan>
          </text>
        ))}

        {/* The crash */}
        <g className={`crash ${shown(dead)}`}>
          <path d={`M${x(dead) + 9} ${MID - 15}l6 8l-9 5l8 7l-7 9`} />
          <path className="dash" d={`M${x(dead) + 10} ${MID + 22}V${SERVER - 10}`} />
          <path d={`M${x(dead) + 5} ${SERVER - 5}l10 10m0 -10l-10 10`} />
          <text x={x(dead) + 20} y={SERVER - 30}>Server killed</text>
          <text x={x(dead) + 20} y={SERVER - 14} className="small">₹12,008 sent, not written down</text>
        </g>
        <g className={`again ${shown(26.9)}`}>
          <circle cx={x(26.9)} cy={MID} r="5" />
          <text x={x(26.9)} y={MID + 25} textAnchor="middle">asked again</text>
        </g>

        {/* The stranger */}
        <g className={`crash ${shown(82.7)}`}>
          <path className="dash" d={`M${x(82.7)} ${SERVER - 14}V${NASREEN + 40}`} />
          <path d={`M${x(82.7) - 8} ${NASREEN + 34}h16`} />
          <text x={x(82.7) + 12} y={CLOTH + 14}>Fake message, turned down</text>
        </g>

        {/* The bug */}
        <g className={`crash ${shown(144.48)}`}>
          <circle cx={x(144.48)} cy={IMRAN} r="12" />
          <text x={x(144.48) - 18} y={IMRAN - 15} textAnchor="end">Paid to Imran, finished by Nasreen</text>
        </g>

        {run.payouts.map((p) => {
          const s = strands.find((s) => s.from < p.sent && s.to >= p.sent && s.kind === undefined && Math.abs(s.to - p.recorded) < 0.1)
            ?? strands.find((s) => s.from < p.sent && s.to >= p.sent && !s.kind)!;
          const y = yAt(s.bends, p.sent);
          return (
            <g key={p.ref} className={`knot ${shown(p.sent)}`}>
              <circle cx={x(p.sent)} cy={y} r="6.5" />
              {amountBelow.has(p.lot)
                ? <text x={x(p.sent)} y={y + 25} textAnchor="middle">{rupees(p.amount)}</text>
                : <text x={x(p.sent) + 2} y={y - 14}>{rupees(p.amount)}</text>}
            </g>
          );
        })}
        <g className={`knot end ${shown(162.19)}`}>
          <circle cx={x(162.2)} cy={MID} r="9" />
          <text x={x(162.2) + 16} y={MID + 5}>198 delivered</text>
        </g>
        {run.orders.map((o) => (
          <g key={o.code} className={`knot cloth ${shown(o.t)}`}>
            <circle cx={x(o.t)} cy={CLOTH} r="5" />
            <text x={x(o.t)} y={CLOTH - 12} textAnchor="middle">{o.meters} m</text>
          </g>
        ))}

        {strands.map((s, i) => s.kind !== "wait" && (
          <g key={i} ref={(n) => { needles.current[i] = n; }} className="needle" style={{ opacity: 0 }}>
            <path d="M-2 0Q0 -4 8 -3.6L62 -0.8L68 0L62 0.8L8 3.6Q0 4 -2 0Z" />
            <ellipse cx="9" cy="0" rx="6" ry="1.7" />
          </g>
        ))}
        <g ref={head} className="head"><path d={`M0 16V${H - 18}`} /></g>
      </svg>
    </div>
  );
}

/** Slider and chapter marks. The slider covers the same seconds as the thread. */
export function Scrubber({ replay }: { replay: Replay }) {
  const input = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const { onFrame } = replay;
  useEffect(() => onFrame((t) => {
    if (input.current) {
      input.current.value = String(t);
      input.current.style.setProperty("--at", `${(t / run.end) * 100}%`);
    }
    if (time.current) time.current.textContent = clock(t);
  }), [onFrame]);

  return (
    <div className="controls">
      <button className="play" onClick={replay.toggle}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          {replay.playing ? <path d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z" /> : <path d="M5 2.5v15l12-7.5z" />}
        </svg>
        {replay.playing ? "Pause" : replay.ended ? "Play again" : "Play"}
      </button>
      <input ref={input} type="range" min={0} max={run.end} step={0.1} defaultValue={0}
        aria-label="Seconds after the order was placed" onChange={(e) => replay.seek(Number(e.target.value))} />
      <span className="time"><span ref={time}>0:00.0</span> after the order</span>
    </div>
  );
}

export function Chapters({ replay }: { replay: Replay }) {
  const list = useRef<HTMLOListElement>(null);
  const { beat } = replay;
  useEffect(() => {
    const el = list.current?.children[beat] as HTMLElement | undefined;
    if (el && list.current) list.current.scrollTo({ left: el.offsetLeft - 24, behavior: "smooth" });
  }, [beat]);
  return (
    <ol className="chapters" ref={list}>
      {beats.map((b, i) => (
        <li key={b.short}>
          <button aria-current={i === beat ? "step" : undefined} className={b.bug ? "bug" : undefined}
            onClick={() => replay.seek(b.from + 0.001)}>{b.short}</button>
        </li>
      ))}
    </ol>
  );
}
