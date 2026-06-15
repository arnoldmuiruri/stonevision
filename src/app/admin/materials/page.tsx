import { db } from "@/lib/db/client";
import { MaterialsGrid } from "@/components/admin/MaterialsGrid";
import { AddMaterialButton } from "@/components/admin/AddMaterialButton";

export default async function MaterialsPage() {
  const materials = await db.material.findMany({
    where: { tenantId: process.env.DEFAULT_TENANT_ID! },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-800">Materials</h2>
          <p className="text-sm text-stone-500 mt-0.5">{materials.length} total</p>
        </div>
        <AddMaterialButton />
      </div>
      <MaterialsGrid materials={materials} />
    </div>
  );
}
