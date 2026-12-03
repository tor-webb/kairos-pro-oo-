"use client";

import { useState } from "react";

export function ReportForm({ opportunityId }: { opportunityId: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ opportunityId, reason: f.get("reason"), details: f.get("details") }),
    }).catch(() => null);
    if (res?.ok) setState("done");
    else {
      setState("error");
      setMsg((await res?.json().catch(() => null))?.error ?? "Something went wrong. Please try again.");
    }
  }

  if (state === "done") return <p role="status" className="text-sm text-teal-dark">Thank you. Our team will review this listing.</p>;
  return (
    <details className="rounded-2xl border border-navy/10 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold">Report a suspicious or incorrect listing</summary>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <label className="block text-sm">
          Reason
          <select name="reason" required className="mt-1 block w-full rounded-lg border border-navy/20 bg-white p-2">
            <option value="scam">Looks like a scam</option>
            <option value="expired">Already closed / expired</option>
            <option value="incorrect">Incorrect information</option>
            <option value="duplicate">Duplicate</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm">
          Details (optional)
          <textarea name="details" maxLength={2000} rows={3} className="mt-1 block w-full rounded-lg border border-navy/20 p-2" />
        </label>
        <button disabled={state === "sending"} className="rounded-full bg-navy px-5 py-2 text-sm font-semibold text-warm disabled:opacity-60">
          {state === "sending" ? "Sending…" : "Submit report"}
        </button>
        {state === "error" && <p role="alert" className="text-sm text-red-700">{msg}</p>}
      </form>
    </details>
  );
}
