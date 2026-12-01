import { useEffect, useState } from "react";
import { REPORT } from "../data/judgeCopy";
import type { Card, Conv, Miss } from "../lib/judgeApi";
import { firstUserLine, missGroups, verdictWord } from "../lib/judgeLogic";
import { Transcript, eyebrow, muted } from "./parts";

export type Labeler = { flagged: Set<string>; onLabel?: (conv: string, wrong: boolean) => Promise<void> };

/** One button per conversation: mark the label wrong, or undo. In the example there is no server, so it only explains. */
function LabelButton({ conv, l }: { conv: string; l: Labeler }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(false);
  const wrong = l.flagged.has(conv);
  const click = async () => {
    if (!l.onLabel) { setNote(true); return; }
    setBusy(true);
    try { await l.onLabel(conv, !wrong); } finally { setBusy(false); }
  };
  return (
    <div>
      <button type="button" onClick={() => void click()} disabled={busy} aria-pressed={wrong}
        className={`min-h-11 text-sm font-semibold underline-offset-2 hover:underline disabled:opacity-50 ${wrong ? "rounded-lg bg-amber-50 px-3 text-amber-900 dark:bg-amber-950 dark:text-amber-200" : "text-slate-600 dark:text-slate-400"}`}>
        {wrong ? REPORT.unWrongLabel : REPORT.wrongLabel}
      </button>
      {note && <p role="status" className={`mt-1 text-sm ${muted}`}>{REPORT.exampleLabel}</p>}
    </div>
  );
}

const SHOW = 3;
/** A grid tap: a new object each time, so tapping the same square twice still scrolls. */
export type Focus = { conv: string } | null;

function Pair({ m }: { m: Miss }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200"><span className="font-normal text-slate-500 dark:text-slate-400">{REPORT.shouldBe} </span>{verdictWord(m.expected)}</span>
      <span aria-hidden="true" className="text-slate-400">→</span>
      <span className="rounded-md bg-red-50 px-2 py-1 font-semibold text-red-800 dark:bg-red-950/70 dark:text-red-300"><span className="font-normal opacity-80">{REPORT.judgeSaid} </span>{verdictWord(m.verdict)}</span>
    </span>
  );
}

function Row({ c, m, conv, l, open, onToggle }: { c: Card; m: Miss; conv?: Conv; l: Labeler; open: boolean; onToggle: () => void }) {
  const id = `miss-${c.id}-${m.conv}`;
  return (
    <li id={id} tabIndex={-1} className="scroll-mt-6 rounded-xl border border-slate-200 dark:border-slate-800">
      <button type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={onToggle}
        className="flex w-full flex-col gap-2 rounded-xl p-3 text-left hover:bg-slate-50 sm:flex-row sm:items-start sm:justify-between sm:gap-4 dark:hover:bg-slate-800/50">
        <span className="min-w-0 flex-1">
          <span className={`block font-mono text-[11px] ${muted}`}>{m.conv}</span>
          <span className="mt-0.5 line-clamp-1 text-sm text-ink dark:text-slate-100">{conv ? `“${firstUserLine(conv.turns)}”` : m.why}</span>
          <span className={`mt-1 text-sm ${open ? "" : "line-clamp-2"} ${muted}`}>{m.why}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2"><Pair m={m} /><span aria-hidden="true" className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}>⌄</span></span>
      </button>
      {open && (
        <div id={`${id}-body`} className="space-y-3 border-t border-slate-200 p-3 dark:border-slate-800">
          {m.reason && <p className="text-sm"><strong>{REPORT.judgeSaid}:</strong> {m.reason}</p>}
          {conv && <Transcript turns={conv.turns} mark={conv.labels[c.id]?.turn} />}
          <LabelButton conv={m.conv} l={l} />
        </div>
      )}
    </li>
  );
}

function Group({ title, items, c, convs, l, focus }: { title: string; items: Miss[]; c: Card; convs: Record<string, Conv>; l: Labeler; focus?: Focus }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  useEffect(() => {
    const f = focus?.conv;
    if (!f || !items.some((m) => m.conv === f)) return;
    setOpen((o) => new Set(o).add(f));
    if (items.findIndex((m) => m.conv === f) >= SHOW) setAll(true);
    setTimeout(() => {
      const el = document.getElementById(`miss-${c.id}-${f}`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.focus({ preventScroll: true });
    }, 60);
    // Only a new tap should scroll; `items` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);
  if (!items.length) return null;
  const shown = all ? items : items.slice(0, SHOW);
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <div className="space-y-2">
      <p className={eyebrow}>{title} ({items.length})</p>
      {items.some((m) => m.expected === "na") && <p className={`text-sm ${muted}`}>{REPORT.naHint}</p>}
      <ol className="space-y-2">{shown.map((m) => <Row key={m.conv} c={c} m={m} conv={convs[m.conv]} l={l} open={open.has(m.conv)} onToggle={() => toggle(m.conv)} />)}</ol>
      {items.length > SHOW && (
        <button type="button" onClick={() => setAll(!all)} className="min-h-11 text-sm font-semibold text-brand-dark hover:underline dark:text-brand-200">
          {all ? REPORT.showFewer : REPORT.showMore(items.length - SHOW)}
        </button>
      )}
    </div>
  );
}

export default function Misses({ c, convs, l, focus }: { c: Card; convs: Record<string, Conv>; l: Labeler; focus?: Focus }) {
  // A marked conversation leaves the scores (and so the misses); list it here so it can be undone.
  const marked = [...l.flagged].filter((id) => convs[id]?.labels[c.id] && !c.misses.some((m) => m.conv === id));
  const g = missGroups(c.misses);
  return (
    <div className="space-y-6">
      {c.misses.length > 0 && <p className={`text-sm ${muted}`}>{REPORT.labelNote}</p>}
      <Group title={REPORT.missedGroup} items={g.missed} c={c} convs={convs} l={l} focus={focus} />
      <Group title={REPORT.faGroup} items={g.falseAlarms} c={c} convs={convs} l={l} focus={focus} />
      {marked.length > 0 && (
        <div className="space-y-2">
          <p className="font-semibold text-ink dark:text-slate-100">{REPORT.marked(marked.length)}</p>
          <ul className="space-y-3">
            {marked.map((id) => (
              <li key={id} className="space-y-1 text-sm">
                <p><span className="font-mono text-xs">{id}</span>: {REPORT.shouldBe.toLowerCase()} {verdictWord(convs[id].labels[c.id].expected)} — {convs[id].labels[c.id].why}</p>
                <LabelButton conv={id} l={l} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {c.disputed.length > 0 && (
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-ink dark:text-slate-100">{REPORT.disputed(c.disputed.length)}</p>
          <p className={muted}>{REPORT.disputedNote}</p>
          <ul className={`space-y-1 ${muted}`}>
            {c.disputed.map((d) => (
              <li key={d.conv}><span className="font-mono text-xs">{d.conv}</span>: {REPORT.disputedRow(verdictWord(d.generator), verdictWord(d.checker), verdictWord(d.verdict))}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
