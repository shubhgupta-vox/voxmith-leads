import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import CodeForm from "../components/CodeForm";
import Turnstile from "../components/Turnstile";
import { Button, ErrorNote, Field, inputCls } from "../components/ui";
import { EMAIL } from "../data/judgeCopy";
import { ApiError } from "../lib/api";
import { TURNSTILE_SITE_KEY } from "../lib/config";
import { judgeApi } from "../lib/judgeApi";
import { muted } from "./parts";

type Body = Omit<Parameters<typeof judgeApi.email>[1], "email" | "turnstile_token">;

/** Last gate: email, then the code. Confirming starts the run and moves to the private link. */
export default function EmailStep({ token, body, sent, onSent }: { token: string; body: Body; sent: string | null; onSent: (masked: string | null) => void }) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr(EMAIL.invalid); return; }
    setBusy(true); setErr(null);
    try {
      const r = await judgeApi.email(token, { ...body, email: email.trim(), turnstile_token: captcha });
      onSent(r.email || email.trim());
    } catch (x) {
      setErr(x instanceof ApiError ? x.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); setCaptcha(""); setResetKey((k) => k + 1); }
  }

  if (sent) return (
    <div className="space-y-4">
      <CodeForm email={sent} note={EMAIL.codeNote} submitLabel={EMAIL.confirm}
        verify={(code) => judgeApi.verify(token, code)} resend={(t) => judgeApi.resend(token, t)}
        onVerified={() => nav(`/judge/r/${encodeURIComponent(token)}`, { replace: true })} />
      <button type="button" onClick={() => onSent(null)} className={`min-h-11 text-sm font-semibold hover:underline ${muted}`}>{EMAIL.change}</button>
    </div>
  );

  return (
    <form onSubmit={send} className="space-y-4" noValidate>
      <Field label={EMAIL.label} hint={EMAIL.note} error={err === EMAIL.invalid ? err : null}>
        {(p) => <input {...p} type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      {err && err !== EMAIL.invalid && <ErrorNote>{err}</ErrorNote>}
      <Turnstile onToken={setCaptcha} resetKey={resetKey} />
      <Button type="submit" disabled={busy || (!!TURNSTILE_SITE_KEY && !captcha)}>{busy ? "Sending..." : EMAIL.send}</Button>
    </form>
  );
}
