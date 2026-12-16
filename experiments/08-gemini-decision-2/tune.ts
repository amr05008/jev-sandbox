import { load, loadScanner, opus, records } from "./data.ts";
import { grade, remap } from "./grade.ts";
// Cutoff sweep on the tuning split only. node tune.ts PATH_TO_SCANNER ENGINE...
const s = await loadScanner(process.argv[2]!);
const items = records("dev"), op = opus();
for (const e of process.argv.slice(3)) {
  const g = new Map(load(e, "dev").filter((r) => r.scores).map((r) => [r.id, r.scores]));
  const seen = new Set<string>();
  for (const list of [0.5, 0.7, 0.8, 0.9]) for (const clear of [0.05, 0.1, 0.2, 0.3, 0.4]) {
    const r = grade(items, (id) => (g.has(id) ? remap(g.get(id), { source: 0.5, clear, list }) : undefined), op, s);
    console.log(e, `list ${list} clear ${clear}`, `missing ${r.missing} settled ${r.settled} safe ${r.safe} unsafe ${r.unsafe}`, "falseSafe", r.falseSafe.length, "falseUnsafe", r.falseUnsafe.length);
    for (const x of [...r.falseSafe, ...r.falseUnsafe]) if (!seen.has(x.id)) { seen.add(x.id); console.log("   ", x.id, x.name, "| opus", x.opus, x.reason, "|", x.why.slice(0, 260), "|", x.ingredients.slice(0, 220)); }
  }
}
