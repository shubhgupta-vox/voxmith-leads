// Landing visuals. Every number and cell here comes from a real precomputed example (public/judge/examples).
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EXAMPLES, HERO, REPORT } from "../data/judgeCopy";
import type { Card, RunView } from "../lib/judgeApi";
import { rowCodes, sortCards, verdictWord } from "../lib/judgeLogic";
import { CellStrip, Pill, ScoreBar, Skeleton, card, eyebrow, muted } from "./parts";

type Pack = { id: string; title: string; judges: number; model: string };

const cache = new Map<string, Promise<RunView>>();
const loadExample = (id: string) => {
  if (!cache.has(id)) cache.set(id, fetch(`/judge/examples/${encodeURIComponent(id)}.json`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }));
  return cache.get(id)!;
};
const firstCards = (v: RunView): Card[] => sortCards(v.report?.per_model[v.report.models[0]]?.judges ?? []);

function Metric({ label, x, n, r, tone }: { label: string; x: number; n: number; r: Card["catch"]; tone: "brand" | "red" }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={muted}>{label}</span>
        <span className="font-semibold tabular-nums">{x}<span className="text-slate-400">/{n}</span></span>
      </div>
      <ScoreBar r={r} tone={tone} />
    </div>
  );
}

/** Hero: the weakest judge of the support example as a report card, the next one peeking out behind it. */
export function HeroVisual() {
  const [v, setV] = useState<RunView | null>(null);
  useEffect(() => { loadExample("support").then(setV, () => {}); }, []);
  if (!v?.grid) return <Skeleton className="h-[22rem] w-full" />;
  const [top, next] = firstCards(v);
  if (!top) return null;
  const miss = top.misses[0];
  const model = v.models[0]?.label;
  return (
    <figure className="relative mx-auto w-full max-w-md lg:mt-6">
      <figcaption className="sr-only">{HERO.visual}: {top.name} judge, {top.status}. Caught {top.catch.x} of {top.catch.n} broken conversations; {top.false_alarms.x} false alarms in {top.false_alarms.n}.</figcaption>
      {next && v.grid && (
        <div aria-hidden="true" className={`${card} absolute inset-x-6 -top-10 hidden px-4 pb-8 pt-3 opacity-80 sm:block lg:rotate-2`}>
          <div className="flex items-center justify-between gap-2"><span className="font-semibold">{next.name}</span><Pill status={next.status} /></div>
        </div>
      )}
      <div aria-hidden="true" className={`${card} relative space-y-4 p-5 shadow-xl shadow-slate-900/5 lg:-rotate-1 dark:shadow-black/30`}>
        <div className="flex items-center justify-between gap-2">
          <p className={eyebrow}>{HERO.visual}</p>
          {model && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{model}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold tracking-tight">{top.name}</h3>
          <Pill status={top.status} />
        </div>
        <div className="space-y-3">
          <Metric label={REPORT.catches} x={top.catch.x} n={top.catch.n} r={top.catch} tone="brand" />
          <Metric label={REPORT.falseAlarms} x={top.false_alarms.x} n={top.false_alarms.n} r={top.false_alarms} tone="red" />
        </div>
        <CellStrip codes={rowCodes(v.grid, top.id, true)} size="size-3.5 sm:size-4" animate />
        {miss && (
          <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={muted}>{REPORT.shouldBe}</span><strong>{verdictWord(miss.expected)}</strong>
              <span aria-hidden="true" className="text-slate-400">→</span>
              <span className={muted}>{REPORT.judgeSaid}</span><strong className="text-red-700 dark:text-red-400">{verdictWord(miss.verdict)}</strong>
            </p>
            <p className={`line-clamp-2 ${muted}`}>{miss.why}</p>
          </div>
        )}
      </div>
    </figure>
  );
}

function ExampleCard({ p, load }: { p: Pack; load: boolean }) {
  const [v, setV] = useState<RunView | null>(null);
  useEffect(() => { if (load) loadExample(p.id).then(setV, () => {}); }, [load, p.id]);
  const cards = v ? firstCards(v) : [];
  return (
    <Link to={`/judge/example/${p.id}`} className={`${card} lift group flex min-h-44 flex-col gap-3 p-4 hover:border-brand/50 hover:shadow-md`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={muted}>{p.model}</span>
        <span className={muted}>{EXAMPLES.judges(p.judges)}</span>
      </div>
      <p className="font-semibold leading-snug text-ink group-hover:text-brand-dark dark:text-slate-100 dark:group-hover:text-brand-200">{p.title}</p>
      <div className="mt-auto space-y-2">
        {v?.grid && cards[0] ? (
          <>
            <div className="flex flex-wrap gap-1.5">{cards.map((c) => <Pill key={c.id} status={c.status} />)}</div>
            <CellStrip codes={rowCodes(v.grid, cards[0].id, true).slice(0, 30)} size="size-2.5" glyphs={false} />
          </>
        ) : <Skeleton className="h-10" />}
      </div>
    </Link>
  );
}

/** Every example as a card; the JSON for each loads once the section is near the screen. */
export function ExampleGrid() {
  const [packs, setPacks] = useState<Pack[]>([]);
  const [near, setNear] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { fetch("/judge/examples/index.json").then((r) => r.json()).then(setPacks, () => {}); }, []);
  useEffect(() => {
    if (!ref.current || near) return;
    if (!("IntersectionObserver" in window)) { setNear(true); return; }
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setNear(true); }, { rootMargin: "300px" });
    o.observe(ref.current);
    const t = setTimeout(() => setNear(true), 2500);  // after the page settles, even if nobody scrolls
    return () => { o.disconnect(); clearTimeout(t); };
  }, [near]);
  return (
    <div ref={ref} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {packs.length ? packs.map((p) => <ExampleCard key={p.id} p={p} load={near} />) : Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-44" />)}
    </div>
  );
}

/** The other examples as a sideways-scrolling chip row (scrolls inside itself, never the page). */
export function ExampleChips({ current }: { current: string }) {
  const [packs, setPacks] = useState<Pack[]>([]);
  useEffect(() => { fetch("/judge/examples/index.json").then((r) => r.json()).then(setPacks, () => {}); }, []);
  if (!packs.length) return null;
  return (
    <nav aria-label="Examples" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
      {packs.map((p) => (
        <Link key={p.id} to={`/judge/example/${p.id}`} aria-current={p.id === current ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold ${p.id === current ? "border-ink bg-ink text-white dark:border-slate-100 dark:bg-slate-100 dark:text-ink" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"}`}>
          {p.title.split(":")[0]}
        </Link>
      ))}
    </nav>
  );
}
