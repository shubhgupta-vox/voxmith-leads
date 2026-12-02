import { useState } from "react";
import { Fold } from "../components/toolPage";
import { inputCls } from "../components/ui";
import { MODEL } from "../data/judgeCopy";
import type { JudgeConfig, Model } from "../lib/judgeApi";
import { closestModel, modelGroup } from "../lib/judgeLogic";
import { muted } from "./parts";

export type ModelChoice = { model: string; second: string; temperature: number; asked: string };

function Cards({ models, value, onPick }: { models: Model[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="space-y-4">
      {[...new Set(models.map(modelGroup))].map((g) => {
        const ms = models.filter((m) => modelGroup(m) === g);
        return (
          <fieldset key={g}>
            <legend className={`text-xs font-semibold uppercase tracking-wide ${muted}`}>{g}</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ms.map((m) => (
                <label key={m.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${value === m.id ? "border-brand bg-brand-50 ring-1 ring-brand dark:bg-brand/15" : "border-slate-300 hover:border-slate-400 dark:border-slate-600 dark:hover:border-slate-500"}`}>
                  <input type="radio" name="jm-model" value={m.id} checked={value === m.id} onChange={() => onPick(m.id)} className="size-4 accent-brand" />
                  <span>{m.label}{m.slow && <span className={`block text-xs font-normal ${muted}`}>{MODEL.slow}</span>}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

export default function ModelPick({ cfg, v, onChange }: { cfg: JudgeConfig; v: ModelChoice; onChange: (p: Partial<ModelChoice>) => void }) {
  const [notHere, setNotHere] = useState(!!v.asked);
  const near = closestModel(v.asked, cfg.models, cfg.not_yet);
  const label = (id: string) => cfg.models.find((m) => m.id === id)?.label ?? id;
  const others = cfg.models.filter((m) => !m.popular);
  return (
    <div className="space-y-4">
      <Cards models={cfg.models.filter((m) => m.popular)} value={v.model} onPick={(model) => onChange({ model })} />
      {!!cfg.not_yet?.length && (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Not available yet">
          {cfg.not_yet.map((n) => (
            <li key={n.id} className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span className="font-semibold">{n.label}</span>
              <span className="block text-sm">{MODEL.notYet(label(n.closest))}</span>
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <div className="border-t border-slate-200 dark:border-slate-700">
          <Fold title={MODEL.other}><Cards models={others} value={v.model} onPick={(model) => onChange({ model })} /></Fold>
        </div>
      )}
      {!notHere ? (
        <button type="button" onClick={() => setNotHere(true)} className={`min-h-11 text-sm font-semibold text-brand-dark hover:underline dark:text-brand-200`}>{MODEL.notHere}</button>
      ) : (
        <div className="space-y-2">
          <label htmlFor="jm-asked" className="block text-sm font-medium">{MODEL.askedLabel}</label>
          <input id="jm-asked" className={inputCls} maxLength={60} value={v.asked} autoFocus aria-describedby="jm-near"
            onChange={(e) => onChange({ asked: e.target.value })} placeholder="e.g. Gemini 2.5 Pro" />
          <p id="jm-near" aria-live="polite" className={`text-sm ${muted}`}>
            {v.asked.trim() && (near && near.id !== v.model
              ? <>{MODEL.closest(near.label)} <button type="button" className="min-h-11 font-semibold text-brand-dark hover:underline dark:text-brand-200" onClick={() => onChange({ model: near.id })}>Use {near.label}</button></>
              : near ? MODEL.closest(near.label) : MODEL.noClosest)}
          </p>
        </div>
      )}
      <div className="border-t border-slate-200 dark:border-slate-700">
        <Fold title={MODEL.more}>
          <div>
            <label htmlFor="jm-second" className="block text-sm font-medium text-ink dark:text-slate-100">{MODEL.second}</label>
            <select id="jm-second" className={inputCls} value={v.second} onChange={(e) => onChange({ second: e.target.value })}>
              <option value="">{MODEL.none}</option>
              {cfg.models.filter((m) => m.id !== v.model).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="text-sm font-medium text-ink dark:text-slate-100">{MODEL.temp}</legend>
            <div className="mt-1 flex gap-4">
              {cfg.temperatures.map((t) => (
                <label key={t} className="flex min-h-11 items-center gap-2">
                  <input type="radio" name="jm-temp" checked={v.temperature === t} onChange={() => onChange({ temperature: t })} className="size-4 accent-brand" />{t}
                </label>
              ))}
            </div>
            <p className="mt-1">{MODEL.tempHint}</p>
          </fieldset>
        </Fold>
      </div>
    </div>
  );
}
