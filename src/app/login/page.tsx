import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { login } from "@/app/actions/auth";
export default function Login() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6">
      <h1 className="font-display text-3xl font-bold">Log in</h1>
      <AuthForm action={login} submit="Log in" fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]} />
      <p className="text-sm text-muted">New here? <Link href="/signup" className="text-accent">Create an account</Link> or <Link href="/signup/recruiter" className="text-accent">join as a recruiter</Link>.</p>
    </main>
  );
}
