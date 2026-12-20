"use client";
import { useActionState } from "react";
import type { AuthState } from "@/app/actions/auth";
type Field = { name: string; label: string; type?: string; autoComplete?: string; placeholder?: string };
export function AuthForm({ action, fields, submit }: { action: (s: AuthState, fd: FormData) => Promise<AuthState>; fields: Field[]; submit: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      {fields.map((f) => (
        <label key={f.name} className="flex flex-col gap-1.5 text-sm text-muted">
          {f.label}
          <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} placeholder={f.placeholder} required
            className="h-12 rounded-input border border-line bg-surface px-4 text-base text-fg placeholder:text-muted/60" />
        </label>
      ))}
      {state?.error && <p role="alert" className="rounded-input bg-[#3A1E22] px-4 py-3 text-sm text-[#FF9A9A]">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-input bg-ok-bg px-4 py-3 text-sm text-ok">{state.ok}</p>}
      <button disabled={pending} className="h-12 rounded-full bg-accent font-semibold text-bg disabled:opacity-60">{pending ? "Please wait" : submit}</button>
    </form>
  );
}
