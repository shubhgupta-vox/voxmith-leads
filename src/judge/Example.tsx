import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LinkButton } from "../components/ui";
import { EXAMPLE, HERO } from "../data/judgeCopy";
import type { RunView } from "../lib/judgeApi";
import Report from "./Report";
import { ExampleChips } from "./Showcase";
import { Loading, Notice, frame, kicker, linkCls, muted, useTitle } from "./parts";

type Pack = { id: string; title: string; judges: number; model: string };

/** /judge/example/:id: a precomputed run from public/judge/examples, same report, no API calls. */
export default function Example() {
  const { id = "support" } = useParams();
  const [packs, setPacks] = useState<Pack[]>([]);
  const [view, setView] = useState<RunView | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { fetch("/judge/examples/index.json").then((r) => r.json()).then(setPacks, () => {}); }, []);
  useEffect(() => {
    setView(null); setErr(false);
    fetch(`/judge/examples/${encodeURIComponent(id)}.json`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setView, () => setErr(true));
  }, [id]);
  const pack = packs.find((p) => p.id === id);
  useTitle(pack ? `Example: ${pack.title} · Judge the Judge` : "Example report · Judge the Judge");

  return (
    <div className="fade-in pb-24 sm:pb-0">
      <section className="border-b border-slate-200 bg-gradient-to-b from-brand-50 to-white dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
        <div className={`${frame} space-y-6 pb-6 pt-10`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <p className={kicker}>{EXAMPLE.title}</p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{pack?.title ?? EXAMPLE.title}</h1>
              <p className={muted}>{EXAMPLE.note}</p>
            </div>
            <div className="hidden shrink-0 sm:block"><LinkButton to="/judge">{EXAMPLE.own}</LinkButton></div>
          </div>
          <div className="space-y-2">
            <p className={`text-xs font-semibold uppercase tracking-wider ${muted}`}>{EXAMPLE.others}</p>
            <ExampleChips current={id} />
          </div>
        </div>
      </section>
      <div className={`${frame} py-10`}>
        {err && <Notice action={<Link to="/judge/example/support" className={linkCls}>{HERO.example} &rarr;</Link>}>{EXAMPLE.missing}</Notice>}
        {!view && !err && <Loading />}
        {view?.report && <Report key={id} view={view} token={null} onView={setView} />}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 p-3 backdrop-blur sm:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <Link to="/judge" className="flex min-h-11 w-full items-center justify-center rounded-lg bg-brand font-semibold text-white hover:bg-brand-dark">{EXAMPLE.own} &rarr;</Link>
      </div>
    </div>
  );
}
