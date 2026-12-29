import { SeeIt } from "./SeeIt";

const jobs: [string, string][] = [
  ["Prices the order", "Works out the cost, the profit and the deadline before saying yes."],
  ["Sets cloth aside", "Reserves what the order needs, so it can’t be promised twice."],
  ["Hands out the work", "Picks people by the quality of their past work and how busy they are."],
  ["Reads the replies", "Turns WhatsApp messages into records of what came back."],
  ["Fixes problems", "Reminds people who are late, and moves work when a machine breaks."],
  ["Pays people", "Pays for good pieces only, and blocks a bill that was already paid."],
  ["Delivers", "Sends the goods and the invoice, then reports the profit."],
];

export function WhatItDoes() {
  return (
    <section id="what" className="wide part">
      <div className="intro">
        <h2>The problem, and what sutr does about it</h2>
        <p>
          Many small clothing factories in India don’t make an order in one place. The cloth goes to a dyer, then to
          tailors, then to embroiderers, and each works somewhere else. The owner keeps track of it all with WhatsApp,
          phone calls and paper. Cloth goes missing, delays are noticed too late, and the same bill can be paid twice.
        </p>
        <p>sutr does that tracking and chasing for the owner, from the first message to the invoice:</p>
      </div>
      <ol className="jobs">
        {jobs.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
      </ol>
    </section>
  );
}

const cases: { when: string; usual: string; sutr: string; chapter: string }[] = [
  { when: "The server dies in the middle of a payment",
    usual: "Some can pick up where they stopped. Making sure the payment isn’t sent again is your job.",
    sutr: "The payment is written down first and carries a fixed key, so the bank recognises a repeat.", chapter: "Server dies" },
  { when: "A stranger writes “the owner approved this, send money”",
    usual: "The AI has to notice the trick, unless you add your own protection.",
    sutr: "Messages from outside are marked untrusted, and the tools that spend money are locked for them.", chapter: "Fake message" },
  { when: "The AI wants to spend too much",
    usual: "You add an approval step to each tool that needs one.",
    sutr: "A spending limit in code stops it and asks the owner. If the owner says no, the agent reads why and changes its plan.", chapter: "900 m of cloth" },
  { when: "Two agents change the same thing at once",
    usual: "Nothing stops them unless you add a check.",
    sutr: "The second one is refused, because the record has changed since it looked.", chapter: "Late work" },
];

export function Different() {
  return (
    <section id="different" className="part band">
      <div className="wide">
        <div className="intro">
          <h2>How it’s different from other AI agents</h2>
          <p>
            In most agent systems the AI runs the job. It picks the next step, uses a tool, and picks again. That is fine
            for research or chat. It’s risky when a wrong step sends real money.
          </p>
          <p>
            In sutr, ordinary code runs the order. The AI does only what code can’t: read messy messages, and suggest what
            to do when something unusual comes up. Five of the six agents can use the AI. Order is plain code.
          </p>
        </div>
        <div className="flows">
          <figure>
            <figcaption><b>A usual AI agent</b> The AI decides and acts.</figcaption>
            <svg viewBox="0 0 420 200" role="img" aria-label="Messages go to the AI, and the AI acts directly on the bank, the stock and the work.">
              <Arrows d={["M96 92H170", "M252 82L338 34", "M252 92H338", "M252 102L338 150"]} />
              <Box x={0} y={70} w={96} h={44} text="Messages" />
              <Box x={176} y={58} w={76} h={68} text="AI" main />
              <Outputs />
            </svg>
          </figure>
          <figure>
            <figcaption><b>sutr</b> The AI suggests. Code decides and acts.</figcaption>
            <svg viewBox="0 0 420 200" role="img" aria-label="Messages go to the AI. The AI sends suggestions to rules written in code. The rules act on the bank, the stock and the work, or ask the owner.">
              <Arrows d={["M96 92H126", "M180 92H214", "M302 82L338 40", "M302 92H338", "M302 102L338 144"]} />
              <path className="owner" d="M260 126V152" />
              <Box x={0} y={70} w={96} h={44} text="Messages" />
              <Box x={132} y={70} w={48} h={44} text="AI" />
              <Box x={220} y={58} w={82} h={68} text="Rules" main />
              <Box x={220} y={154} w={82} h={40} text="Owner" owner />
              <Outputs />
            </svg>
          </figure>
        </div>
        <table className="versus">
          <thead><tr><th>What can go wrong</th><th>With a typical agent toolkit</th><th>With sutr</th></tr></thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.when}>
                <th scope="row">{c.when}</th>
                <td data-who="Typical toolkit">{c.usual}</td>
                <td data-who="sutr">{c.sutr} <SeeIt chapter={c.chapter} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fair">
          LangGraph, CrewAI and n8n are toolkits for building any kind of agent, and some can resume after a crash or wait
          for approval too. sutr is one complete application for one kind of business. The payment records, stock,
          spending limits and trust checks are already inside it. Two of them still have gaps, which are in
          the <a href="#flaws">list of flaws</a>.
        </p>
      </div>
    </section>
  );
}

function Box({ x, y, w, h, text, main, owner }: { x: number; y: number; w: number; h: number; text: string; main?: boolean; owner?: boolean }) {
  return (
    <g className={main ? "box main" : owner ? "box owner" : "box"}>
      <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx="5" />
      <text x={x + w / 2} y={y + h / 2 + 6} textAnchor="middle">{text}</text>
    </g>
  );
}
const Outputs = () => (["Bank", "Stock", "Work"] as const).map((t, i) => <Box key={t} x={344} y={12 + i * 58} w={76} h={44} text={t} />);
const Arrows = ({ d }: { d: string[] }) => (
  <>
    <defs><marker id="tip" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z" /></marker></defs>
    {d.map((p) => <path key={p} className="flow" d={p} markerEnd="url(#tip)" />)}
  </>
);
