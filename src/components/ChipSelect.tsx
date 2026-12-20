"use client";
import { useState } from "react";
export function ChipSelect({ options, name, multi = false, defaultValue = [] }: { options: string[]; name?: string; multi?: boolean; defaultValue?: string[] }) {
  const [sel, setSel] = useState<string[]>(defaultValue);
  const toggle = (o: string) => setSel((s) => multi ? (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]) : [o]);
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {name && sel.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={sel.includes(o)} onClick={() => toggle(o)}
          className={`min-h-11 rounded-full border px-4 text-sm capitalize ${sel.includes(o) ? "border-accent bg-accent text-bg" : "border-line text-fg"}`}>{o}</button>
      ))}
    </div>
  );
}
