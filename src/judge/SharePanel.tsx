import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCopy } from "../components/toolPage";
import { Button, ErrorNote, inputCls, primary, secondary } from "../components/ui";
import { HERO, REPORT, SHARE, shareLines } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { type Card, type RunView, type ShareCard, type Shared, judgeApi } from "../lib/judgeApi";
import { Cta, Loading, Notice, Pill, ScoreBar, frame, kicker, useTitle } from "./parts";

const Num = ({ label, r, tone }: { label: string; r: { x: number; n: number }; tone: "brand" | "red" | "amber" }) => (
  <div className="min-w-0 space-y-1">
    <div className="flex items-baseline justify-between gap-2 text-xs"><span className="truncate text-slate-400">{label}</span><span className="font-semibold tabular-nums text-white">{r.n ? `${r.x}/${r.n}` : "–"}</span></div>
    <ScoreBar r={r} tone={tone} className="h-1 bg-white/10" />
  </div>
);

/** The public card: names, status and three counts. Never prompts or conversations. */
export function ShareCards({ cards, model }: { cards: ShareCard[]; model: string }) {
  return (
    <figure className="on-dark relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-xl ring-1 ring-white/10 sm:p-8">
      <div aria-hidden="true" className="absolute -right-24 -top-24 size-64 rounded-full bg-brand/30 blur-3xl" />
      <div className="relative space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-200">{HERO.kicker.split(" · ")[0]}</p>
          <p className="text-xs text-slate-400">{SHARE.publicSub(model)}</p>
        </div>
        <ul className="space-y-5">
          {cards.map((c, i) => (
            <li key={i} className="space-y-3 border-t border-white/10 pt-4 first:border-0 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words text-lg font-semibold">{c.name}</span><Pill status={c.status} /></div>
              <div className="grid gap-3 sm:grid-cols-3 sm:gap-6">
                <Num label={REPORT.catches} r={c.catch} tone="brand" />
                <Num label={REPORT.falseAlarms} r={c.false_alarms} tone={c.false_alarms.x ? "red" : "brand"} />
                <Num label={REPORT.flipsShort} r={c.flips} tone="amber" />
              </div>
              <p className="sr-only">{shareLines(c).join(". ")}</p>
            </li>
          ))}
        </ul>
        <p className="border-t border-white/10 pt-4 text-xs text-slate-400">{SHARE.footer}</p>
      </div>
    </figure>
  );
}

const linkFor = (id: string) => `${window.location.origin}/judge/s/${id}`;

export default function SharePanel({ token, view, cards, onView }: { token: string; view: RunView; cards: Card[]; onView: (v: RunView) => void }) {
  const [names, setNames] = useState<Record<string, string>>(() => view.share?.names ?? Object.fromEntries(cards.map((c) => [c.id, c.name])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const url = view.share ? linkFor(view.share.id) : "";
  const { done, copy } = useCopy(url);

  const act = async (f: () => Promise<void>) => {
    setBusy(true); setErr(null);
    try { await f(); } catch (x) { setErr(x instanceof ApiError ? x.message : "Something went wrong. Please try again."); } finally { setBusy(false); }
  };
  const create = () => act(async () => { const r = await judgeApi.share(token, names); onView({ ...view, share: { id: r.share_id, names } }); });
  const remove = () => act(async () => { await judgeApi.unshare(token); onView({ ...view, share: null }); });

  return (
    <div className="space-y-4">
      <p>{SHARE.note}</p>
      {!view.share && (
        <div className="space-y-2">
          {cards.map((c) => (
            <input key={c.id} aria-label={`Shared name for ${c.name}`} className={inputCls} maxLength={60} value={names[c.id] ?? ""}
              onChange={(e) => setNames({ ...names, [c.id]: e.target.value })} />
          ))}
        </div>
      )}
      <ShareCards model={view.models[0]?.label ?? ""} cards={cards.map((c) => ({ ...c, name: names[c.id] || c.name }))} />
      {err && <ErrorNote>{err}</ErrorNote>}
      {view.share ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1.5 pl-3 dark:border-slate-700 dark:bg-slate-800">
            <code className="min-w-0 flex-1 break-all text-[13px]">{url}</code>
            <button type="button" onClick={() => void copy()} className="min-h-11 shrink-0 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">{done ? SHARE.copied : SHARE.copy}</button>
          </div>
          <Button variant="secondary" onClick={() => void remove()} disabled={busy}>{SHARE.remove}</Button>
        </div>
      ) : <Button onClick={() => void create()} disabled={busy}>{SHARE.create}</Button>}
    </div>
  );
}

/** /judge/s/:id, the public share page. */
export function SharedPage() {
  const { id = "" } = useParams();
  const [s, setS] = useState<Shared | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    judgeApi.shared(id).then(setS, (x: unknown) => setErr(x instanceof ApiError ? x.message : "Couldn't load this page."));
  }, [id]);
  useTitle("Judge check results · Judge the Judge");
  return (
    <div className={`fade-in ${frame} space-y-8 py-12`}>
      <div className="space-y-2">
        <p className={kicker}>{HERO.kicker}</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{SHARE.publicTitle}</h1>
      </div>
      {err && <Notice action={<Link to="/judge" className={primary}>{SHARE.own}</Link>}>{err}</Notice>}
      {!s && !err && <Loading />}
      {s && <ShareCards cards={s.judges} model={s.model} />}
      <div className="flex flex-wrap gap-3">
        <Link to="/judge" className={primary}>{SHARE.own}</Link>
        <Link to="/judge/example/support" className={secondary}>{SHARE.example}</Link>
      </div>
      <Cta />
    </div>
  );
}
