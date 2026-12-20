import { logout } from "@/app/actions/auth";
export const LogoutButton = () => <form action={logout}><button className="mt-3 h-12 w-full rounded-full border border-line text-muted">Log out</button></form>;
