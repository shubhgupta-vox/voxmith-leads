import { type FormEvent, useState } from "react";
import Turnstile from "../components/Turnstile";
import { Button, ErrorNote, Field, inputCls } from "../components/ui";
import { PASTE, SAMPLE_JUDGE } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { TURNSTILE_SITE_KEY } from "../lib/config";
import { type JudgeConfig, type Split, judgeApi } from "../lib/judgeApi";
import { muted } from "./parts";

export default function Paste({ cfg, onSplit }: { cfg: JudgeConfig; onSplit: (s: Split) => void }) {
  const [boxes, setBoxes] = useState([""]);
  const [agent, setAgent] = useState("");
  const [voice, setVoice] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const put = (i: number, v: string) => setBoxes((b) => b.map((x, j) => (j === i ? v : x)));
  const tooLong = (s: string) => s.length > cfg.max_prompt_chars;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const prompts = boxes.map((b) => b.trim()).filter(Boolean);
    if (!prompts.length) { setErr(PASTE.empty); return; }
    if (prompts.some(tooLong)) { setErr(PASTE.tooLong(cfg.max_prompt_chars)); return; }
    setBusy(true); setErr(null);
    try {
      onSplit(await judgeApi.split({ prompts, agent: agent.trim() || undefined, voice, turnstile_token: captcha }));
    } catch (x) {
      setErr(x instanceof ApiError ? x.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false); setCaptcha(""); setResetKey((k) => k + 1);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {boxes.map((b, i) => (
        <div key={i}>
          <div className="flex items-end justify-between gap-3">
            <label htmlFor={`jp-${i}`} className="block text-sm font-medium">{i === 0 ? PASTE.label : `Judge ${i + 1}`}</label>
            {i > 0 && <button type="button" className="min-h-11 shrink-0 text-sm font-semibold text-slate-600 hover:underline dark:text-slate-400" onClick={() => setBoxes((x) => x.filter((_, j) => j !== i))} aria-label={`Remove judge ${i + 1}`}>Remove</button>}
          </div>
          <div className="relative mt-1">
            <textarea id={`jp-${i}`} rows={i === 0 ? 10 : 6} value={b} onChange={(e) => put(i, e.target.value)}
              placeholder={i === 0 ? PASTE.placeholder : undefined}
              aria-describedby={i === 0 ? "jp-retention" : undefined} aria-invalid={tooLong(b) || undefined}
              className="block min-h-56 w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-3 font-mono text-sm leading-relaxed placeholder:text-slate-400 focus:border-brand focus:bg-white dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:bg-slate-950" spellCheck={false} />
            {i === 0 && !b && (
              <button type="button" onClick={() => put(0, SAMPLE_JUDGE)}
                className="absolute bottom-3 right-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:border-brand hover:text-brand-dark dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-brand-200">
                {PASTE.sample}
              </button>
            )}
          </div>
          {b.length > cfg.max_prompt_chars * 0.8 && (
            <p className={`mt-1 text-xs ${tooLong(b) ? "text-red-700 dark:text-red-400" : muted}`}>{b.length.toLocaleString("en")} / {cfg.max_prompt_chars.toLocaleString("en")} characters</p>
          )}
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {boxes.length < cfg.max_prompts
          ? <button type="button" onClick={() => setBoxes((b) => [...b, ""])} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-dark hover:underline dark:text-brand-200">+ {PASTE.more}</button>
          : <span />}
        <fieldset>
          <legend className="sr-only">{PASTE.kind}</legend>
          <div className="inline-flex rounded-lg border border-slate-300 p-0.5 dark:border-slate-600">
            {([[false, PASTE.chat], [true, PASTE.voice]] as const).map(([v, label]) => (
              <label key={label} className={`flex min-h-10 cursor-pointer items-center rounded-md px-4 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${voice === v ? "bg-ink text-white dark:bg-slate-100 dark:text-ink" : "text-slate-700 dark:text-slate-300"}`}>
                <input type="radio" name="jp-kind" className="sr-only" checked={voice === v} onChange={() => setVoice(v)} />{label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      {voice && <p className={`-mt-2 text-sm ${muted}`}>{PASTE.voiceHint}</p>}

      <details className="group rounded-xl border border-slate-200 px-4 dark:border-slate-800" open={!!agent}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold [&::-webkit-details-marker]:hidden">
          {PASTE.moreOptions}<span aria-hidden="true" className="text-slate-400 transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="pb-4">
          <Field label={PASTE.agent} hint={PASTE.agentHint}>
            {(p) => <input {...p} className={inputCls} value={agent} maxLength={300} onChange={(e) => setAgent(e.target.value)} />}
          </Field>
        </div>
      </details>

      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <p id="jp-retention" className={`text-xs sm:max-w-sm ${muted}`}>{PASTE.retention(cfg.retention_days)}</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Turnstile onToken={setCaptcha} resetKey={resetKey} />
          <Button type="submit" className="w-full sm:w-auto" disabled={busy || (!!TURNSTILE_SITE_KEY && !captcha)}>{busy ? PASTE.busy : PASTE.submit}</Button>
        </div>
      </div>
    </form>
  );
}
