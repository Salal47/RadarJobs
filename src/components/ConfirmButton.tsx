"use client";
import { useState } from "react";
// Two-step button for destructive actions (browser confirm() dialogs are unreliable on mobile).
export function ConfirmButton({ action, label, confirmLabel = "Yes, do it" }: { action: () => Promise<void>; label: string; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <button type="button" onClick={() => setArmed(true)} className="h-11 rounded-full border border-[#FF9A9A]/50 px-5 text-sm text-[#FF9A9A]">{label}</button>;
  return (
    <form action={action} className="flex gap-2">
      <button className="h-11 rounded-full bg-[#FF9A9A] px-5 text-sm font-semibold text-bg">{confirmLabel}</button>
      <button type="button" onClick={() => setArmed(false)} className="h-11 rounded-full border border-line px-5 text-sm">Cancel</button>
    </form>
  );
}
