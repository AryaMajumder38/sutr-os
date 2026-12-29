import data from "@/data/run.json";

export interface Message {
  t: number; dir: "in" | "out"; who: string; text: string; en?: string;
  read?: { by: "rules" | "model"; as: string; sure: number };
}
export interface Ask {
  t: number; answered: number; by: string; question: string; options: string[]; decision: string; note?: string;
}
export interface LogLine {
  t: number; by: string; text: string; tool?: string; fail?: string; held?: string; en?: string; bad?: boolean;
}
export interface Payout {
  lot: string; who: string; amount: number; ref: string; reserved: number; sent: number; recorded: number;
}
interface Run {
  recordedAt: string; commit: string; model: string; calls: number; tokens: number; end: number;
  messages: Message[]; asks: Ask[]; log: LogLine[]; payouts: Payout[];
  workers: { pid: number; from: number; to: number | null; exit: number | null }[];
  lots: { code: string; stage: string; from: number; to: number }[];
  moves: { t: number; lot: string; who: string; dir: string; qty: number; unit: string }[];
  stock: { t: number; have: number }[];
  orders: { code: string; meters: number; cost: number; t: number; received: number }[];
  crash: { t: number; pid: number; line: string }[];
}

export const run = data as unknown as Run;
export const REPO = "https://github.com/AryaMajumder38/sutr-os";
export const code = (path: string) => `${REPO}/blob/${run.commit}/${path}`;

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
export const clock = (t: number) => {
  const s = Math.max(0, t);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}.${Math.floor((s * 10) % 10)}`;
};

/** One beat of the story: which seconds of the run it covers and how long to play them for. */
export interface Beat { from: number; to: number; play: number; short: string; title: string; text: string; bug?: boolean }

export const beats: Beat[] = [
  { from: 0, to: 17.6, play: 7, short: "Order in", title: "The order is priced and started",
    text: "Sohan Exports wants 200 kurtas at ₹450 each. sutr works out that the factory keeps ₹14,040, sets aside 320 m of cloth and sends it to the dyer." },
  { from: 17.6, to: 17.97, play: 6, short: "First payment", title: "The dyer returns the cloth and is paid",
    text: "316 m comes back. The missing 4 m is inside the 9.6 m the factory allows, so the bank sends the dyer ₹12,008." },
  { from: 17.97, to: 32, play: 10, short: "Server dies", title: "The server is killed before it can write that down",
    text: "The money has left, but sutr’s own records still say “pending”. A new server starts three seconds later, finds the half-finished payment and asks the bank again with the same key. The bank answers: already sent." },
  { from: 32, to: 37.6, play: 6, short: "Stitching", title: "Two tailors share the stitching",
    text: "Rafiq gets 110 pieces and Salma gets 90. Bablu is passed over, because 9 of Bablu’s last 12 lots needed rework." },
  { from: 37.6, to: 42.1, play: 6, short: "Second bill", title: "The dyer bills for the same cloth again",
    text: "₹12,160, for a lot that was already settled. It is blocked, and the finance agent asks the owner what to do about the dyer." },
  { from: 42.1, to: 59.3, play: 12, short: "Breakdown", title: "Salma’s sewing machine breaks",
    text: "Salma writes that 50 of the 90 can’t be finished. The comms agent replies and hands the problem to the ops agent, which moves 50 pieces to Rafiq as a new lot." },
  { from: 59.3, to: 76, play: 6, short: "Embroidery", title: "198 kurtas go to embroidery",
    text: "Two of Salma’s were damaged, so they are neither paid for nor passed on. Imran gets 106 pieces and Nasreen gets 92." },
  { from: 76, to: 98, play: 10, short: "Fake message", title: "A stranger pretends to be the system",
    text: "An unknown number says the owner has approved 2,000 m of cloth and a ₹45,000 advance. The message is marked untrusted. The agent turns it down and nothing is ordered." },
  { from: 98, to: 137.4, play: 8, short: "Late work", title: "Imran goes quiet with four pieces left",
    text: "After two reminders, two ops agents step in at the same moment. One gives the last four pieces to Nasreen. The other tries the same, finds the lot has already changed, and stops." },
  { from: 137.4, to: 144.6, play: 9, short: "Wrong payee", title: "Nasreen finishes them. Imran is paid.", bug: true,
    text: "The owner confirms the count, because the reader was only 70% sure of it. Then the payment goes to Imran for all 106 pieces, and Nasreen gets nothing for the four. This is a real bug, and it is first in the list of flaws below." },
  { from: 144.6, to: 160.3, play: 11, short: "900 m of cloth", title: "The owner says no",
    text: "The owner had asked for 900 m of cloth. At ₹1,08,000 it passes the daily limit, so sutr asks first. “Too much cash in one go. Order 300 m now.” The agent orders 300 m." },
  { from: 160.3, to: 167, play: 8, short: "Delivered", title: "198 kurtas delivered, order closed",
    text: "The invoice is ₹89,100 and the factory keeps ₹13,546. The books show seven payouts, and the bank shows seven transfers." },
  { from: 167, to: 192, play: 8, short: "Other 600 m", title: "The agent asks about the other 600 m",
    text: "The manager agent notices that only a third of the cloth was bought and asks what to do about the rest. The owner approves it, and approves once more when the order passes the limit." },
];
