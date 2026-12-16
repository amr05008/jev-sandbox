import { appendFileSync, existsSync } from "node:fs";
import { ENGINES, ask, type Engine } from "./engines.ts";
import { caseItems, load, loadScanner, raw, records } from "./data.ts";

// node --env-file=.env experiments/08-gemini-decision-2/run.ts --scanner=PATH --engine=gemini-2 --set=cases|dev|test
// Only records past the production gate are asked, as in production. A re-run
// resumes; errored calls are kept in the file and retried on the next run.
const flag = (n: string) => { const v = process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3); if (!v) throw new Error(`--${n}= required`); return v; };
const s = await loadScanner(flag("scanner"));
const engine = flag("engine") as Engine;
const set = flag("set") as "cases" | "dev" | "test";
if (!(engine in ENGINES)) throw new Error(`unknown engine ${engine}`);
if (set === "test" && !existsSync(`${import.meta.dirname}/thresholds.json`)) throw new Error("freeze thresholds.json on dev before touching the test split");
const done = new Set(load(engine, set).filter((r) => r.scores).map((r) => r.key));
const tasks = (set === "cases" ? caseItems(s.cases) : records(set))
  .filter((i) => !s.gate(i.product))
  .flatMap((i) => Array.from({ length: i.samples }, (_, k) => ({ i, k, key: `${i.id}#${k}` })))
  .filter((t) => !done.has(t.key));
let next = 0, errors = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < tasks.length) {
    const t = tasks[next++]!;
    const r = await ask(engine, String(t.i.product.ingredients_text).trim(), s.questions);
    if ("error" in r) errors++;
    appendFileSync(raw(engine, set), JSON.stringify({ key: t.key, id: t.i.id, group: t.i.group, expect: t.i.expect ?? null, at: new Date().toISOString(), ...r }) + "\n");
    if (errors > 25) throw new Error("too many errors, stopping");
  }
}));
console.log(`${engine} ${set}: ${tasks.length} calls, ${errors} errors`);
