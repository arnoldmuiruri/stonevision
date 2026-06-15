import { db } from "@/lib/db/client";
import { LeadsTable } from "@/components/admin/LeadsTable";
import { LeadsExport } from "@/components/admin/LeadsExport";

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>;
}

export default async function LeadsPage({ searchParams }: Props) {
  const { from, to } = await searchParams;

  const leads = await db.lead.findMany({
    where: {
      tenantId: process.env.DEFAULT_TENANT_ID!,
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    },
    include: { material: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-800">Leads</h2>
          <p className="text-sm text-stone-500 mt-0.5">{leads.length} total</p>
        </div>
        <LeadsExport leads={leads} />
      </div>

      <LeadsFilter from={from} to={to} />
      <LeadsTable leads={leads} />
    </div>
  );
}

function LeadsFilter({ from, to }: { from?: string; to?: string }) {
  return (
    <form className="flex items-center gap-3 flex-wrap">
      <label className="flex items-center gap-2 text-sm text-stone-600">
        From
        <input
          type="date"
          name="from"
          defaultValue={from}
          className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-stone-600">
        To
        <input
          type="date"
          name="to"
          defaultValue={to}
          className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
        />
      </label>
      <button
        type="submit"
        className="px-4 py-1.5 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 transition-colors"
      >
        Filter
      </button>
      {(from || to) && (
        <a href="/admin/leads" className="text-sm text-stone-400 hover:text-stone-600">
          Clear
        </a>
      )}
    </form>
  );
}
