import { readFileSync } from "node:fs";
import { load, loadScanner, opus, records } from "./data.ts";
import { grade, remap } from "./grade.ts";
// node compare.ts PATH_TO_SCANNER — the graded split (items 201–996), eval cases, latency, cost.
const s = await loadScanner(process.argv[2]!);
const op = opus(), T = JSON.parse(readFileSync(`${import.meta.dirname}/thresholds.json`, "utf8"));
const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const items = records("test"), en = items.filter((i) => i.group === "en");
const PRICE: Record<string, number> = { jev: 0.042, gemini: 0.1 };
const variants: [string, string, any][] = [
  ["jev-1.13", "jev-1.13", null], ["jev-1.14", "jev-1.14", null], ["jev-1.14 tuned", "jev-1.14", T["jev-1.14-tuned"]],
  ["gemini-2 run 1", "gemini-2", null], ["gemini-2 run 2", "gemini-2-r2", null],
];
const disputes = new Map<string, { who: string[]; x: any }>();
const settledBy = new Map<string, Map<string, string>>();
for (const [name, e, t] of variants) {
  const g = new Map(load(e, "test").filter((r) => r.scores).map((r) => [r.id, t ? remap(r.scores, t) : r.scores]));
  const r = grade(items, (id) => g.get(id), op, s), x = grade(en, (id) => g.get(id), op, s);
  console.log(name.padEnd(15), `settled ${r.settled} (${r.pct}%) en ${x.pct}% safe ${r.safe} unsafe ${r.unsafe} falseSafe ${r.falseSafe.length} falseUnsafe ${r.falseUnsafe.length} missing ${r.missing}`, JSON.stringify(r.via));
  settledBy.set(name, new Map(items.filter((i) => g.has(i.id)).map((i) => [i.id, s.decide(i.product, g.get(i.id)).via])));
  for (const d of [...r.falseSafe, ...r.falseUnsafe]) { const c = disputes.get(d.id) ?? { who: [], x: d }; c.who.push(name); disputes.set(d.id, c); }
}
console.log();
for (const e of ["jev-1.13", "jev-1.14", "gemini-2-r2"]) {
  const rows = load(e, "test"), ms = rows.filter((r) => r.scores).map((r) => r.latencyMs);
  const usage = ["cases", "dev", "test"].flatMap((x) => load(e, x)).reduce((n, r) => n + (r.usage?.total_input_tokens ?? r.usage?.input_tokens ?? 0), 0);
  console.log(e.padEnd(12), "p50/p95/max", q(ms, 0.5), q(ms, 0.95), Math.max(...ms), "| over 800 ms", ms.filter((m) => m > 800).length, "| errors", rows.filter((r) => r.error).length, "| input tokens", usage, "$", ((usage / 1e6) * PRICE[e.split("-")[0]!]!).toFixed(3));
}
console.log();
for (const e of ["jev-1.13", "jev-1.14", "gemini-2-r2"]) {
  let settled = 0, n = 0; const bad: string[] = [], seen = new Map<string, Set<string>>();
  for (const r of load(e, "cases").filter((r) => r.scores)) {
    const c = s.cases.find((c) => c.id === r.id), d = s.decide(c.product, r.scores), o = d.settled ? d.result.verdict : `fall:${d.via}`;
    n++; seen.set(r.id, (seen.get(r.id) ?? new Set()).add(o));
    if (d.settled) { settled++; if ((o === "safe" && c.expect !== "safe") || (o === "unsafe" && ["safe", "caution"].includes(c.expect))) bad.push(`${r.id} expects ${c.expect} got ${o}`); }
  }
  console.log("cases", e, `samples ${n} settled ${settled} wrong ${bad.join("; ") || "none"} unstable ${[...seen].filter(([, v]) => v.size > 1).map(([k]) => k).join(",") || "none"}`);
}
const flips = (a: string, b: string) => { const m = new Map<string, number>(); for (const [id, v] of settledBy.get(a)!) { const w = settledBy.get(b)!.get(id); if (v !== w) m.set(`${v} -> ${w} (opus ${op.get(id).verdict})`, (m.get(`${v} -> ${w} (opus ${op.get(id).verdict})`) ?? 0) + 1); } console.log(`\n${a} vs ${b}`); for (const [k, n] of [...m].sort((x, y) => y[1] - x[1])) console.log("  ", n, k); };
flips("jev-1.13", "jev-1.14"); flips("jev-1.14", "gemini-2 run 2"); flips("gemini-2 run 1", "gemini-2 run 2");
for (const { who, x } of disputes.values()) console.log("\nDISPUTE", who.join(", "), x.id, x.name, "\n  opus:", x.opus, x.reason, "-", x.why, "\n  list:", x.ingredients.slice(0, 600));
