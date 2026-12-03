import { OrganisationForm } from "@/components/OrganisationForm";

export const metadata = { title: "For Organisations — KAIROS" };

const WHO = ["Universities", "Employers", "NGOs", "International organisations", "Government institutions", "Programme providers"];

export default function OrganisationsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 lg:grid-cols-2">
      <div>
        <p className="text-xs font-semibold tracking-[0.3em] text-gold">FOR ORGANISATIONS</p>
        <h1 className="font-display mt-3 text-4xl leading-tight">Reach people everywhere who are looking for what you offer.</h1>
        <p className="mt-4 text-navy/80">
          Submit opportunities for review or ask about partnerships. Every listing shows its original source, and paid promotion is always clearly
          labelled — payment never means an opportunity is verified or endorsed.
        </p>
        <ul className="mt-6 grid grid-cols-2 gap-2 text-sm">
          {WHO.map((w) => <li key={w} className="rounded-lg bg-white px-3 py-2">{w}</li>)}
        </ul>
      </div>
      <div className="relative rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="font-display mb-4 text-2xl">Get in touch</h2>
        <OrganisationForm />
      </div>
    </div>
  );
}
