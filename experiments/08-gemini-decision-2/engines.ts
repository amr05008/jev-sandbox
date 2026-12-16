// Three engines, one contract: the frozen v2 questions (the scanner's
// JEV_QUESTIONS, verbatim) about one ingredient text, one attempt, raw fetch.
// Keys come from the environment and are never logged; error bodies are
// recorded (they hold no key), capped at 300 characters.
export const ENGINES = {
  "jev-1.13": { vendor: "typesafe", model: "jev-1.13.0" },
  "jev-1.14": { vendor: "typesafe", model: "jev-1.14.0" },
  "gemini-2": { vendor: "google", model: "gemini-decision-2" },
  // Second Gemini run, timed side by side with both Jevs. The first run's file is kept.
  "gemini-2-r2": { vendor: "google", model: "gemini-decision-2" },
} as const;
export type Engine = keyof typeof ENGINES;

export async function ask(engine: Engine, ingredients: string, questions: Record<string, any>, timeoutMs = 10_000) {
  const { vendor, model } = ENGINES[engine];
  const google = vendor === "google";
  const key = (google ? process.env.GEMINI_API_KEY : process.env.TYPESAFE_API_KEY)?.trim();
  if (!key) throw new Error(`no API key for ${vendor}`);
  const url = google ? "https://generativelanguage.googleapis.com/v1beta/decisions" : "https://api.typesafe.ai/v1/systemone";
  const headers: Record<string, string> = google
    ? { "x-goog-api-key": key, "content-type": "application/json" }
    : { authorization: `Bearer ${key}`, accept: "application/json", "content-type": "application/json" };
  // Google takes a string, and says to serialize JSON state into it. The
  // questions refer to `ingredients`, so the key name has to survive.
  const body = JSON.stringify(google ? { model, input: JSON.stringify({ ingredients }), questions } : { model, state: { ingredients }, questions });
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  try {
    const res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(timeoutMs) });
    const text = await res.text();
    const latencyMs = ms();
    if (!res.ok) return { error: `HTTP ${res.status}: ${text.slice(0, 300)}`, status: res.status, latencyMs };
    const data = JSON.parse(text);
    const scores: Record<string, number> = {};
    for (const k of Object.keys(questions)) {
      const v = data.answers?.[k]?.noul;
      if (typeof v !== "number" || !(v >= 0 && v <= 1)) return { error: `bad answer for ${k}`, latencyMs };
      scores[k] = v;
    }
    return { model: data.model ?? null, scores, latencyMs, usage: data.usage };
  } catch (err: any) {
    return { error: String(err?.name ?? "error"), latencyMs: ms() };
  }
}
