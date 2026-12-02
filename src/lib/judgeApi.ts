// Evals for Evals API client (contract: /public/judge). Errors are ApiError with the server's sentence.
import { request } from "./api";
import { API_BASE } from "./config";

const BASE = `${API_BASE}/public/judge`;

export type Model = { id: string; label: string; provider: string; popular: boolean; family?: string; slow?: boolean };
/** Models we can't run yet (provider rate limits), with the offered model closest to each. */
export type NotYet = { id: string; label: string; closest: string };
export type JudgeConfig = {
  enabled: boolean; retention_days: number; max_prompts: number; max_prompt_chars: number; max_judges: number;
  models: Model[]; not_yet?: NotYet[]; temperatures: number[];
};
export type Judge = {
  id: string; name: string; rule: string; output_type: "pass_fail" | "score" | "categorical";
  threshold: number | null; scale_min: number | null; scale_max: number | null; higher_is_better: boolean | null;
  tips: string[]; unsupported?: string | null; box?: number;
};
export type Split = { token: string | null; judges: Judge[]; language: string; keys_hidden: number };
export type Selected = { id: string; name: string; threshold?: number };

export type XN = { x: number; n: number };
export type Range = XN & { lo: number; hi: number; enough: boolean };
export type Twin = { planned: number; built: number; informative: number; right: number; base_failed: number };
export type Verdict = "pass" | "fail" | "na" | "borderline" | string;
export type Miss = { conv: string; kind: "missed" | "false_alarm"; expected: Verdict; why: string; verdict: Verdict; reason: string };
export type Status = "Fix first" | "Shaky" | "Too few to tell" | "No clear problems" | "Solid";
export type Card = {
  id: string; name: string; status: Status;
  /** Answers that failed on our side (timeouts, throttling) and were not counted anywhere. */
  errors?: number;
  catch: Range; catch_reason: XN | null; catch_majority: XN & { run1: number };
  false_alarms: Range; fa_pass: XN; fa_na: XN; flips: XN & { borderline: number; clear: number }; no_verdict: XN;
  twins: { must_fail: Twin; must_pass: Twin };
  disputed: { conv: string; generator: Verdict; checker: Verdict; verdict: Verdict }[];
  misses: Miss[];
};
export type Turn = { role: "user" | "agent" | "context" | "tool"; text: string };
export type Conv = {
  id: string; aimed_at: string | null; scenario: string; twin_of: string | null; twin_kind: string | null; turns: Turn[];
  variables: Record<string, unknown>;
  labels: Record<string, { expected: Verdict; why: string; turn: number }>;
  checker: Record<string, { verdict: Verdict; turn: number }>;
};
export type Code = "r" | "w" | "f" | "n" | "u";
export type Grid = { convs: string[]; aimed: Record<string, string>; cells: Record<string, Record<string, Code>> };
export type Fix = { summary: string; prompt: string; diff: [" " | "-" | "+", string][]; shown: string[] };
export type FixRun = {
  judge: string; status: "queued" | "running" | "done" | "failed";
  result?: { line: string; shown: { fixed: number; broke: number; n: number }; held_out: { fixed: number; broke: number; n: number }; before: Card; after: Card };
};
export type Report = {
  models: string[]; per_model: Record<string, { verdict: string; judges: Card[] }>;
  warnings: string[]; regenerated: string[]; compare?: { line: string };
};
export type RunStatus = "draft" | "queued" | "running" | "done" | "failed" | "waitlisted";
export type RunView = {
  status: RunStatus; position: number | null; eta_s: number | null;
  stage: "writing" | "checking" | "running" | "reasons" | "fixes" | "done" | null; stopped: null | "deadline" | "budget";
  judges: Judge[]; models: { id: string; label: string }[]; generator: string; checker: string; voice: boolean;
  sample: { id: string; aimed_at: string; turns: Turn[] } | null;
  grid: Grid | null; report: Report | null; convs: Conv[] | null;
  fixes: Record<string, Fix> | null; fix_run: FixRun | null; fixes_left: number;
  share: { id: string; names: Record<string, string> } | null;
  /** Conversations the user marked "label looks wrong". */
  flagged: string[];
  created_at: string; purge_at: string;
};
export type ShareCard = { name: string; status: Status; catch: XN; false_alarms: XN; flips: XN };
export type Shared = { judges: ShareCard[]; model: string; created_at: string };

const call = <T>(path: string, method: string, token?: string, body?: unknown) =>
  request<T>(BASE + path, method, body, token ? { "X-Judge-Token": token } : {});

export const judgeApi = {
  config: () => call<JudgeConfig>("/config", "GET"),
  split: (b: { prompts: string[]; agent?: string; voice: boolean; turnstile_token: string }) => call<Split>("/split", "POST", undefined, b),
  email: (t: string, b: { email: string; turnstile_token: string; selected: Selected[]; models: string[]; temperature: number; asked_model?: string }) =>
    call<{ sent: true; email: string }>("/email", "POST", t, b),
  verify: (t: string, code: string) => call<RunView>("/verify", "POST", t, { code }),
  resend: (t: string, turnstile_token: string) => call<{ sent: true }>("/resend", "POST", t, { turnstile_token }),
  run: (t: string) => call<RunView>("/run", "GET", t),
  start: (t: string) => call<RunView>("/start", "POST", t),
  label: (t: string, conv: string, wrong: boolean) => call<RunView>("/label", "POST", t, { conv, wrong }),
  fix: (t: string, judge: string, prompt: string) => call<RunView>("/fix", "POST", t, { judge, prompt }),
  share: (t: string, names: Record<string, string>) => call<{ share_id: string }>("/share", "POST", t, { names }),
  unshare: (t: string) => call<void>("/share", "DELETE", t),
  shared: (id: string) => call<Shared>(`/share/${encodeURIComponent(id)}`, "GET"),
  remove: (t: string) => call<void>("/run", "DELETE", t),
};
