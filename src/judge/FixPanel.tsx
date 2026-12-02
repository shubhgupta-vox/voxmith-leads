import { useState } from "react";
import { useCopy } from "../components/toolPage";
import { Button, ErrorNote, inputCls } from "../components/ui";
import { FIX, REPORT } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { type Card, type Fix, type RunView, type XN, judgeApi } from "../lib/judgeApi";
import { Pill, ScoreBar, eyebrow, muted } from "./parts";

const LINE: Record<string, string> = {
  "-": "bg-red-500/15 text-red-200",
  "+": "bg-emerald-500/15 text-emerald-200",
  " ": "text-slate-400",
};

/** Before and after for one number: two bars and an arrow. Lower is better unless `up`. */
function Change({ label, a, b, up }: { label: string; a: XN; b: XN; up: boolean }) {
  const better = up ? b.x / (b.n || 1) > a.x / (a.n || 1) : b.x / (b.n || 1) < a.x / (a.n || 1);
  const same = a.x === b.x && a.n === b.n;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className={eyebrow}>{label}</span>
        <span className="text-sm font-semibold tabular-nums">
          {a.x}/{a.n} <span aria-hidden="true" className="text-slate-400">→</span><span className="sr-only">then</span> <span className={same ? "" : better ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>{b.x}/{b.n}</span>
        </span>
      </div>
      <ScoreBar r={a} tone="slate" />
      <ScoreBar r={b} tone={same ? "brand" : better ? "green" : "red"} />
    </div>
  );
}
const BeforeAfter = ({ a, b }: { a: Card; b: Card }) => (
  <div className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
    <div className="flex flex-wrap items-center gap-2 text-sm"><span className={muted}>{FIX.before}</span><Pill status={a.status} /><span aria-hidden="true" className="text-slate-400">→</span><span className={muted}>{FIX.after}</span><Pill status={b.status} /></div>
    <div className="grid gap-4 sm:grid-cols-3">
      <Change label={REPORT.catches} a={a.catch} b={b.catch} up />
      <Change label={REPORT.falseAlarms} a={a.false_alarms} b={b.false_alarms} up={false} />
      <Change label={REPORT.flipsShort} a={a.flips} b={b.flips} up={false} />
    </div>
  </div>
);

/** Suggested prompt edit as a diff, an editable copy, and the one free re-test. token=null: example, no re-test. */
export default function FixPanel({ jid, fix, view, token, onView }: { jid: string; fix: Fix; view: RunView; token: string | null; onView: (v: RunView) => void }) {
  const [prompt, setPrompt] = useState(fix.prompt);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = view.fix_run?.judge === jid ? view.fix_run : null;
  const running = view.fix_run?.status === "queued" || view.fix_run?.status === "running";
  const { done, copy } = useCopy(prompt);

  async function retest() {
    if (!token) return;
    setBusy(true); setErr(null);
    try { onView(await judgeApi.fix(token, jid, prompt)); } catch (x) { setErr(x instanceof ApiError ? x.message : "Couldn't start the re-test. Please try again."); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <p>{fix.summary}</p>
      <div className="overflow-hidden rounded-xl bg-slate-950 py-2 font-mono text-[13px] leading-relaxed ring-1 ring-slate-800">
        {fix.diff.map(([op, line], i) => (
          <p key={i} className={`flex px-4 py-0.5 ${LINE[op]}`}>
            <span aria-hidden="true" className="w-5 shrink-0 select-none opacity-60">{op}</span>
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words"><span className="sr-only">{op === "+" ? "Added: " : op === "-" ? "Removed: " : ""}</span>{line || " "}</span>
          </p>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {token && <Button onClick={() => void retest()} disabled={busy || running || view.fixes_left < 1 || !prompt.trim()}>{FIX.retest(view.fixes_left)}</Button>}
        <Button variant="secondary" onClick={() => void copy()}>{done ? FIX.copied : FIX.copy}</Button>
      </div>
      {token && view.fixes_left < 1 && !run && <p className={`text-sm ${muted}`}>{FIX.used}</p>}
      {!token && <p className={`text-sm ${muted}`}>{FIX.example}</p>}
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-brand-dark hover:underline dark:text-brand-200 [&::-webkit-details-marker]:hidden">
          {FIX.editOpen}<span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <label htmlFor={`fix-${jid}`} className="mt-2 block text-sm font-medium text-ink dark:text-slate-100">{FIX.edit}</label>
        <textarea id={`fix-${jid}`} rows={8} value={prompt} onChange={(e) => setPrompt(e.target.value)} spellCheck={false} className={`${inputCls} font-mono text-sm`} />
      </details>
      {err && <ErrorNote>{err}</ErrorNote>}
      {run && (
        <div aria-live="polite" className="space-y-3">
          {(run.status === "queued" || run.status === "running") && <p className="motion-safe:animate-pulse">{FIX.busy}</p>}
          {run.status === "failed" && <p>{FIX.failed}</p>}
          {run.status === "done" && run.result && (
            <>
              <p className="font-semibold text-ink dark:text-slate-100">{run.result.line}</p>
              <BeforeAfter a={run.result.before} b={run.result.after} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
