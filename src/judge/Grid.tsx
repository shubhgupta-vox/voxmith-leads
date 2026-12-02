import { GRID } from "../data/judgeCopy";
import type { Code, Grid as G, Judge } from "../lib/judgeApi";
import { CELL, cellFor } from "../lib/judgeLogic";
import { cellCls, cellGlyph, eyebrow, muted } from "./parts";

const LEGEND: (Code | "wait")[] = ["r", "w", "f", "n", "u", "wait"];

/** One row per judge, one square per conversation (wrapping). Tap a red square to open that miss. */
export default function Grid({ grid, judges, done, onMiss }: { grid: G; judges: Judge[]; done: boolean; onMiss?: (judge: string, conv: string) => void }) {
  const all = Object.values(grid.cells).flatMap((row) => Object.values(row));
  const right = all.filter((c) => c === "r").length, wrong = all.filter((c) => c === "w").length;
  const present = new Set<Code | "wait">(all as Code[]);
  if (!done && all.length < grid.convs.length * judges.length) present.add("wait");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        {LEGEND.filter((k) => present.has(k)).map((k) => (
          <span key={k} className={`flex items-center gap-1.5 ${muted}`}>
            <span aria-hidden="true" className={`size-3.5 ${cellCls(k === "wait" ? undefined : k)}`}>{k === "wait" ? "" : cellGlyph(k)}</span>{CELL[k].label}
          </span>
        ))}
        {onMiss && wrong > 0 && <span className={muted}>· {GRID.tapHint}</span>}
      </div>
      <p className="sr-only" aria-live="polite">{right} right and {wrong} wrong so far.</p>
      <ul className="space-y-4">
        {judges.map((j) => (
          <li key={j.id} className="space-y-2">
            <p className={eyebrow}>{j.name}</p>
            <div className="flex flex-wrap gap-1">
              {grid.convs.map((conv) => {
                const code = grid.cells[j.id]?.[conv] as Code | undefined;
                const c = cellFor(code, done);
                if (!c) return null;
                const label = `${conv}, ${j.name}: ${c.label}`;
                const cls = `size-5 ${cellCls(code)} ${!done && code ? "pop-in" : ""}`;
                return onMiss && code === "w"
                  ? <button key={conv} type="button" title={label} aria-label={`${label}. Show this miss`} onClick={() => onMiss(j.id, conv)} className={`${cls} hover:ring-2 hover:ring-red-500 hover:ring-offset-1 dark:ring-offset-slate-900`}>{cellGlyph(code)}</button>
                  : <span key={conv} title={label} className={cls}>{cellGlyph(code)}</span>;
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
