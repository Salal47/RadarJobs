import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { signUpUser } from "@/app/actions/auth";
export default function Signup() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="font-display text-3xl font-bold">Create your account</h1>
      <p className="text-muted">Tell us what you look for next. We will match new Lahore jobs to you.</p>
      <AuthForm action={signUpUser} submit="Create account" fields={[
        { name: "displayName", label: "Name", autoComplete: "name" },
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password" }]} />
      <p className="text-sm text-muted">Already have an account? <Link href="/login" className="text-accent">Log in</Link>. Hiring? <Link href="/signup/recruiter" className="text-accent">Recruiter signup</Link>.</p>
    </main>
  );
}
