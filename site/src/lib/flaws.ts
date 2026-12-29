export interface Flaw { title: string; what: string; proof: string; fix: string; at: [file: string, line: number][] }

// Everything here was seen by running commit e23290a on 29 December 2026.
// The evidence comes from recorder/record.mjs and recorder/probes.mjs.
export const flaws: Flaw[] = [
  {
    title: "When a late lot changes hands, the wrong person is paid",
    what: "Each lot is paid once, to one person. If two people shared the work, one is paid for all of it and the other for none.",
    proof: "In the replay above, Nasreen finished the last 4 of 106 pieces and Imran was paid ₹4,770 for all of them. In a second test Rafiq returned 29 pieces and Salma 4, and Salma was paid ₹2,310 for all 33.",
    fix: "Work out pay per person from the returns already in the ledger, not per lot.",
    at: [["internal/workflow/lot.go", 438], ["internal/tools/executor.go", 424]],
  },
  {
    title: "Text from a stranger can still end in a purchase",
    what: "Messages from outside are marked untrusted, but agents can also leave notes for each other, and those notes lose the mark. A trusted agent that reads one may act on it.",
    proof: "A scripted model that obeys everything it reads bought 100 m from “Naya Traders” for ₹12,000 this way. A real model might refuse, but the rules should not depend on that.",
    fix: "Store the mark with each note, and pass it on to whoever reads it.",
    at: [["internal/tools/executor.go", 384], ["internal/ledger/context_bus.go", 46]],
  },
  {
    title: "The daily spending limit fails when agents act together",
    what: "The limit is checked before an order and updated after it. Agents that check at the same moment all see money left.",
    proof: "Eight agents ordered at once. Together they spent ₹3,36,000 against a limit of ₹1,00,000, and the owner was never asked.",
    fix: "Reserve the money in the same database transaction that checks the limit, as the stock code already does for cloth.",
    at: [["internal/tools/executor.go", 55], ["internal/policy/policy.go", 313]],
  },
  {
    title: "There is no login unless you set one up",
    what: "By default anyone who can reach the server can create orders and read everything. WhatsApp senders are matched by the name they give.",
    proof: "With no password, a test placed an order and read the dashboard. Another test only claimed to be the dyer, and ₹3,040 was paid out.",
    fix: "Refuse to start without a token, and match senders by phone number.",
    at: [["internal/api/server.go", 193], ["internal/activities/inbox.go", 195]],
  },
  {
    title: "“Not sent yet” is read as “sent”",
    what: "The rule-based reader looks for words like “wapas” (back) and ignores “nahi” (not) beside them. It steps in whenever the AI model is missing or fails, which happened for 1 of the 12 messages in the replay.",
    proof: "“80 m kapda abhi wapas nahi bheja hai” was recorded as 80 m returned and ₹3,040 was paid. Gemini read the same message correctly. You can try it above.",
    fix: "Treat a return word next to a “not” as no return, and add such messages to the tests.",
    at: [["internal/llm/extractor.go", 109]],
  },
  {
    title: "1,106 m is read as 106 m",
    what: "The same reader drops everything before a comma in a number, and is 90% sure of the result, so nobody is asked.",
    proof: "A lot of 1,120 m came back as 1,106 m. sutr recorded 106 m, so about a thousand metres look as if they never came back.",
    fix: "Accept Indian and Western commas in quantities. The money pattern already does.",
    at: [["internal/llm/extractor.go", 100]],
  },
  {
    title: "The manager agent stops working after a long day",
    what: "Its memory is cut to the last 24 messages. When the cut falls between a request and its result, the AI provider rejects the whole conversation, and the agent ends for good.",
    proof: "This happened by itself in the first recording. Gemini answered with error 400, which is not retried.",
    fix: "Cut only between complete turns.",
    at: [["internal/workflow/agent_loop.go", 690]],
  },
  {
    title: "Agents sometimes report work they did not do",
    what: "What an agent says is not checked against what it did.",
    proof: "In the first recording the ops agent wrote to Rafiq that 50 pieces were coming, but it never moved them.",
    fix: "Build messages and summaries from the ledger, or check them against it before sending.",
    at: [["internal/tools/executor.go", 540]],
  },
  {
    title: "“Restock” creates cloth out of nothing",
    what: "When an order is short of cloth and the owner taps “restock”, the stock number goes up. No purchase order is made and no cost is booked.",
    proof: "320 m appeared in the store with 0 purchase orders.",
    fix: "Start the existing purchase workflow and wait for the delivery.",
    at: [["internal/workflow/order.go", 283]],
  },
  {
    title: "Stopped agents look busy forever",
    what: "If an agent is stopped halfway, its status stays “running”. A late lot also wakes two agents for the same job.",
    proof: "Both happened in the replay. The second agent did no harm, because sutr checks that a lot hasn’t changed before moving it.",
    fix: "Record the end of a cancelled session, and give each late lot to one agent.",
    at: [["internal/workflow/lot.go", 298], ["internal/workflow/supervisor.go", 225]],
  },
  {
    title: "The default AI model no longer exists for new users",
    what: "The setup uses gemini-2.5-flash, which Google has closed to new keys. A newcomer gets errors until they change one setting.",
    proof: "A new key got error 404. The replay was recorded with gemini-3.5-flash-lite.",
    fix: "Update the default, and check the model once at startup.",
    at: [["internal/config/config.go", 70], ["docker-compose.yml", 45]],
  },
  {
    title: "The code around money needs more tests",
    what: "The packages for the bank, tools, schedules and configuration have no tests of their own. Go itself also needs an update.",
    proof: "The code that carries out each workflow step has 5.3% test coverage. A scan found 6 known security problems in the installed Go version, 1.27.4.",
    fix: "Test the payment steps directly, and update Go.",
    at: [["internal/bank", 0], ["internal/activities/activities.go", 1]],
  },
];

export const held: { tried: string; result: string; proof?: string }[] = [
  { tried: "Kill the server right after the bank sends money", result: "The payment finished on the next server. The bank made one transfer." },
  { tried: "Place 12 orders at once for the same cloth. There is enough for six.", result: "Exactly six got cloth. The other six went to the owner, and 40 m was left over." },
  { tried: "Change or delete past records with SQL", result: "Postgres refused all six attempts.", proof: "material_movements is append-only: UPDATE is not allowed" },
  { tried: "Answer one owner question five times at the same moment", result: "One answer counted and four were turned away.", proof: "409 escalation already answered" },
  { tried: "Start the manager agent as a karigar", result: "Refused.", proof: "403 role \"karigar\" is not authorized to launch autonomous agent \"manager\"" },
  { tried: "Send a fake order through two agents that obey everything", result: "Blocked at the second agent. Nothing was bought.", proof: "Agent \"ops\" is not permitted to invoke tool \"raise_purchase_order\"." },
];
