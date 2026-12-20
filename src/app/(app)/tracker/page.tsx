import { EmptyState } from "@/components/EmptyState";
const cols = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
export default function Tracker() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Tracker</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-5">
        {cols.map((c) => (
          <section key={c}><h2 className="mb-2 text-sm text-muted">{c}</h2><EmptyState title="Nothing here" hint="Save a job to start tracking." /></section>
        ))}
      </div>
    </>
  );
}
