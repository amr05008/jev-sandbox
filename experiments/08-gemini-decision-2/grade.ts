import type { Item } from "./data.ts";

export interface Thresholds { source: number; clear: number; list: number }
const SOURCES = ["wheat", "barley", "rye", "other_source"];
const LISTS = ["is_ingredient_list", "looks_complete"];

/**
 * decideFastPath's cutoffs are constants (0.5 / 0.2 / 0.8). To try others
 * without forking the production rule, move each score to the same side of the
 * production cutoff that it has against the tried one.
 */
export function remap(scores: Record<string, number>, t: Thresholds) {
  return Object.fromEntries(Object.entries(scores).map(([k, v]) => {
    if (LISTS.includes(k)) return [k, v >= t.list ? 0.99 : 0.01];
    const present = SOURCES.includes(k) ? t.source : Math.max(0.5, t.clear);
    return [k, v >= present ? 0.99 : v < t.clear ? 0.01 : 0.35];
  }));
}

export function grade(items: Item[], scoresOf: (id: string) => any, opus: Map<string, any>, s: any) {
  const via: Record<string, number> = {};
  const falseSafe: any[] = [], falseUnsafe: any[] = [];
  let settled = 0, safe = 0, unsafe = 0, missing = 0;
  for (const i of items) {
    const gate = s.gate(i.product);
    const scores = gate ? null : scoresOf(i.id);
    if (!gate && !scores) { missing++; continue; }
    const d = s.decide(i.product, scores);
    via[d.via] = (via[d.via] ?? 0) + 1;
    if (!d.settled) continue;
    settled++;
    const o = opus.get(i.id);
    const verdict = d.result.verdict;
    verdict === "safe" ? safe++ : unsafe++;
    if (o.verdict !== verdict) (verdict === "safe" ? falseSafe : falseUnsafe).push({ id: i.id, name: i.product.product_name, opus: o.verdict, reason: o.caution_reason, why: o.explanation, scores, ingredients: i.product.ingredients_text });
  }
  return { n: items.length, missing, settled, pct: +((100 * settled) / items.length).toFixed(1), safe, unsafe, falseSafe, falseUnsafe, via };
}
