import Image from "next/image";
import { Factory } from "@/components/Factory";
import { Different, WhatItDoes } from "@/components/Intro";
import { Stage } from "@/components/Stage";
import { TryIt } from "@/components/TryIt";
import { type Flaw, flaws, held } from "@/lib/flaws";
import { code, REPO, run } from "@/lib/run";
import agentsShot from "@/assets/app-agents.png";
import homeShot from "@/assets/app-home.png";

const key = "pay:15214cde…:dyeing";
const crash: { t: string; books: string; server: string; bank: string; state?: "dead" | "again" }[] = [
  { t: "17.85", books: "Writes down: pay the dyer ₹12,008, pending", server: "Worker 46267 is running", bank: "" },
  { t: "17.87", books: "Pending", server: `Asks the bank to pay, with the key ${key}`, bank: "Sends ₹12,008, reference UTR5308634244" },
  { t: "17.98", books: "Pending", server: "Killed, exit code 137", bank: "Sent", state: "dead" },
  { t: "20.99", books: "Pending", server: "Worker 46355 starts", bank: "Sent" },
  { t: "26.90", books: "Pending", server: "Repeats the lost step with the same key", bank: "Already sent. Returns the same reference", state: "again" },
  { t: "31.98", books: "Paid, UTR5308634244", server: "Goes on to stitching", bank: "One transfer in total" },
];

const steps: { who: string; text: React.ReactNode; detail?: React.ReactNode }[] = [
  { who: "Salma", text: "sends a message on WhatsApp.",
    detail: <><q lang="hi-Latn">Lot M0053 mein machine kharab ho gayi, 40 kurte ban jayenge, baaki 50 mujhse nahi ho payega.</q><br />The machine broke. I can finish 40 kurtas, but not the other 50.</> },
  { who: "The reader", text: "turns it into facts: a problem, lot M0053, 99% sure.",
    detail: "Gemini reads the message. If it doesn’t answer, fixed rules take over. Below 80% sure, the owner is asked." },
  { who: "The comms agent", text: "replies to Salma and passes the problem on.",
    detail: "Because this started with a message from outside, it is marked untrusted. An untrusted task may not buy goods or send money. One way around this is listed under the flaws." },
  { who: "The ops agent", text: "looks at the lot and the tailors, then asks to move 50 pieces to Rafiq.",
    detail: <code>split_lot_cas M0053, 50 pieces, to Rafiq, if still version 1</code> },
  { who: "The rules", text: "check the request and allow it.",
    detail: "May this agent do this? Is the lot still open? Is Rafiq a tailor? Is Rafiq’s rework rate under 10%? This is ordinary code with no AI in it." },
  { who: "The ledger", text: "gets two new rows: 50 off Salma’s lot, 50 on a new lot for Rafiq.",
    detail: "Rows can be added but never changed or deleted. Postgres enforces that itself." },
  { who: "Rafiq and Salma", text: "are both told on WhatsApp, 15 seconds after the message was read." },
];

function Evidence({ flaw: f }: { flaw: Flaw }) {
  return (
    <>
      <p><b>What happened.</b> {f.proof}</p>
      <p><b>The fix.</b> {f.fix}</p>
      <p className="files">
        {f.at.map(([file, line]) => (
          <a key={file} href={code(file) + (line ? `#L${line}` : "")}>{file.replace("internal/", "")}</a>
        ))}
      </p>
    </>
  );
}

