import { useEffect, useState } from "react";
import { Button, ErrorNote } from "../components/ui";
import { GRID, RUN } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { type RunView, judgeApi } from "../lib/judgeApi";
import { etaMinutes, gridProgress, stageStep } from "../lib/judgeLogic";
import Grid from "./Grid";
import { Transcript, card, eyebrow, muted } from "./parts";

const SLOW_MS = 4 * 60 * 1000;

export default function LiveRun({ view, token, onView }: { view: RunView; token: string; onView: (v: RunView) => void }) {
  const [slow, setSlow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setSlow(true), SLOW_MS); return () => clearTimeout(t); }, []);

  if (view.status === "waitlisted") {
    const start = async () => {
      setBusy(true); setErr(null);
      try { onView(await judgeApi.start(token)); } catch (x) { setErr(x instanceof ApiError ? x.message : "Couldn't start. Please try again."); } finally { setBusy(false); }
    };
    return (
      <div className={`${card} space-y-4 p-6`}>
        <p className="text-lg">{RUN.waitlisted}</p>
        {err && <ErrorNote>{err}</ErrorNote>}
        <Button onClick={() => void start()} disabled={busy}>{RUN.start}</Button>
      </div>
    );
  }

  const step = view.status === "queued" ? -1 : stageStep(view.stage);
  const aimed = view.sample && view.judges.find((j) => j.id === view.sample!.aimed_at);
  const prog = view.grid && view.grid.convs.length > 0 ? gridProgress(view.grid, view.judges.length) : null;
  return (
    <div className="space-y-6">
      <div className={`${card} space-y-5 p-5 sm:p-6`}>
        <ol className="grid gap-3 sm:grid-cols-4">
          {RUN.steps.map((s, i) => {
            const state = i < step ? "done" : i === step ? "now" : "todo";
            return (
              <li key={s} className={`flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2 ${state === "todo" ? "text-slate-400 dark:text-slate-500" : ""}`} aria-current={state === "now" ? "step" : undefined}>
                <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${state === "done" ? "bg-green-600 text-white" : state === "now" ? "bg-brand text-white ring-4 ring-brand/20 motion-safe:animate-pulse" : "border border-slate-300 dark:border-slate-600"}`}>{state === "done" ? "✓" : i + 1}</span>
                <span className={`text-sm ${state === "now" ? "font-semibold" : ""}`}>{s}<span className="sr-only">{state === "done" ? " (done)" : state === "now" ? " (in progress)" : ""}</span></span>
              </li>
            );
          })}
        </ol>
        <div aria-live="polite" className={`space-y-1 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 ${muted}`}>
          <p>{view.status === "queued" && view.position ? RUN.queue(view.position, etaMinutes(view.eta_s)) : RUN.wait(view.eta_s ? etaMinutes(view.eta_s) : null)}</p>
          {slow && <p>{RUN.slow}</p>}
        </div>
      </div>
      {prog && view.grid && (
        <section aria-labelledby="live-grid" className={`${card} space-y-4 p-5`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="live-grid" className={eyebrow}>{GRID.title}</h2>
            <span className="text-sm font-semibold tabular-nums">{RUN.tally(prog.done, prog.total)}</span>
          </div>
          <Grid grid={view.grid} judges={view.judges} done={false} />
        </section>
      )}
      {!prog && (
        <section aria-labelledby="live-grid" className={`${card} space-y-4 p-5`}>
          <h2 id="live-grid" className={eyebrow}>{GRID.title}</h2>
          <p className={`text-sm ${muted}`}>{RUN.gridSoon}</p>
          <ul aria-hidden="true" className="space-y-4">
            {view.judges.map((j) => (
              <li key={j.id} className="space-y-2">
                <p className={eyebrow}>{j.name}</p>
                <div className="h-5 rounded-[4px] bg-gradient-to-r from-slate-200 to-transparent motion-safe:animate-pulse dark:from-slate-800" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {view.sample && (
        <section aria-labelledby="live-sample" className={`${card} space-y-4 p-5`}>
          <h2 id="live-sample" className={eyebrow}>{RUN.sample(aimed?.name ?? "first")}</h2>
          <Transcript turns={view.sample.turns} />
        </section>
      )}
    </div>
  );
}
