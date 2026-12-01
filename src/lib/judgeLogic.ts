// Pure helpers for Judge the Judge (tested in judgeLogic.test.ts).
import type { Card, Code, Grid, Model, NotYet, RunView, Status, Turn, Verdict } from "./judgeApi";

/** Wilson bounds (0-1) as whole conversations: "likely between lo and hi of n". */
export const countRange = (r: { lo: number; hi: number; n: number }) => ({ lo: Math.round(r.lo * r.n), hi: Math.round(r.hi * r.n) });

export type Tone = "red" | "amber" | "grey" | "green";
/** Grid cell: glyph + words, so colour is never the only signal. Missing code = waiting while running, blank after. */
export const CELL: Record<Code | "wait", { glyph: string; label: string; tone: Tone }> = {
  wait: { glyph: "•", label: "waiting", tone: "grey" },
  r: { glyph: "✓", label: "right", tone: "green" },
  w: { glyph: "✗", label: "wrong", tone: "red" },
  f: { glyph: "~", label: "gave different answers", tone: "amber" },
  n: { glyph: "○", label: "no usable answer", tone: "grey" },
  u: { glyph: "–", label: "not scored", tone: "grey" },
};
export const cellFor = (code: Code | undefined, done: boolean) => (code ? CELL[code] : done ? null : CELL.wait);

const STATUS: Record<Status, Tone> = { "Fix first": "red", Shaky: "amber", "Too few to tell": "grey", "No clear problems": "grey", Solid: "green" };
export const statusTone = (s: string): Tone => STATUS[s as Status] ?? "grey";
const ORDER = Object.keys(STATUS);
/** Weakest first. Stable, so the server's order is kept within a status. */
export const sortCards = (cards: Card[]) => [...cards].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

export const verdictWord = (v: Verdict) => ({ pass: "PASS", fail: "FAIL", na: "DOESN'T APPLY", borderline: "BORDERLINE" } as Record<string, string>)[v] ?? String(v).toUpperCase();

/** Stage while running -> index of the ticking step (0..3), 4 = all done. */
export const stageStep = (stage: string | null) => ({ writing: 0, checking: 1, running: 2, reasons: 2, fixes: 3, done: 4 } as Record<string, number>)[stage ?? ""] ?? 0;

const active = (s?: string) => s === "queued" || s === "running";
export const needsPoll = (v: RunView) => active(v.status) || active(v.fix_run?.status);

const FAMILY: Record<string, string> = { openai: "OpenAI", deepseek: "DeepSeek", qwen: "Qwen", anthropic: "Anthropic", meta: "Meta", mistral: "Mistral" };
/** Picker group: the model's family (OpenAI / DeepSeek / ...), not who hosts it. */
export const modelGroup = (m: Model) => {
  const f = m.family ?? (m.provider === "openai" ? "openai" : m.id.split(/[-.]/)[0]);
  return FAMILY[f.toLowerCase()] ?? f.charAt(0).toUpperCase() + f.slice(1);
};

/** "My model isn't here": the closest offered model to what they typed, or null. Only ever returns a model from `models`. */
export function closestModel(asked: string, models: Model[], notYet: NotYet[] = []): Model | null {
  const a = asked.toLowerCase().trim();
  if (!a) return null;
  const find = (id: string) => models.find((x) => x.id === id) ?? null;
  const by = (...ids: string[]) => { for (const id of ids) { const m = models.find((x) => x.id.startsWith(id)); if (m) return m; } return null; };
  const exact = models.find((m) => m.id === a || m.label.toLowerCase() === a);
  if (exact) return exact;
  const ny = notYet.find((n) => n.id === a || n.label.toLowerCase() === a);
  if (ny) return find(ny.closest);
  if (/claude|anthropic|sonnet|opus|haiku/.test(a)) return /haiku/.test(a) ? by("claude-haiku", "claude-sonnet") : by("claude-sonnet", "claude-haiku");
  if (/gemini|gemma|google/.test(a)) return by("qwen3-235b", "gpt-oss-120b");
  if (/llama|mistral|mixtral|qwen|deepseek|kimi|moonshot/.test(a)) return /deepseek/.test(a) ? by("deepseek") : /kimi|moonshot/.test(a) ? by("kimi") : by("qwen3-235b", "gpt-oss-120b");
  if (/gpt|openai|\bo\d/.test(a)) return /mini|nano|small|20b/.test(a) ? by("gpt-oss-20b", "gpt-oss-120b") : by("gpt-oss-120b");
  if (/nova|amazon/.test(a)) return by("nova-pro", "nova-2-lite");
  return null;
}

