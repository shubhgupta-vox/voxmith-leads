import { useState } from "react";
import { Link } from "react-router-dom";
import { CHECK, HERO, scoreLine } from "../data/judgeCopy";
import type { Judge, Split } from "../lib/judgeApi";
import { linkCls, muted } from "./parts";

export type Pick = { on: boolean; name: string; threshold: number | null };
export type Picks = Record<string, Pick>;

/** Supported judges start ticked, up to the limit. */
export const initialPicks = (judges: Judge[], max: number): Picks => {
  let left = max;
  return Object.fromEntries(judges.map((j) => [j.id, { on: !j.unsupported && left-- > 0, name: j.name, threshold: j.threshold }]));
};

export default function Chips({ split, picks, max, onChange }: { split: Split; picks: Picks; max: number; onChange: (id: string, p: Partial<Pick>) => void }) {
  const ok = split.judges.filter((j) => !j.unsupported);
  const on = ok.filter((j) => picks[j.id]?.on).length;
  if (!split.judges.length) return (
    <div className="space-y-3">
      <p>{CHECK.none}</p>
      <Link to="/judge/example/support" className={linkCls}>{HERO.example} &rarr;</Link>
    </div>
  );
  return (
    <div className="space-y-4">
      <p className="text-lg font-semibold tracking-tight">{CHECK.found(split.judges.map((j) => j.name))}</p>
      {split.keys_hidden > 0 && <p className={`rounded-lg bg-slate-100 p-3 text-sm dark:bg-slate-800 ${muted}`}>{CHECK.keys}</p>}
      {ok.length > max && <p className="font-semibold" aria-live="polite">{CHECK.pick(max)} <span className={`font-normal ${muted}`}>({on} of {max} picked)</span></p>}
      <ul className="space-y-3">
        {split.judges.map((j) => <Chip key={j.id} j={j} p={picks[j.id]} pickable={ok.length > max} full={on >= max} onChange={(p) => onChange(j.id, p)} />)}
      </ul>
    </div>
  );
}

function Chip({ j, p, pickable, full, onChange }: { j: Judge; p: Pick; pickable: boolean; full: boolean; onChange: (p: Partial<Pick>) => void }) {
  const [edit, setEdit] = useState(false);
  if (j.unsupported) return (
    <li className="rounded-xl border border-dashed border-slate-300 p-4 opacity-80 dark:border-slate-700">
      <p className="font-semibold">{j.name}</p>
      <p className={`mt-1 text-sm ${muted}`}>{j.unsupported}</p>
    </li>
  );
  const score = j.output_type === "score";
  return (
    <li className={`rounded-xl border p-4 transition-colors ${p.on || !pickable ? "border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/40" : "border-slate-200 opacity-70 dark:border-slate-800"}`}>
      <div className="flex items-start gap-3">
        {pickable && (
          <input type="checkbox" checked={p.on} disabled={!p.on && full} onChange={(e) => onChange({ on: e.target.checked })}
            aria-label={`Test ${p.name}`} className="mt-2.5 size-5 shrink-0 accent-brand" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input value={p.name} onChange={(e) => onChange({ name: e.target.value })} aria-label={CHECK.rename(j.name)} maxLength={60}
            className="-mx-1.5 block min-h-11 w-full rounded-md border border-transparent bg-transparent px-1.5 text-lg font-semibold hover:border-slate-300 focus:border-slate-400 dark:hover:border-slate-600" />
          <p className={`line-clamp-2 text-sm ${muted}`}>{j.rule}</p>
          {j.tips.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {j.tips.map((t) => (
                <li key={t} className="flex gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-sm text-amber-950 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-900">
                  <span aria-hidden="true">⚠</span><span className="sr-only">Tip: </span><span>{t}</span>
                </li>
              ))}
            </ul>
          )}
          <div className={`flex flex-wrap items-center gap-x-2 text-sm ${muted}`}>
            <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">{score && p.threshold != null ? scoreLine(j, p.threshold) : CHECK.passFail}</span>
            {score && !edit && <>· <button type="button" onClick={() => setEdit(true)} className={`min-h-11 ${linkCls}`}>{CHECK.change}</button></>}
            {score && edit && (
              <label className="flex items-center gap-2">
                · passes at
                <input type="number" min={j.scale_min ?? undefined} max={j.scale_max ?? undefined} value={p.threshold ?? ""} autoFocus
                  onChange={(e) => onChange({ threshold: e.target.value === "" ? null : Number(e.target.value) })}
                  className="min-h-11 w-20 rounded-lg border border-slate-400 px-2 dark:border-slate-600 dark:bg-slate-900" />
              </label>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
