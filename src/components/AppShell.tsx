"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Building2, UsersRound, ClipboardList, Inbox, LayoutGrid, ShieldCheck, Crown, User, UserCheck, Users } from "lucide-react";
const base = [
  { href: "/jobs", label: "Jobs", Icon: Briefcase },
  { href: "/companies", label: "Companies", Icon: Building2 },
  { href: "/communities", label: "Communities", Icon: UsersRound },
  { href: "/tracker", label: "Tracker", Icon: ClipboardList },
  { href: "/me", label: "Me", Icon: User },
];
const adminLinks = [
  { href: "/admin", label: "Overview", Icon: LayoutGrid },
  { href: "/admin/queue", label: "Review queue", Icon: Inbox },
  { href: "/admin/companies", label: "Companies", Icon: Building2 },
  { href: "/admin/recruiters", label: "Recruiters", Icon: UserCheck },
  { href: "/admin/jobs", label: "Jobs", Icon: Briefcase },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/communities", label: "Communities", Icon: UsersRound },
  { href: "/admin/plans", label: "Plans", Icon: Crown },
];
export function AppShell({ children, role = "user" }: { children: React.ReactNode; role?: string }) {
  const path = usePathname();
  const isAdmin = role === "admin", isStaff = isAdmin || role === "moderator";
  const side = isAdmin ? adminLinks : role === "moderator" ? [adminLinks[1]] : [];
  const bottom = isStaff ? [...base, { href: "/admin", label: "Admin", Icon: ShieldCheck }] : base;
  const link = (n: { href: string; label: string; Icon: typeof User }, cls: string, on: boolean) => (
    <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${cls} ${on ? "text-accent" : "text-muted"}`}>
      <n.Icon size={22} /><span className="text-xs md:text-sm">{n.label}</span>
    </Link>
  );
  const row = "flex min-h-11 items-center gap-3 rounded-input px-3 hover:bg-surface";
  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-1 overflow-y-auto border-r border-line bg-nav p-4 md:flex">
        <div className="mb-6 px-3 font-display text-xl font-bold text-accent">JobRadar</div>
        {base.map((n) => link(n, row, path.startsWith(n.href)))}
        {side.length > 0 && <>
          <div className="mb-1 mt-6 px-3 text-xs text-muted">Admin</div>
          {side.map((n) => link(n, row, n.href === "/admin" ? path === n.href : path.startsWith(n.href)))}
        </>}
      </aside>
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pl-64 md:pr-6">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 grid border-t border-line bg-nav pb-[env(safe-area-inset-bottom)] md:hidden" style={{ gridTemplateColumns: `repeat(${bottom.length}, 1fr)` }}>
        {bottom.map((n) => link(n, "flex min-h-14 flex-col items-center justify-center gap-0.5", n.href === "/admin" ? path.startsWith("/admin") : path.startsWith(n.href)))}
      </nav>
    </div>
  );
}
