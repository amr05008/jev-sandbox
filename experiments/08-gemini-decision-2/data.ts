import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { readJsonl } from "../../lib/items.ts";
import { stratifiedOrder } from "../07-barcode-bakeoff/order.ts";

// Inputs: experiment 07's records in its seeded order, and the scanner's own
// production gate, rule, questions and 42 frozen fast-path eval cases.
export const DEV_SIZE = 200; // items 1–200 tune, 201–996 grade, as in experiment 07
const bakeoff = `${import.meta.dirname}/../07-barcode-bakeoff`;

export async function loadScanner(path: string) {
  const at = (p: string) => import(pathToFileURL(`${path}/${p}`).href);
  const [barcode, jev, a, b, c] = await Promise.all([
    at("api/barcode.js"), at("api/_jev.js"),
    at("web/tests/api/evals/barcode-gf-claim-cases.js"), at("web/tests/api/evals/calibration-cases.js"), at("web/tests/api/evals/jev-fast-path-cases.js"),
  ]);
  return {
    gate: barcode.fastPathGate as (p: any) => string | null,
    decide: barcode.decideFastPath as (p: any, s: any) => { settled: boolean; via: string; result?: any },
    questions: jev.JEV_QUESTIONS as Record<string, any>,
    cases: [...a.BARCODE_GF_CLAIM_CASES, ...b.BARCODE_CALIBRATION_CASES, ...c.JEV_FAST_PATH_CASES] as any[],
  };
}

export interface Item { id: string; product: any; group: string; expect?: string; samples: number }

export function records(split: "dev" | "test"): Item[] {
  const all = stratifiedOrder(readJsonl<any>(`${bakeoff}/data/public/records.jsonl`).filter((r) => r.product));
  return (split === "dev" ? all.slice(0, DEV_SIZE) : all.slice(DEV_SIZE)).map((r) => ({ id: r.id, product: r.product, group: r.group, samples: 1 }));
}
export const caseItems = (cases: any[]): Item[] =>
  cases.map((c) => ({ id: c.id, product: c.product, group: "cases", expect: c.expect, samples: c.expect === "safe" ? 2 : 5 }));

const byId = (file: string) => new Map(readJsonl<any>(`${bakeoff}/raw/${file}`).map((r) => [r.id, r]));
export const opus = () => byId("opus-d2.jsonl");
export const jev113 = () => byId("jev-v2-d2.jsonl");
export const raw = (engine: string, set: string) => `${import.meta.dirname}/raw/${engine}-${set}.jsonl`;
export const load = (engine: string, set: string) => (existsSync(raw(engine, set)) ? readJsonl<any>(raw(engine, set)) : []);
