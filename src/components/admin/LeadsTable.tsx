"use client";
import type { LeadModel } from "@/generated/prisma/models/Lead";
import type { MaterialModel } from "@/generated/prisma/models/Material";

type LeadWithMaterial = LeadModel & { material: MaterialModel | null };

interface LeadsTableProps {
  leads: LeadWithMaterial[];
}

export function LeadsTable({ leads }: LeadsTableProps) {
  if (!leads.length) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-12 text-center text-sm text-stone-400">
        No leads yet.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-100 bg-stone-50">
            <th className="text-left px-4 py-3 font-medium text-stone-500">Name</th>
            <th className="text-left px-4 py-3 font-medium text-stone-500">Email</th>
            <th className="text-left px-4 py-3 font-medium text-stone-500">Material</th>
            <th className="text-left px-4 py-3 font-medium text-stone-500">Rendering</th>
            <th className="text-left px-4 py-3 font-medium text-stone-500">Date</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, i) => (
            <tr
              key={lead.id}
              className={[
                "transition-colors hover:bg-stone-50",
                i < leads.length - 1 ? "border-b border-stone-100" : "",
              ].join(" ")}
            >
              <td className="px-4 py-3 font-medium text-stone-800">{lead.name}</td>
              <td className="px-4 py-3 text-stone-600">
                <a href={`mailto:${lead.email}`} className="hover:underline">
                  {lead.email}
                </a>
                {lead.phone && (
                  <span className="block text-xs text-stone-400">{lead.phone}</span>
                )}
              </td>
              <td className="px-4 py-3 text-stone-600">
                {lead.material ? (
                  <span>
                    {lead.material.name}
                    <span className="block text-xs text-stone-400">
                      {lead.material.category.charAt(0) + lead.material.category.slice(1).toLowerCase()}
                    </span>
                  </span>
                ) : (
                  <span className="text-stone-300">—</span>
                )}
              </td>
              <td className="px-4 py-3">
                {lead.renderedImageUrl ? (
                  <a href={lead.renderedImageUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={lead.renderedImageUrl}
                      alt="Rendering"
                      className="h-12 w-20 object-cover rounded-lg border border-stone-200"
                    />
                  </a>
                ) : (
                  <span className="text-stone-300">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-stone-500 whitespace-nowrap">
                {new Date(lead.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
