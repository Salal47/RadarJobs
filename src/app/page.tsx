import Link from "next/link";
export default function Landing() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <h1 className="font-display text-4xl font-bold leading-tight">Every new job in Lahore, before anyone else sees it.</h1>
      <p className="text-muted">JobRadar watches company careers pages every two hours and shows you only the openings that fit your skills and level.</p>
      <div className="flex flex-col gap-3">
        <Link href="/signup" className="grid h-12 place-items-center rounded-full bg-accent font-semibold text-bg">Create account</Link>
        <Link href="/login" className="grid h-12 place-items-center rounded-full border border-line">Log in</Link>
      </div>
    </main>
  );
}
