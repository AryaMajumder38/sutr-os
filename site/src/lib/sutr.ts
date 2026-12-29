// Loads sutr-os's own Go packages (site/wasm/main.go) into the page.

export interface Extraction {
  intent: "LOT_RETURN" | "VENDOR_BILL" | "DELIVERY_CONFIRMED" | "ISSUE_REPORT" | "ETA_UPDATE" | "UNKNOWN";
  lot_code?: string;
  order_code?: string;
  karigar_name?: string;
  challan_no?: string;
  returned_units?: number;
  rejected_units?: number;
  amount_paise?: number;
  confidence: Record<string, number>;
  overall: number;
}

export interface Verdict {
  decision: "ALLOW" | "NEED_APPROVAL" | "DENY_REPLAN" | "BLOCK_FATAL";
  effective_tier: string;
  error_code?: string;
  message?: string;
  suggested_fix?: string;
  approval_question?: string;
}

declare global {
  interface Window {
    Go: new () => { importObject: WebAssembly.Imports; run(i: WebAssembly.Instance): Promise<void> };
    sutrRead(text: string): string;
    sutrJudge(request: string): string;
  }
}

let loading: Promise<void> | null = null;

export function loadSutr(): Promise<void> {
  loading ??= start().catch((e) => {
    loading = null; // let the visitor try again
    throw e;
  });
  return loading;
}

async function start() {
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "/wasm_exec.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("wasm_exec.js did not load"));
    document.head.append(s);
  });
  const go = new window.Go();
  const ready = new Promise((r) => window.addEventListener("sutr-ready", r, { once: true }));
  const { instance } = await WebAssembly.instantiateStreaming(fetch("/sutr.wasm"), go.importObject);
  void go.run(instance);
  await ready;
}

export const read = (text: string): Extraction => JSON.parse(window.sutrRead(text));
export const judge = (request: object): Verdict => JSON.parse(window.sutrJudge(JSON.stringify(request)));
