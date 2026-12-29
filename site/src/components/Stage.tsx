"use client";
import { useEffect, useRef } from "react";
import { beats, clock, run, rupees } from "@/lib/run";
import { useReplay } from "@/lib/useReplay";
import { PLAY_FROM } from "./SeeIt";
import { Chapters, Scrubber, Thread } from "./Thread";

const actor: Record<string, string> = {
  sales: "Order desk", order: "Order desk", fabric: "Cloth store", people: "Work planner", "work-order": "Work planner",
  finance: "Finance", comms: "Comms agent", ops: "Ops agent", manager: "Manager agent", procurement: "Purchase agent",
  purchase: "Purchasing", dispatch: "Dispatch", accounts: "Accounts", server: "Server",
};
const intent: Record<string, string> = {
  LOT_RETURN: "work returned", VENDOR_BILL: "a bill", ISSUE_REPORT: "a problem", DELIVERY_CONFIRMED: "delivery confirmed",
};
const agentName = (by: string) => ({ finance: "finance agent", procurement: "purchase agent", manager: "manager agent", inbox: "message reader" })[by] ?? by;

export function Stage() {
  const stage = useRef<HTMLDivElement>(null);
  const replay = useReplay(stage);
  const { now, beat, playFrom } = replay;
  useEffect(() => {
    const go = (e: Event) => playFrom((e as CustomEvent<number>).detail);
    window.addEventListener(PLAY_FROM, go);
    return () => window.removeEventListener(PLAY_FROM, go);
  }, [playFrom]);
  const b = beats[beat];

  return (
    <div ref={stage}>
      <div className="cloth">
        <div className="wide story">
          <h2>An order for 200 kurtas, run by software agents. The server dies halfway. Nobody gets paid twice.</h2>
          <p>
            A kurta is a long, loose shirt. This is one real run, played back from sutr’s own database. The server is
            killed on purpose, to show what happens to the money.
          </p>
        </div>
        <div className="wide" id="replay">
          <Thread replay={replay} />
          <div className={b.bug ? "beat bug" : "beat"}>
            <h3>{b.title}</h3>
            <p>{b.text}</p>
          </div>
          <Scrubber replay={replay} />
          <Chapters replay={replay} />
        </div>
      </div>
      <div className="wide panes">
        <Chat now={now} />
        <Log now={now} />
        <Money now={now} />
      </div>
    </div>
  );
}

type Item =
  | { key: string; t: number; kind: "msg"; m: (typeof run.messages)[number] }
  | { key: string; t: number; kind: "ask"; a: (typeof run.asks)[number] }
  | { key: string; t: number; kind: "answer"; a: (typeof run.asks)[number] };

const thread: Item[] = [
  ...run.messages.map((m, i) => ({ key: `m${i}`, t: m.t, kind: "msg" as const, m })),
  ...run.asks.map((a) => ({ key: `q${a.t}`, t: a.t, kind: "ask" as const, a })),
  ...run.asks.map((a) => ({ key: `a${a.t}`, t: a.answered, kind: "answer" as const, a })),
].sort((x, y) => x.t - y.t);

function Chat({ now }: { now: number }) {
  const shown = thread.filter((i) => i.t <= now).reverse();
  return (
    <section className="pane chat" aria-label="WhatsApp messages">
      <h3>WhatsApp</h3>
      <div className="feed" tabIndex={0}>
        {shown.map((i) => {
          if (i.kind === "msg") {
            const { m } = i;
            const stranger = m.who.startsWith("+");
            return (
              <div key={i.key} className={`msg ${m.dir}${stranger ? " stranger" : ""}`}>
                <b>{m.dir === "out" ? `sutr to ${m.who}` : stranger ? `Unknown number, ${m.who}` : m.who}</b>
                <p lang={m.en ? "hi-Latn" : undefined}>{m.text}</p>
                {m.en && <p className="en">{m.en}</p>}
                {m.read && (
                  <small>
                    Read as {intent[m.read.as] ?? m.read.as}, {Math.round(m.read.sure * 100)}% sure
                    {m.read.by === "rules" && " (by fixed rules, the AI model was unavailable)"}
                  </small>
                )}
              </div>
            );
          }
          if (i.kind === "ask")
            return (
              <div key={i.key} className="msg out owner">
                <b>sutr to the owner, from the {agentName(i.a.by)}</b>
                <p>{i.a.question}</p>
                <ul>{i.a.options.map((o) => <li key={o} className={now >= i.a.answered && o === i.a.decision ? "picked" : undefined}>{o}</li>)}</ul>
              </div>
            );
          return (
            <div key={i.key} className="msg in owner">
              <b>Vikram, the owner</b>
              <p>{i.a.decision}{i.a.note && `. ${i.a.note}`}</p>
            </div>
          );
        })}
        {shown.length === 0 && <p className="empty">No messages yet.</p>}
      </div>
    </section>
  );
}

function Log({ now }: { now: number }) {
  const shown = run.log.filter((l) => l.t <= now).reverse();
  return (
    <section className="pane log" aria-label="What sutr did">
      <h3>What sutr did</h3>
      <div className="feed" tabIndex={0}>
        {shown.map((l, i) => (
          <div key={run.log.length - shown.length + i + l.text + l.t} className={`line${l.bad ? " bad" : ""}${l.tool ? " call" : ""}`}>
            <time>{clock(l.t)}</time>
            <div>
              <b>{actor[l.by] ?? l.by}</b>{" "}
              {l.tool && <code>{l.tool}</code>} {l.text}
              {l.en && <span className="en">{l.en}</span>}
              {l.fail && <span className="fail">Refused: {l.fail}</span>}
              {l.held && <span className="held">Held: {l.held}</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Money({ now }: { now: number }) {
  const sent = run.payouts.filter((p) => p.sent <= now);
  const recorded = sent.filter((p) => p.recorded <= now);
  const sum = (ps: typeof sent) => ps.reduce((n, p) => n + p.amount, 0);
  const cloth = run.stock.findLast((s) => s.t <= now)?.have ?? 1000;
  const good = now >= 59.02 ? 198 : 200;
  const asked = run.asks.filter((a) => a.t <= now);
  const waiting = asked.filter((a) => a.answered > now).length;
  const off = sent.length !== recorded.length;
  return (
    <section className={off ? "pane money off" : "pane money"} aria-label="Payments and stock">
      <h3>Payments</h3>
      <table>
        <thead><tr><th>Paid to</th><th className="n">Amount</th><th>Bank</th><th>Books</th></tr></thead>
        <tbody>
          {run.payouts.map((p) => {
            const state = p.sent > now ? "todo" : p.recorded > now ? "half" : "done";
            return (
              <tr key={p.ref} className={state}>
                <td>{state === "todo" ? "" : p.who}</td>
                <td className="n">{state === "todo" ? "" : rupees(p.amount)}</td>
                <td>{state === "todo" ? "" : "Sent"}</td>
                <td>{state === "todo" ? "" : state === "half" ? "Pending" : "Paid"}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr><td>Total</td><td /><td>{rupees(sum(sent))}</td><td>{rupees(sum(recorded))}</td></tr>
        </tfoot>
      </table>
      <dl>
        <div><dt>Good kurtas</dt><dd>{good} of 200</dd></div>
        <div><dt>Cloth in the store</dt><dd>{cloth.toLocaleString("en-IN")} m</dd></div>
        <div className={waiting ? "wait" : undefined}>
          <dt>Questions to the owner</dt>
          <dd>{asked.length}{waiting > 0 && ", 1 waiting"}</dd>
        </div>
      </dl>
    </section>
  );
}
