import { type ReactNode, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button, ErrorNote, secondary } from "../components/ui";
import { CHECK, EXAMPLES, FORM, GET, HERO, MODEL, PAUSED, REPORT, RUN, STEPS } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { type JudgeConfig, type RunView, type Split, judgeApi } from "../lib/judgeApi";
import { needsPoll } from "../lib/judgeLogic";
import Chips, { type Picks, initialPicks } from "../judge/Chips";
import EmailStep from "../judge/EmailStep";
import LiveRun from "../judge/LiveRun";
import ModelPick, { type ModelChoice } from "../judge/ModelPick";
import Paste from "../judge/Paste";
import Report, { DeleteData } from "../judge/Report";
import { ExampleGrid, HeroVisual } from "../judge/Showcase";
import { Loading, Notice, frame, kicker, linkCls, muted, useTitle } from "../judge/parts";

const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

function Hero({ onTest }: { onTest?: () => void }) {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-brand-50 via-white to-white dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[32rem] rounded-full bg-brand/10 blur-3xl dark:bg-brand/15" />
      <div className={`${frame} relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-20`}>
        <div className="space-y-6">
          <p className={kicker}>{HERO.kicker}</p>
          <h1 className="space-y-2 font-bold tracking-tight">
            <span className="block text-2xl leading-tight text-slate-500 sm:text-3xl dark:text-slate-400">{HERO.lead}</span>
            <span className="block text-[40px] leading-[1.05] sm:text-5xl lg:text-[60px]">{HERO.title}</span>
          </h1>
          <p className="max-w-xl text-lg text-slate-600 dark:text-slate-300">{HERO.sub}</p>
          <div className="flex flex-wrap gap-3">
            {onTest && <Button onClick={onTest}>{HERO.cta}</Button>}
            <Link to="/judge/example/support" className={secondary}>{HERO.exampleReal} <span aria-hidden="true" className="ml-1">&rarr;</span></Link>
          </div>
          <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-sm ${muted}`}>
            {HERO.trust.map((t) => <li key={t} className="flex items-center gap-1.5"><span aria-hidden="true" className="text-green-600 dark:text-green-400">✓</span>{t}</li>)}
          </ul>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}

const ICONS = [
  <path key="a" d="M4 6h4v4H4zM10 6h4v4h-4zM16 6h4v4h-4zM4 14h4v4H4zM10 14h4v4h-4zM16 14h4v4h-4z" />,
  <path key="b" d="M5 5h14v10H9l-4 4z" />,
  <path key="c" d="M5 7h9M5 12h14M5 17h7M17 15l2 2 4-4" />,
];
function WhatYouGet() {
  return (
    <section aria-labelledby="get" className={`${frame} py-16`}>
      <h2 id="get" className="text-2xl font-bold tracking-tight sm:text-3xl">{GET.title}</h2>
      <ul className="mt-8 grid gap-6 sm:grid-cols-3">
        {GET.items.map((it, i) => (
          <li key={it.title} className="space-y-3">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-dark dark:bg-brand/15 dark:text-brand-200">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[i]}</svg>
            </span>
            <h3 className="text-lg font-semibold">{it.title}</h3>
            <p className={muted}>{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Examples() {
  return (
    <section aria-labelledby="examples" className="border-y border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
      <div className={frame}>
        <h2 id="examples" className="text-2xl font-bold tracking-tight sm:text-3xl">{EXAMPLES.title}</h2>
        <p className={`mt-2 max-w-2xl ${muted}`}>{EXAMPLES.sub}</p>
        <div className="mt-8"><ExampleGrid /></div>
      </div>
    </section>
  );
}

/** Progress rail above the form: Paste · Check · Model · Confirm email. */
function Rail({ at }: { at: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" aria-label="Progress">
      {STEPS.slice(0, 4).map((s, i) => (
        <li key={s} className="flex items-center gap-2" aria-current={i === at ? "step" : undefined}>
          {i > 0 && <span aria-hidden="true" className="h-px w-4 bg-slate-300 sm:w-8 dark:bg-slate-700" />}
          <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${i < at ? "bg-green-600 text-white" : i === at ? "bg-brand text-white" : "border border-slate-300 text-slate-500 dark:border-slate-600"}`}>{i < at ? "✓" : i + 1}</span>
          <span className={i === at ? "font-semibold" : `${muted} sr-only sm:not-sr-only`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** One step of the form, numbered; each appears below the last. */
function Step({ n, title, id, children }: { n: number; title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="fade-in rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex items-center gap-3">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-dark dark:bg-brand/15 dark:text-brand-200">{n}</span>
        <h3 id={id} className="scroll-mt-6 text-xl font-semibold tracking-tight">{title}</h3>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** /judge: paste -> judges found -> model -> email + code. Each step appears below the last. */
export default function Judge() {
  const [cfg, setCfg] = useState<JudgeConfig | null>(null);
  const [cfgErr, setCfgErr] = useState<string | null>(null);
  const [split, setSplit] = useState<Split | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [choice, setChoice] = useState<ModelChoice>({ model: "", second: "", temperature: 0, asked: "" });
  const [confirm, setConfirm] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useTitle("Judge the Judge · VoxMith");
  useEffect(() => { judgeApi.config().then(setCfg, (x: unknown) => setCfgErr(x instanceof ApiError ? x.message : "Couldn't load. Please refresh.")); }, []);

  const max = cfg?.max_judges ?? 5;
  const supported = split?.judges.filter((j) => !j.unsupported) ?? [];
  const selected = supported.filter((j) => picks[j.id]?.on).map((j) => ({
    id: j.id, name: picks[j.id].name.trim() || j.name,
    ...(j.output_type === "score" && picks[j.id].threshold != null ? { threshold: picks[j.id].threshold! } : {}),
  }));

  const onSplit = (s: Split) => {
    setSplit(s); setPicks(initialPicks(s.judges, cfg?.max_judges ?? 5)); setConfirm(false); setSent(null); setErr(null);
    scrollTo("step-check");
  };
  const start = () => {
    if (!selected.length) { setErr(CHECK.pickSome); return; }
    if (!choice.model) { setErr(MODEL.pick); return; }
    setErr(null); setConfirm(true); scrollTo("step-email");
  };
  const test = () => {
    document.getElementById("step-paste")?.scrollIntoView({ behavior: "smooth" });
    document.getElementById("jp-0")?.focus({ preventScroll: true });
  };

  const at = sent || confirm ? 3 : split?.token && supported.length ? 2 : split ? 1 : 0;
  return (
    <div className="fade-in">
      <Hero onTest={cfg?.enabled ? test : undefined} />
      <WhatYouGet />
      <Examples />
      <section aria-labelledby="form-title" className={`${frame} py-16`}>
        <h2 id="form-title" className="text-2xl font-bold tracking-tight sm:text-3xl">{FORM.title}</h2>
        <p className={`mt-2 ${muted}`}>{FORM.sub}</p>
        <div className="mt-6 space-y-6">
          {!cfg && !cfgErr && <Loading />}
          {/* no API (not deployed yet, or down) reads as "paused": the examples are static and still work */}
          {(cfgErr || (cfg && !cfg.enabled)) && <Notice icon="i" action={<Link to="/judge/example/support" className={linkCls}>{HERO.example} &rarr;</Link>}>{PAUSED}</Notice>}
          {cfg?.enabled && (
            <>
              <Rail at={at} />
              <fieldset disabled={!!sent} className="min-w-0 space-y-6">
                <Step n={1} title={STEPS[0]} id="step-paste"><Paste cfg={cfg} onSplit={onSplit} /></Step>
                {split && (
                  <Step n={2} title={STEPS[1]} id="step-check">
                    <Chips split={split} picks={picks} max={max} onChange={(id, p) => setPicks((x) => ({ ...x, [id]: { ...x[id], ...p } }))} />
                  </Step>
                )}
                {split?.token && supported.length > 0 && (
                  <Step n={3} title={MODEL.title} id="step-model">
                    <ModelPick cfg={cfg} v={choice} onChange={(p) => setChoice((c) => {
                      const n = { ...c, ...p };
                      return n.second === n.model ? { ...n, second: "" } : n;
                    })} />
                    {err && <ErrorNote>{err}</ErrorNote>}
                    {!confirm && <div><Button onClick={start}>{MODEL.start}</Button></div>}
                  </Step>
                )}
              </fieldset>
              {split?.token && confirm && (
                <Step n={4} title={STEPS[3]} id="step-email">
                  <EmailStep token={split.token} sent={sent} onSent={setSent} body={{
                    selected, models: [choice.model, ...(choice.second ? [choice.second] : [])], temperature: choice.temperature,
                    ...(choice.asked.trim() ? { asked_model: choice.asked.trim().slice(0, 60) } : {}),
                  }} />
                </Step>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

/** /judge/r/:token: the private link (email, refresh, other device). Polls while the run is going. */
export function JudgeRun() {
  const { token = "" } = useParams();
  const [q] = useSearchParams();
  const [view, setView] = useState<RunView | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    if (deleted || (view && !needsPoll(view)) || (err && [403, 404, 410].includes(err.status))) return;
    const t = setTimeout(() => judgeApi.run(token).then((v) => { setView(v); setErr(null); }, (x: unknown) => setErr(x instanceof ApiError ? x : new ApiError(0, "Something went wrong."))), view || err ? 2000 : 0);
    return () => clearTimeout(t);
  }, [token, view, err, deleted]);

  const gone = err && [403, 404, 410].includes(err.status);
  useTitle(view?.status === "done" ? "Your judge report · Judge the Judge" : "Your judge test · Judge the Judge");
  const done = view?.status === "done";
  return (
    <div className={`fade-in ${frame} space-y-8 py-10`}>
      <div className="space-y-2">
        <p className={kicker}>{HERO.kicker}</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{done ? REPORT.title : RUN.title}</h1>
      </div>
      {deleted ? <Notice icon="✓">{REPORT.deleted}</Notice> : gone ? (
        <Notice action={<Link to="/judge" className={linkCls}>{HERO.cta} &rarr;</Link>}>{RUN.gone}</Notice>
      ) : (
        <>
          {q.get("delete") === "1" && <DeleteData token={token} open onDeleted={() => setDeleted(true)} />}
          {err && !view && <ErrorNote>{err.message}</ErrorNote>}
          {!view && !err && <Loading />}
          {view && (view.status === "queued" || view.status === "running" || view.status === "waitlisted") && <LiveRun view={view} token={token} onView={setView} />}
          {view?.status === "draft" && <Notice action={<Link to="/judge" className={linkCls}>{HERO.cta} &rarr;</Link>}>{RUN.draft}</Notice>}
          {view?.status === "failed" && <Notice action={<Link to="/judge" className={linkCls}>{RUN.again} &rarr;</Link>}>{RUN.failed}</Notice>}
          {done && view.report && <Report view={view} token={token} onView={setView} onDeleted={() => setDeleted(true)} />}
          {err && view && <p className={`text-sm ${muted}`} role="status">{err.message} Retrying…</p>}
        </>
      )}
    </div>
  );
}
