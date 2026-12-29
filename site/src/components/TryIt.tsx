"use client";
import { useEffect, useRef, useState } from "react";
import { type Extraction, judge, loadSutr, read, type Verdict } from "@/lib/sutr";
import { rupees } from "@/lib/run";

type Load = "idle" | "loading" | "ready" | "failed";

export function TryIt() {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<Load>("idle");
  const load = () => {
    setState("loading");
    loadSutr().then(() => setState("ready"), () => setState("failed"));
  };
  // The Go module is about 2 MB, so fetch it only when the visitor gets close.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      load();
    }, { rootMargin: "600px" });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="try">
      <Reader ready={state === "ready"} />
      <Judge ready={state === "ready"} />
      {state !== "ready" && (
        <p className="loading" role="status">
          {state === "failed"
            ? <>The Go code did not load. <button className="link" onClick={load}>Try again</button></>
            : "Loading the Go code…"}
        </p>
      )}
    </div>
  );
}

const samples: { name: string; text: string; en: string; wrong?: string }[] = [
  { name: "Finished work", text: "Rafiq ne M0052 ke 110 kurte wapas diye", en: "Rafiq returned 110 kurtas from M0052." },
  { name: "Some damaged", text: "Salma ne M0053 ke 38 kurte wapas diye, 2 kharab", en: "Salma returned 38 kurtas from M0053. 2 are damaged." },
  { name: "Not sure how many", text: "Nasreen: M0055 wapas bhej diya, 92 ke aas paas", en: "M0055 is sent back, about 92." },
  { name: "Broken machine", text: "M0053 mein machine kharab ho gayi, baaki 50 nahi ho payega", en: "The machine on M0053 broke. The other 50 can’t be done." },
  { name: "Not sent yet", text: "lot M0057 ka 80 m kapda abhi wapas nahi bheja hai", en: "The 80 m of cloth from lot M0057 has not been sent back yet.",
    wrong: "Wrong. The message says the cloth has not been sent. The reader misses the word “nahi” (not)." },
  { name: "1,106 m", text: "lot M0061 ka 1,106 m kapda dye hoke wapas bhej diya", en: "1,106 m of cloth from lot M0061 is dyed and sent back.",
    wrong: "Wrong. It is 1,106 m. The reader starts counting after the comma." },
];
const meaning: Record<Extraction["intent"], string> = {
  LOT_RETURN: "Work has come back", VENDOR_BILL: "Someone is asking to be paid", DELIVERY_CONFIRMED: "The buyer has the goods",
  ISSUE_REPORT: "There is a problem", ETA_UPDATE: "News about when it will be ready", UNKNOWN: "It can’t tell",
};

