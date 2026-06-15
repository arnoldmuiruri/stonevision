"use client";
import type { LeadModel } from "@/generated/prisma/models/Lead";
import type { MaterialModel } from "@/generated/prisma/models/Material";

type LeadWithMaterial = LeadModel & { material: MaterialModel | null };

export function LeadsExport({ leads }: { leads: LeadWithMaterial[] }) {
  const handleExport = () => {
    const headers = ["Name", "Email", "Phone", "Material", "Date"];
    const rows = leads.map((l) => [
      l.name,
      l.email,
      l.phone ?? "",
      l.material?.name ?? "",
      new Date(l.createdAt).toISOString().split("T")[0],
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stonevision-leads-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleExport}
      disabled={!leads.length}
      className="flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 bg-white text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors disabled:opacity-40"
    >
      <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M8 1v9M4 7l4 4 4-4M2 12v1a2 2 0 002 2h8a2 2 0 002-2v-1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Export CSV
    </button>
  );
}
