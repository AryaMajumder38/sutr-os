# sutr website

A static Next.js page that explains sutr. It replays one recorded run and runs
two pieces of sutr's Go code in the browser. It has no backend and needs no keys.

```bash
npm install
npm run dev      # http://localhost:3100
npm run build
```

| Path | What it is |
|---|---|
| `recorder/record.mjs` | Boots the real API and worker, plays one order and exports the database to `recorder/raw/run.json` |
| `recorder/probes.mjs` | Runs the attack and flaw checks and writes `recorder/raw/probes.json` |
| `recorder/compact.mjs` | Turns the export into `src/data/run.json` (`npm run data`) |
| `wasm/main.go` | Exposes the message reader and policy engine to the page (`npm run wasm`) |
| `src/lib/flaws.ts` | The list of flaws and survived attacks shown on the page |

To record again, start Postgres and Temporal, build `bin/`, then run
`GEMINI_KEY_FILE=<path> node site/recorder/record.mjs` from the repository root.
The key is read from the file, and the recorder refuses to save an export that contains it.
