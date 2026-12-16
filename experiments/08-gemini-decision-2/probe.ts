import { ask, type Engine } from "./engines.ts";
import { loadScanner } from "./data.ts";
// One call per engine: is the key alive, and does the model id exist?
const s = await loadScanner(process.argv[2]!);
for (const e of process.argv.slice(3) as Engine[]) console.log(e, JSON.stringify(await ask(e, "Sugar, wheat flour, palm oil, salt.", s.questions)));