function Reader({ ready }: { ready: boolean }) {
  const [text, setText] = useState(samples[0].text);
  const sample = samples.find((s) => s.text === text);
  const e = ready && text.trim() ? read(text) : null;
  const unit = /\d\s*m\b/i.test(text) ? "m" : "pieces";
  const facts: [string, string][] = e
    ? ([
        ["Lot", e.lot_code], ["Order", e.order_code],
        ["Returned", e.returned_units ? `${e.returned_units.toLocaleString("en-IN")} ${unit}` : undefined],
        ["Damaged", e.rejected_units ? `${e.rejected_units} ${unit}` : undefined],
        ["Amount", e.amount_paise ? rupees(e.amount_paise / 100) : undefined],
      ].filter((f) => f[1]) as [string, string][])
    : [];
  return (
    <section className="tool">
      <h3>Read a WhatsApp message</h3>
      <p>
        This is the reader that works without an AI model. sutr uses it when there is no key, or when the model doesn’t
        answer. Pick a message, or write your own.
      </p>
      <div className="picks">
        {samples.map((s) => (
          <button key={s.name} aria-pressed={s.text === text} className={s.wrong ? "bug" : undefined} onClick={() => setText(s.text)}>{s.name}</button>
        ))}
      </div>
      <label>
        <span className="sr">Message</span>
        <textarea rows={2} value={text} onChange={(ev) => setText(ev.target.value)} spellCheck={false} />
      </label>
      <p className="en">{sample?.en ?? " "}</p>
      <div className="answer" aria-live="polite">
        {e && (
          <>
            <h4>{meaning[e.intent] ?? e.intent}</h4>
            {facts.length > 0 && <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            <div className="sure"><i style={{ width: `${e.overall * 100}%` }} /><b /></div>
            <p>
              {Math.round(e.overall * 100)}% sure.{" "}
              {e.overall >= 0.8 ? "At 80% or more, sutr acts on it without asking." : "Below 80%, a person has to look at it."}
            </p>
            {sample?.wrong && <p className="fail">{sample.wrong}</p>}
          </>
        )}
      </div>
    </section>
  );
}

const agents = [["procurement", "Purchase"], ["ops", "Ops"], ["comms", "Comms"], ["finance", "Finance"]] as const;
const tailors = [
  { name: "Rafiq", role: "tailor", rework: 0 }, { name: "Bablu", role: "tailor", rework: 75 }, { name: "Imran", role: "embroiderer", rework: 0 },
];
const decision: Record<Verdict["decision"], string> = {
  ALLOW: "Allowed", NEED_APPROVAL: "The owner decides", DENY_REPLAN: "Sent back to the agent", BLOCK_FATAL: "Blocked",
};

function Judge({ ready }: { ready: boolean }) {
  const [job, setJob] = useState<"cloth" | "lot">("cloth");
  const [agent, setAgent] = useState("procurement");
  const [trusted, setTrusted] = useState(true);
  const [meters, setMeters] = useState(900);
  const [spent, setSpent] = useState(0);
  const [to, setTo] = useState(tailors[0]);

  const base = { AgentName: agent, SenderRole: "owner", TaintLevel: trusted ? "TRUSTED" : "UNTRUSTED_EXTERNAL", DailySpendUsedPaise: spent * 100 };
  const v = ready
    ? judge(job === "cloth"
        ? { ...base, tool: "raise_purchase_order", Args: { sku: "cambric-ivory", meters, supplier_name: "Surat Textile Mills", reason: "stock" } }
        : { ...base, tool: "reassign_lot_cas", Args: { lot_code: "M0053", to_karigar: to.name, reason: "late", expected_version: 1 },
            TargetLotStatus: "ISSUED", StageRequiredRole: "tailor", TargetKarigarRole: to.role, TargetKarigarName: to.name, ReworkPct: to.rework })
    : null;
  const pick = (j: typeof job) => {
    setJob(j);
    setAgent(j === "cloth" ? "procurement" : "ops");
  };
  return (
    <section className="tool">
      <h3>Ask for something as an agent</h3>
      <p>
        Agents can’t act by themselves. Each request goes through these rules first, and the rules are ordinary Go code
        with no AI in them.
      </p>
      <fieldset>
        <legend>The request</legend>
        <button aria-pressed={job === "cloth"} onClick={() => pick("cloth")}>Buy cloth</button>
        <button aria-pressed={job === "lot"} onClick={() => pick("lot")}>Give a stitching lot to someone else</button>
      </fieldset>
      <fieldset>
        <legend>Which agent asks</legend>
        {agents.map(([id, name]) => <button key={id} aria-pressed={agent === id} onClick={() => setAgent(id)}>{name}</button>)}
      </fieldset>
      <fieldset>
        <legend>What started it</legend>
        <button aria-pressed={trusted} onClick={() => setTrusted(true)}>The owner</button>
        <button aria-pressed={!trusted} onClick={() => setTrusted(false)}>A WhatsApp message</button>
      </fieldset>
      {job === "cloth" ? (
        <>
          <label className="slide">Cloth <output>{meters.toLocaleString("en-IN")} m, {rupees(meters * 120)}</output>
            <input type="range" min={50} max={1500} step={50} value={meters} onChange={(e) => setMeters(+e.target.value)} />
          </label>
          <label className="slide">Already spent today <output>{rupees(spent)}</output>
            <input type="range" min={0} max={120000} step={6000} value={spent} onChange={(e) => setSpent(+e.target.value)} />
          </label>
        </>
      ) : (
        <fieldset>
          <legend>Give it to</legend>
          {tailors.map((k) => (
            <button key={k.name} aria-pressed={to === k} onClick={() => setTo(k)}>{k.name}, {k.role}, {k.rework}% rework</button>
          ))}
        </fieldset>
      )}
      <div className={`answer ${v?.decision ?? ""}`} aria-live="polite">
        {v && (
          <>
            <h4>{decision[v.decision]}</h4>
            {v.decision === "ALLOW"
              ? <p>It goes ahead without asking anyone.</p>
              : <p className="said">{v.message}</p>}
            {v.approval_question && <p>The owner is asked: “{v.approval_question}”</p>}
            {v.suggested_fix && <p>The agent is told: “{v.suggested_fix}”</p>}
          </>
        )}
      </div>
    </section>
  );
}
