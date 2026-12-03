"use client";

import { useState } from "react";

export function OrganisationForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    const res = await fetch("/api/organisations/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(f),
    }).catch(() => null);
    if (res?.ok) setState("done");
    else {
      setState("error");
      setMsg((await res?.json().catch(() => null))?.error ?? "Something went wrong. Please try again.");
    }
  }

  if (state === "done")
    return <p role="status" className="rounded-2xl bg-teal/10 p-6 text-teal-dark">Thank you — we have received your submission and will be in touch.</p>;

  const field = "mt-1 block w-full rounded-lg border border-navy/20 bg-white p-3";
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm font-medium">Organisation name *
        <input name="name" required maxLength={200} className={field} />
      </label>
      <label className="block text-sm font-medium">Contact email *
        <input name="email" type="email" required maxLength={200} className={field} />
      </label>
      <label className="block text-sm font-medium">Organisation type *
        <select name="type" required className={field} defaultValue="">
          <option value="" disabled>Select…</option>
          <option value="university">University</option>
          <option value="employer">Employer</option>
          <option value="ngo">NGO</option>
          <option value="international_organisation">International organisation</option>
          <option value="government">Government institution</option>
          <option value="programme_provider">Programme provider</option>
        </select>
      </label>
      <label className="block text-sm font-medium">I want to *
        <select name="kind" required className={field} defaultValue="submit_opportunity">
          <option value="submit_opportunity">Submit an opportunity</option>
          <option value="partnership">Request a partnership</option>
        </select>
      </label>
      <label className="block text-sm font-medium">Link to the opportunity or programme (optional)
        <input name="opportunityUrl" type="url" placeholder="https://" maxLength={500} className={field} />
      </label>
      <label className="block text-sm font-medium">Message *
        <textarea name="message" required minLength={10} maxLength={4000} rows={5} className={field} />
      </label>
      {/* Honeypot: hidden from people, filled by bots */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <button disabled={state === "sending"} className="rounded-full bg-navy px-8 py-3 font-semibold text-warm disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send"}
      </button>
      {state === "error" && <p role="alert" className="text-sm text-red-700">{msg}</p>}
      <p className="text-xs text-navy/60">Submissions are reviewed by our team. Submitting does not guarantee publication or imply verification.</p>
    </form>
  );
}