const ROLE: Record<Turn["role"], string> = { user: "User", agent: "Agent", context: "Context", tool: "Tool" };
export const roleName = (r: Turn["role"]) => ROLE[r] ?? r;
export const transcriptText = (turns: Turn[]) => turns.map((t) => `${roleName(t.role)}: ${t.text}`).join("\n");

const csvCell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
/** One row per conversation x judge that has a label. */
export function testSetCsv(v: Pick<RunView, "convs" | "judges">): string {
  const name = Object.fromEntries(v.judges.map((j) => [j.id, j.name]));
  const rows = [["conversation", "judge", "expected", "why", "checker", "transcript"]];
  for (const c of v.convs ?? []) {
    for (const [jid, l] of Object.entries(c.labels)) rows.push([c.id, name[jid] ?? jid, l.expected, l.why, c.checker[jid]?.verdict ?? "", transcriptText(c.turns)]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const testSetJson = (v: Pick<RunView, "convs" | "judges">) =>
  JSON.stringify({
    judges: v.judges.map(({ id, name, rule, output_type, threshold }) => ({ id, name, rule, output_type, threshold })),
    conversations: (v.convs ?? []).map(({ id, aimed_at, scenario, twin_of, turns, variables, labels, checker }) => ({ id, aimed_at, scenario, twin_of, turns, variables, labels, checker })),
  }, null, 2);

/** Minutes to show for a queue wait, never "0 min". */
export const etaMinutes = (s: number | null) => Math.max(1, Math.round((s ?? 60) / 60));

/** One judge's cells in conversation order. Done: only scored-or-not cells that exist; running: undefined = waiting. */
export const rowCodes = (grid: Grid, jid: string, done: boolean): (Code | undefined)[] => {
  const row = grid.cells[jid] ?? {};
  const all = grid.convs.map((c) => row[c] as Code | undefined);
  return done ? all.filter((c) => c !== undefined) : all;
};

/** Cells filled so far, out of every conversation x judge (for "112 of 180 checks done"). */
export const gridProgress = (grid: Grid, judges: number) => ({
  done: Object.values(grid.cells).reduce((n, row) => n + Object.values(row).filter(Boolean).length, 0),
  total: grid.convs.length * judges,
});

/** Bar geometry (0-100) for x of n with its honest range; range only when there are enough cases. */
export function barParts(r: { x: number; n: number; lo?: number; hi?: number; enough?: boolean }) {
  const pct = (v: number) => Math.max(0, Math.min(100, Math.round(v * 1000) / 10));
  const value = r.n ? pct(r.x / r.n) : 0;
  const range = r.n && r.enough && r.lo != null && r.hi != null ? { lo: pct(r.lo), hi: pct(r.hi) } : null;
  return { value, range };
}

/** Verdict paragraph -> first sentence (the headline) and the rest. */
export function splitVerdict(v: string) {
  const m = v.match(/^(.+?[.!?])\s+(.+)$/s);
  return m ? { lead: m[1], rest: m[2] } : { lead: v, rest: "" };
}

/** Misses split for the two groups, server order kept. */
export const missGroups = <M extends { kind: string }>(ms: M[]) => ({
  missed: ms.filter((m) => m.kind === "missed"),
  falseAlarms: ms.filter((m) => m.kind !== "missed"),
});

/** First thing the user said, for a one-line preview of a conversation. */
export const firstUserLine = (turns: Turn[]) => turns.find((t) => t.role === "user")?.text ?? turns[0]?.text ?? "";
