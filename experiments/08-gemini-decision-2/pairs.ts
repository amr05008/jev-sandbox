import { load, loadScanner, opus, jev113, records } from "./data.ts";
// Where the two engines differ on the graded split, and how hard the set is on `incomplete`.
const s = await loadScanner(process.argv[2]!);
const op = opus(), j = jev113(), g = new Map(load("gemini-2", "test").filter((r) => r.scores).map((r) => [r.id, r.scores]));
const pairs = new Map<string, number>(); let inc = 0; const incOut = { jev: {} as any, gem: {} as any };
for (const i of records("test")) {
  if (s.gate(i.product)) continue;
  const a = s.decide(i.product, j.get(i.id).nouls).via, b = s.decide(i.product, g.get(i.id)).via, o = op.get(i.id);
  if (a !== b) { const k = `jev ${a} -> gemini ${b} (opus ${o.verdict})`; pairs.set(k, (pairs.get(k) ?? 0) + 1); }
  if (o.caution_reason === "incomplete") { inc++; incOut.jev[a] = (incOut.jev[a] ?? 0) + 1; incOut.gem[b] = (incOut.gem[b] ?? 0) + 1; }
}
for (const [k, n] of [...pairs].sort((x, y) => y[1] - x[1])) console.log(n, k);
console.log("opus said incomplete:", inc, JSON.stringify(incOut));
const id = "off-8005710022719"; console.log("salmon, jev:", s.decide(records("test").find((r) => r.id === id)!.product, j.get(id).nouls).via, JSON.stringify(j.get(id).nouls));
