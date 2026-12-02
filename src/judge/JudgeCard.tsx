import { useEffect, useState } from "react";
import { FIX, REPORT, cardLines, twinLines } from "../data/judgeCopy";
import type { Card, Conv, Range, RunView } from "../lib/judgeApi";
import { countRange, rowCodes } from "../lib/judgeLogic";
import FixPanel from "./FixPanel";
import Misses, { type Focus, type Labeler } from "./Misses";
import { CellStrip, Pill, ScoreBar, card, eyebrow, muted } from "./parts";

const spread = (r: Range) => {
  if (!r.n) return null;
  if (!r.enough) return cardLines.few(r.n);
  const { lo, hi } = countRange(r);
  return cardLines.range(lo, hi, r.n);
};

/** One number with its bar and plain sentence. `r` carries the honest range when there is one. */
function Metric({ label, ask, x, n, r, tone, line, sub }: { label: string; ask: string; x: number; n: number; r: { x: number; n: number; lo?: number; hi?: number; enough?: boolean }; tone: "brand" | "red" | "amber"; line: string; sub: (string | null)[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <dt className={eyebrow}>{label}</dt>
        <span aria-hidden="true" className="text-2xl font-semibold tabular-nums tracking-tight">{n ? x : "–"}<span className="text-base font-medium text-slate-400">{n ? `/${n}` : ""}</span></span>
      </div>
      <p className={`text-xs ${muted}`}>{ask}</p>
      <ScoreBar r={r} tone={tone} />
      <dd className="space-y-0.5 text-sm">
        <p>{line}</p>
        {sub.filter(Boolean).map((s) => <p key={s} className={muted}>{s}</p>)}
      </dd>
    </div>
  );
}

type Tab = "misses" | "fix" | null;

export default function JudgeCard({ c, view, convs, token, onView, l, focus }: { c: Card; view: RunView; convs: Record<string, Conv>; token: string | null; onView: (v: RunView) => void; l: Labeler; focus?: Focus }) {
  const fix = view.fixes?.[c.id];
  const hasMisses = c.misses.length > 0 || c.disputed.length > 0 || l.flagged.size > 0;
  const [tab, setTab] = useState<Tab>(null);
  useEffect(() => { if (focus) setTab("misses"); }, [focus]);
  const nv = cardLines.noVerdict(c), ours = cardLines.errors(c);
  const fa = c.false_alarms.x > 0 ? "red" : "brand";
  const tabs = [
    hasMisses && { id: "misses" as const, label: REPORT.misses(c.misses.length) },
    fix && { id: "fix" as const, label: FIX.title },
  ].filter(Boolean) as { id: "misses" | "fix"; label: string }[];

  return (
    <article id={`card-${c.id}`} aria-labelledby={`card-${c.id}-h`} className={`${card} scroll-mt-6 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <h3 id={`card-${c.id}-h`} className="min-w-0 break-words text-lg font-semibold tracking-tight">{c.name}</h3>
          <Pill status={c.status} />
        </div>
        {view.grid && <div className="hidden max-w-[50%] lg:block"><CellStrip codes={rowCodes(view.grid, c.id, true)} size="size-2" glyphs={false} /></div>}
      </div>
      <dl className="grid gap-6 px-5 py-5 sm:grid-cols-3">
        <Metric label={REPORT.catches} ask={REPORT.catchesAsk} x={c.catch.x} n={c.catch.n} r={c.catch} tone="brand" line={cardLines.catches(c)}
          sub={[cardLines.catchReason(c), spread(c.catch), cardLines.majority(c)]} />
        <Metric label={REPORT.falseAlarms} ask={REPORT.falseAlarmsAsk} x={c.false_alarms.x} n={c.false_alarms.n} r={c.false_alarms} tone={fa} line={cardLines.falseAlarms(c)}
          sub={[spread(c.false_alarms)]} />
        <Metric label={REPORT.flipsShort} ask={REPORT.flipsAsk} x={c.flips.x} n={c.flips.n} r={c.flips} tone="amber" line={cardLines.flips(c)}
          sub={[nv && `${REPORT.noVerdict}: ${nv}`]} />
      </dl>
      <div className="space-y-1 border-t border-slate-100 px-5 py-4 text-sm dark:border-slate-800">
        <p className={eyebrow}>{REPORT.twins}</p>
        <p className={`text-xs ${muted}`}>{REPORT.twinsAsk}</p>
        {twinLines(c.twins).map((t) => <p key={t}>{t}</p>)}
        {ours && <p className={muted}>{ours}</p>}
      </div>
      {tabs.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 px-5 py-3 sm:flex dark:border-slate-800">
            {tabs.map((t) => (
              <button key={t.id} type="button" aria-expanded={tab === t.id} aria-controls={`card-${c.id}-${t.id}`} onClick={() => setTab(tab === t.id ? null : t.id)}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${tab === t.id ? "bg-ink text-white dark:bg-slate-100 dark:text-ink" : "border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"}`}>
                {t.label}<span aria-hidden="true" className={`transition-transform ${tab === t.id ? "rotate-180" : ""}`}>⌄</span>
              </button>
            ))}
          </div>
          {tab === "misses" && <div id={`card-${c.id}-misses`} className="border-t border-slate-100 px-5 py-5 dark:border-slate-800"><Misses c={c} convs={convs} l={l} focus={focus} /></div>}
          {tab === "fix" && fix && <div id={`card-${c.id}-fix`} className="border-t border-slate-100 px-5 py-5 dark:border-slate-800"><FixPanel jid={c.id} fix={fix} view={view} token={token} onView={onView} /></div>}
        </>
      )}
    </article>
  );
}
