"use client";
import { useState } from "react";
import type { Material } from "@/types";

interface LeadFormProps {
  uploadedImageUrl: string;
  renderedCanvas: HTMLCanvasElement | null;
  selectedMaterial: Material | null;
  onSuccess: () => void;
}

export function LeadForm({
  uploadedImageUrl,
  renderedCanvas,
  selectedMaterial,
  onSuccess,
}: LeadFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setError(null);

    const renderedImageUrl = renderedCanvas
      ? renderedCanvas.toDataURL("image/jpeg", 0.9)
      : undefined;

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          materialId: selectedMaterial?.id,
          uploadedImageUrl,
          renderedImageUrl,
        }),
      });

      if (!res.ok) throw new Error("Submission failed");
      setStatus("done");
      onSuccess();
    } catch {
      setError("Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  if (status === "done") {
    return (
      <div className="text-center py-8">
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-stone-800">You're all set!</h3>
        <p className="text-stone-500 mt-1 text-sm">We'll be in touch with pricing and availability.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-semibold text-stone-800">Save your rendering</h3>
        <p className="text-sm text-stone-500 mt-0.5">
          {selectedMaterial ? `Selected: ${selectedMaterial.name}` : "Enter your info to get a free quote."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          required
          type="text"
          placeholder="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-stone-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-stone-400"
        />
        <input
          required
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-stone-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-stone-400"
        />
        <input
          type="tel"
          placeholder="Phone (optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-stone-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-stone-400"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-lg bg-stone-800 py-3 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:opacity-60"
      >
        {status === "submitting" ? "Saving…" : "Get free quote"}
      </button>

      <p className="text-xs text-stone-400 text-center">
        No spam. Your rendering is saved automatically.
      </p>
    </form>
  );
}