export default function Page() {
  return (
    <>
      <header>
        <div className="wide">
          <a className="mark" href="#top" aria-label="sutr">sutr <span lang="hi">सूत्र</span></a>
          <nav aria-label="Page">
            <a href="#what">What it does</a>
            <a href="#different">What’s different</a>
            <a href="#replay">See it run</a>
            <a href="#try">Try it</a>
            <a href="#flaws">Flaws</a>
            <a className="button repo" href={REPO}>Code on GitHub</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <Factory />
        <WhatItDoes />
        <Different />
        <Stage />

        <section id="crash" className="wide part">
          <div className="intro">
            <h2>How it avoids paying twice</h2>
            <p>
              The dangerous moment is after the bank has sent the money and before sutr has written that down. This
              recording kills the server exactly there, on purpose.
            </p>
          </div>
          <div className="scroll" tabIndex={0} role="region" aria-label="The payment, step by step">
            <table className="ledgers">
              <thead><tr><th>Seconds</th><th>sutr’s books</th><th>The server</th><th>The bank</th></tr></thead>
              <tbody>
                {crash.map((r) => (
                  <tr key={r.t} className={r.state}>
                    <td>{r.t}</td><td data-who="Books">{r.books}</td><td data-who="Server">{r.server}</td><td data-who="Bank">{r.bank || "Knows nothing yet"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="reasons">
            <p><b>It writes the plan first.</b> The payment is in the books as “pending” before the bank is asked, so a new server can see that something was going on.</p>
            <p><b>It remembers the step.</b> Temporal, the workflow engine, keeps track of which step was running. Only that step is repeated, not the whole order.</p>
            <p><b>The key never changes.</b> Both requests carry the same key, so the bank can tell a repeat from a new payment.</p>
          </div>
          <details>
            <summary>The server’s own log of those seconds</summary>
            <pre>{run.crash.map((l) => `${l.t.toFixed(2).padStart(6)}s  ${l.pid}  ${l.line}`).join("\n")}</pre>
          </details>
        </section>

        <section id="how" className="part band">
          <div className="wide">
            <div className="intro">
              <h2>What happens to one message</h2>
              <p>
                A karigar is a skilled worker who takes in a batch of pieces, called a lot, and is paid for each one.
                Karigars don’t fill in forms. They write to the factory on WhatsApp, in a mix of Hindi and English.
              </p>
            </div>
            <div className="cols">
            <ol className="path">
              {steps.map((s) => (
                <li key={s.who}>
                  <p><b>{s.who}</b> {s.text}</p>
                  {s.detail && <p className="detail">{s.detail}</p>}
                </li>
              ))}
            </ol>
            <dl className="parts">
              <div><dt>Go and Temporal</dt><dd>Every order, lot, payment and agent is a workflow that survives a crash and can wait for days.</dd></div>
              <div><dt>Postgres</dt><dd>Holds the stock, the work and the money. Row locks stop two orders from taking the same cloth.</dd></div>
              <div><dt>Gemini, or another model</dt><dd>Reads messages and suggests what to do next. It can only ask for one of 22 fixed tools.</dd></div>
              <div><dt>Next.js</dt><dd>The owner’s screens, updated live while the agents work.</dd></div>
            </dl>
            </div>
          </div>
        </section>

        <section id="try" className="wide part">
          <div className="intro">
            <h2>Try the real code</h2>
            <p>
              These two tools run sutr’s own Go code, compiled to WebAssembly, inside this page. What you type stays in
              your browser.
            </p>
          </div>
          <TryIt />
        </section>

        <section id="held" className="wide part">
          <div className="intro">
            <h2>Attacks it survived</h2>
            <p>Each of these was run against the real server and database on 29 December 2026.</p>
          </div>
          <ul className="held">
            {held.map((h) => (
              <li key={h.tried}>
                <p className="tried">{h.tried}</p>
                <div><p>{h.result}</p>{h.proof && <code>{h.proof}</code>}</div>
              </li>
            ))}
          </ul>
        </section>

        <section id="flaws" className="part band flaws">
          <div className="wide">
            <div className="intro">
              <h2>What is still wrong</h2>
              <p>
                Every flaw here was found by running the system, not by guessing. None of them is fixed yet. The most
                serious come first.
              </p>
            </div>
            <ol>
              {flaws.slice(0, 4).map((f) => (
                <li key={f.title}>
                  <h3>{f.title}</h3>
                  <div>
                    <p>{f.what}</p>
                    <Evidence flaw={f} />
                  </div>
                </li>
              ))}
              {flaws.slice(4).map((f) => (
                <li key={f.title}>
                  <h3>{f.title}</h3>
                  <div>
                    <p>{f.what}</p>
                    <details>
                      <summary>What happened, and the fix</summary>
                      <Evidence flaw={f} />
                    </details>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="real" className="wide part">
          <div className="intro">
            <h2>What is real here, and what isn’t</h2>
            <p>No factory uses sutr yet. It is a working system with a simulated world around it.</p>
          </div>
          <div className="two">
            <div>
              <h3>Real</h3>
              <ul>
                <li>The Go server, Temporal and Postgres, running together on one computer.</li>
                <li>Every time, message and amount in the replay, recorded at commit <a href={`${REPO}/tree/${run.commit}`}>{run.commit}</a>.</li>
                <li>The agents. Gemini 3.5 Flash-Lite was called {run.calls} times and used {run.tokens.toLocaleString("en-IN")} tokens.</li>
                <li>The crash. The worker process was killed with exit code 137.</li>
              </ul>
            </div>
            <div>
              <h3>Simulated</h3>
              <ul>
                <li>The bank and WhatsApp. No money moved and no phone rang.</li>
                <li>The people. A script played the karigars, the buyer, the owner and the stranger.</li>
                <li>The calendar. One factory day took 6 seconds.</li>
                <li>The pace. Playback slows down for the busy moments, but the clock shows the real seconds.</li>
                <li>Four background checks were off in this recording, to stay within Gemini’s free limit.</li>
              </ul>
            </div>
          </div>
          <p className="note">
            How often the model makes a good decision has not been measured. This page shows one run, not an average.
          </p>
        </section>

        <section id="run" className="wide part">
          <div className="intro">
            <h2>Run it yourself</h2>
            <p>The full app needs Docker and works without an AI key. These are its own screens, showing the run above.</p>
          </div>
          <pre className="cmd">{`git clone ${REPO}\ncd sutr-os\ndocker compose --profile full up --build -d`}</pre>
          <div className="shots">
            <figure>
              <Image src={homeShot} alt="The owner’s screen: a box to write to the factory, and the state of each agent." sizes="(max-width: 860px) 100vw, 620px" placeholder="blur" />
              <figcaption>The owner’s screen</figcaption>
            </figure>
            <figure>
              <Image src={agentsShot} alt="The agent screen: every session, with each step and tool call of the manager agent." sizes="(max-width: 860px) 100vw, 620px" placeholder="blur" />
              <figcaption>Each step of an agent’s work</figcaption>
            </figure>
          </div>
        </section>
      </main>

      <footer>
        <div className="wide">
          <p><b>sutr</b> is a Hindi word for thread. It also means a formula, or a clue.</p>
          <p><a href={REPO}>Read the code on GitHub</a></p>
        </div>
      </footer>
    </>
  );
}
