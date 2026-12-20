"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, signupSchema, recruiterSchema } from "@/lib/validators/auth";

export type AuthState = { error?: string; ok?: string } | undefined;
const origin = async () => (await headers()).get("origin") ?? process.env.APP_URL ?? "http://localhost:3000";
const first = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Check the form and try again.";

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  const p = loginSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: first(p.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(p.data);
  if (error) return { error: "Email or password is incorrect." };
  redirect("/jobs");
}

async function register(email: string, password: string, data: Record<string, string>, next: string): Promise<AuthState> {
  const supabase = await createClient();
  const { data: res, error } = await supabase.auth.signUp({
    email, password, options: { data, emailRedirectTo: `${await origin()}/auth/callback` },
  });
  if (error) return { error: error.message };
  if (res.session) redirect(next);
  return { ok: "Account created. Check your email and tap the confirmation link to continue." };
}

export async function signUpUser(_: AuthState, fd: FormData): Promise<AuthState> {
  const p = signupSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: first(p.error) };
  return register(p.data.email, p.data.password, { display_name: p.data.displayName, role: "user" }, "/me");
}

export async function signUpRecruiter(_: AuthState, fd: FormData): Promise<AuthState> {
  const p = recruiterSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: first(p.error) };
  return register(p.data.email, p.data.password,
    { display_name: p.data.displayName, role: "recruiter", linkedin_url: p.data.linkedinUrl, company_name: p.data.companyName }, "/recruiter/join");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
