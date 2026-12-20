"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function AdminTabs({ role }: { role: string }) {
  const path = usePathname();
  const all = [["Overview", "/admin"], ["Review queue", "/admin/queue"], ["Companies", "/admin/companies"], ["Recruiters", "/admin/recruiters"], ["Jobs", "/admin/jobs"], ["Users", "/admin/users"], ["Communities", "/admin/communities"], ["Plans", "/admin/plans"]];
  const tabs = role === "admin" ? all : all.filter(([, h]) => h === "/admin/queue");
  return (
    <nav className="mb-5 flex gap-2 overflow-x-auto border-b border-line pb-3">
      {tabs.map(([l, h]) => {
        const on = h === "/admin" ? path === h : path.startsWith(h);
        return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`grid min-h-11 place-items-center whitespace-nowrap rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-bg" : "border-line"}`}>{l}</Link>;
      })}
    </nav>
  );
}
