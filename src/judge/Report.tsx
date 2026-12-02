import { useMemo, useState } from "react";
import { Fold } from "../components/toolPage";
import { Button, ErrorNote } from "../components/ui";
import { GRID, REPORT, SHARE, howWeMeasured } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { type Card, type RunView, judgeApi } from "../lib/judgeApi";
import { sortCards, splitVerdict, testSetCsv, testSetJson } from "../lib/judgeLogic";
import Grid from "./Grid";
import JudgeCard from "./JudgeCard";
import type { Focus, Labeler } from "./Misses";
import SharePanel from "./SharePanel";
import { Cta, Pill, ScoreBar, card, download, eyebrow, muted } from "./parts";

/** Small numbers in a scoreboard tile. */
const Mini = ({ label, r, tone }: { label: string; r: { x: number; n: number; lo?: number; hi?: number; enough?: boolean }; tone: "brand" | "red" | "amber" }) => (
  <div className="space-y-1">
    <div className="flex items-baseline justify-between gap-2 text-xs"><span className={muted}>{label}</span><span className="font-semibold tabular-nums">{r.n ? `${r.x}/${r.n}` : "–"}</span></div>
    <ScoreBar r={r} tone={tone} className="h-1" />
  </div>
);

/** Every judge side by side, weakest first; each tile jumps to its card. */
function Scoreboard({ cards }: { cards: Card[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <li key={c.id}>
          <a href={`#card-${c.id}`} className={`${card} lift flex h-full flex-col gap-3 p-4 hover:border-brand/50`}>
            <span className="flex items-start justify-between gap-2"><span className="min-w-0 break-words font-semibold">{c.name}</span><Pill status={c.status} /></span>
            <Mini label={REPORT.catches} r={c.catch} tone="brand" />
            <Mini label={REPORT.falseAlarms} r={c.false_alarms} tone={c.false_alarms.x ? "red" : "brand"} />
            <Mini label={REPORT.flipsShort} r={c.flips} tone="amber" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "Delete my data now": an inline second click, no browser dialog. */
export function DeleteData({ token, open = false, onDeleted }: { token: string; open?: boolean; onDeleted: () => void }) {
  const [ask, setAsk] = useState(open);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const del = async () => {
    setBusy(true); setErr(null);
    try { await judgeApi.remove(token); onDeleted(); } catch (x) { setErr(x instanceof ApiError ? x.message : "Couldn't delete. Please try again."); } finally { setBusy(false); }
  };
  if (!ask) return <button type="button" onClick={() => setAsk(true)} className={`min-h-11 text-sm underline hover:text-red-700 dark:hover:text-red-400 ${muted}`}>{REPORT.del}</button>;
  return (
    <div role="alertdialog" aria-labelledby="del-q" className="space-y-3 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/60">
      <p id="del-q">{REPORT.delConfirm}</p>
      {err && <ErrorNote>{err}</ErrorNote>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void del()} disabled={busy} autoFocus className="inline-flex min-h-11 items-center rounded-lg bg-red-700 px-5 font-semibold text-white hover:bg-red-800 disabled:opacity-50">{REPORT.delYes}</button>
        <Button variant="secondary" onClick={() => setAsk(false)}>{REPORT.delNo}</Button>
      </div>
    </div>
  );
}

export default function Report({ view, token, onView, onDeleted }: { view: RunView; token: string | null; onView: (v: RunView) => void; onDeleted?: () => void }) {
  const r = view.report!;
  const [m, setM] = useState(r.models[0]);
  const pm = r.per_model[m];
  const cards = useMemo(() => sortCards(pm?.judges ?? []), [pm]);
  const convs = useMemo(() => Object.fromEntries((view.convs ?? []).map((c) => [c.id, c])), [view.convs]);
  const label = (id: string) => view.models.find((x) => x.id === id)?.label ?? id;
  const l: Labeler = {
    flagged: new Set(view.flagged ?? []),
    onLabel: token ? async (conv, wrong) => {
      try { onView(await judgeApi.label(token, conv, wrong)); } catch { /* the button just stays as it was */ }
    } : undefined,
  };

  const v = splitVerdict(pm?.verdict ?? "");
  const [focus, setFocus] = useState<{ judge: string; f: Focus } | null>(null);

  return (
    <div className="space-y-10">
      <div className="space-y-5">
        {r.models.length > 1 && (
          <div role="group" aria-label="Model" className="inline-flex max-w-full flex-wrap rounded-lg border border-slate-300 p-0.5 dark:border-slate-600">
            {r.models.map((id) => (
              <button key={id} type="button" aria-pressed={m === id} onClick={() => setM(id)}
                className={`min-h-10 rounded-md px-4 text-sm font-semibold ${m === id ? "bg-ink text-white dark:bg-slate-100 dark:text-ink" : "text-slate-700 dark:text-slate-300"}`}>{label(id)}</button>
            ))}
          </div>
        )}
        <p className="max-w-3xl text-xl leading-snug sm:text-2xl">
          <span className="font-semibold tracking-tight">{v.lead}</span>{v.rest && <span className={muted}> {v.rest}</span>}
        </p>
        {cards.length > 1 && <Scoreboard cards={cards} />}
        {r.compare && <p className="rounded-xl border border-brand/30 bg-brand-50 p-4 text-sm text-ink dark:border-brand/40 dark:bg-brand/10 dark:text-slate-100">{r.compare.line}</p>}
        {view.stopped && <p className={`rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800 ${muted}`}>{REPORT.stopped(view.stopped)}</p>}
        {r.warnings.map((w) => <p key={w} className={`flex gap-2 text-sm ${muted}`}><span aria-hidden="true">ⓘ</span><span>{w}</span></p>)}
      </div>

      <div className="space-y-5">
        {cards.map((c) => <JudgeCard key={c.id} c={c} view={view} convs={convs} token={token} onView={onView} l={l} focus={focus?.judge === c.id ? focus.f : null} />)}
      </div>

      {view.grid && m === r.models[0] && (
        <section aria-labelledby="grid-h" className={`${card} space-y-4 p-5`}>
          <h2 id="grid-h" className={eyebrow}>{GRID.title}</h2>
          <Grid grid={view.grid} judges={view.judges} done onMiss={(j, c) => setFocus({ judge: j, f: { conv: c } })} />
        </section>
      )}

      <section aria-label="More details" className="border-t border-slate-200 dark:border-slate-700">
        <Fold title={REPORT.download}>
          <p>{REPORT.downloadNote}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => download("judge-test-set.json", testSetJson(view), "application/json")}>JSON</Button>
            <Button variant="secondary" onClick={() => download("judge-test-set.csv", testSetCsv(view), "text/csv")}>CSV</Button>
          </div>
        </Fold>
        <Fold title={REPORT.how}>{howWeMeasured(view).map((p) => <p key={p}>{p}</p>)}</Fold>
        {token && <Fold title={SHARE.title}><SharePanel token={token} view={view} cards={cards} onView={onView} /></Fold>}
      </section>

      {token && onDeleted && <DeleteData token={token} onDeleted={onDeleted} />}
      <Cta />
    </div>
  );
}
