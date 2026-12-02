// Small pieces shared by the Evals for Evals screens (light + dark).
import { type ReactNode, useEffect } from "react";
import { APP_URL, BOOK_URL, REPORT } from "../data/judgeCopy";
import type { Code, Turn } from "../lib/judgeApi";
import { type Tone, CELL, barParts, roleName, statusTone } from "../lib/judgeLogic";

export const card = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
export const muted = "text-slate-600 dark:text-slate-400";
export const linkCls = "font-semibold text-brand-dark underline-offset-2 hover:underline dark:text-brand-200";
export const eyebrow = "text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";
export const kicker = "text-sm font-semibold uppercase tracking-wide text-brand-dark dark:text-brand-200";
/** Page frame for every /judge screen; the header lines up with it (App.tsx). */
export const frame = "mx-auto w-full max-w-5xl px-4";

export const TONE: Record<Tone, string> = {
  red: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  grey: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  green: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
};
const DOT: Record<Tone, string> = { red: "bg-red-500", amber: "bg-amber-500", grey: "bg-slate-400", green: "bg-green-500" };

/** The status the server sent ("Fix first", "Shaky", ...), word for word, with a colour dot. */
export const Pill = ({ status }: { status: string }) => {
  const t = statusTone(status);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[t]}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT[t]}`} />{status}
    </span>
  );
};

/** Browser tab title while a page is open. */
export function useTitle(title: string) {
  useEffect(() => {
    const old = document.title;
    document.title = title;
    return () => { document.title = old; };
  }, [title]);
}

const BAR: Record<"brand" | "red" | "amber" | "green" | "slate", string> = { brand: "bg-brand", red: "bg-red-500", amber: "bg-amber-500", green: "bg-green-500", slate: "bg-slate-400 dark:bg-slate-500" };
/** x of n as a bar. The lighter band behind it is the honest range (only when there are enough cases). */
export function ScoreBar({ r, tone = "brand", className = "h-1.5" }: { r: { x: number; n: number; lo?: number; hi?: number; enough?: boolean }; tone?: keyof typeof BAR; className?: string }) {
  const { value, range } = barParts(r);
  return (
    <div aria-hidden="true" className={`relative overflow-hidden rounded-full ${className.includes("bg-") ? "" : "bg-slate-200 dark:bg-slate-800"} ${className}`}>
      {range && <div className={`absolute inset-y-0 rounded-full opacity-25 ${BAR[tone]}`} style={{ left: `${range.lo}%`, width: `${Math.max(range.hi - range.lo, 1)}%` }} />}
      <div className={`bar absolute inset-y-0 left-0 rounded-full ${BAR[tone]}`} style={{ width: `${value}%` }} />
    </div>
  );
}

/** One grid square. Colour plus a glyph for wrong / different / no answer, so colour is never the only signal. */
const CELL_CLS: Record<Code | "wait", string> = {
  r: "bg-emerald-500/80 dark:bg-emerald-500/70",
  w: "bg-red-500 text-white",
  f: "bg-amber-400 text-amber-950",
  n: "bg-slate-300 text-slate-700 dark:bg-slate-600 dark:text-slate-100",
  u: "bg-slate-200 dark:bg-slate-800",
  wait: "bg-slate-200 motion-safe:animate-pulse dark:bg-slate-700",
};
export const cellCls = (code: Code | undefined) => `grid shrink-0 place-items-center rounded-[4px] text-[10px] font-bold leading-none ${CELL_CLS[code ?? "wait"]}`;
export const cellGlyph = (code: Code | undefined) => (code === "w" || code === "f" || code === "n" ? CELL[code].glyph : "");

/** A row of cells for one judge, decorative (the numbers are said elsewhere in words). */
export function CellStrip({ codes, size = "size-3.5", animate = false, glyphs = true }: { codes: (Code | undefined)[]; size?: string; animate?: boolean; glyphs?: boolean }) {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-[3px]">
      {codes.map((c, i) => (
        <span key={i} className={`${size} ${cellCls(c)} ${animate ? "pop-in" : ""}`} style={animate ? { animationDelay: `${i * 30}ms` } : undefined}>{glyphs ? cellGlyph(c) : ""}</span>
      ))}
    </div>
  );
}

/** A conversation as chat bubbles; `mark` rings the turn a label points at (-1 or missing = none). */
export function Transcript({ turns, mark }: { turns: Turn[]; mark?: number }) {
  return (
    <ol className="space-y-2 text-sm">
      {turns.map((t, i) => {
        const side = t.role === "user" ? "ml-auto bg-slate-100 dark:bg-slate-800" : t.role === "agent" ? "bg-brand-50 dark:bg-brand/15" : "w-full border border-dashed border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400";
        return (
          <li key={i} className={`flex ${t.role === "user" ? "justify-end" : ""}`}>
            <div className={`max-w-[88%] rounded-2xl px-3.5 py-2 ${side} ${i === mark ? "ring-2 ring-amber-400" : ""}`}>
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{roleName(t.role)}</span>
              <span className="whitespace-pre-wrap break-words">{t.text}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const ext = "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2 font-semibold";
export function Cta() {
  return (
    <section className="on-dark relative overflow-hidden rounded-2xl bg-ink px-6 py-12 text-center text-white ring-1 ring-white/10">
      <div aria-hidden="true" className="absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-brand/30 blur-3xl" />
      <h2 className="relative text-2xl font-semibold tracking-tight">{REPORT.cta}</h2>
      <div className="relative mt-6 flex flex-wrap justify-center gap-3">
        <a href={BOOK_URL} target="_blank" rel="noopener" className={`${ext} bg-brand text-white hover:bg-brand-dark`}>{REPORT.book}</a>
        <a href={APP_URL} target="_blank" rel="noopener" className={`${ext} border border-white/30 text-white hover:bg-white/10`}>{REPORT.try}</a>
      </div>
    </section>
  );
}

/** Save text as a file, built in the browser. */
export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Skeleton block while something loads (pulses only when motion is allowed). */
export const Skeleton = ({ className }: { className: string }) => <div aria-hidden="true" className={`rounded-2xl bg-slate-100 motion-safe:animate-pulse dark:bg-slate-800/60 ${className}`} />;
export const Loading = () => (
  <div role="status" className="space-y-4"><span className="sr-only">Loading…</span><Skeleton className="h-10 w-2/3" /><Skeleton className="h-32" /><Skeleton className="h-64" /></div>
);

/** Empty / error state: a centred card with one sentence and one action. */
export function Notice({ icon = "!", children, action }: { icon?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`${card} flex flex-col items-center gap-4 px-6 py-10 text-center`}>
      <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-brand-50 text-xl font-bold text-brand-dark dark:bg-brand/15 dark:text-brand-200">{icon}</span>
      <div className="max-w-md text-base">{children}</div>
      {action}
    </div>
  );
}
