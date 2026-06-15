"use client";
import { useState, useTransition } from "react";
import type { MaterialModel } from "@/generated/prisma/models/Material";
import { useRouter } from "next/navigation";

interface MaterialsGridProps {
  materials: MaterialModel[];
}

export function MaterialsGrid({ materials }: MaterialsGridProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const toggle = async (id: string, current: string) => {
    const next = current === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await fetch(`/api/materials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    startTransition(() => router.refresh());
  };

  if (!materials.length) {
    return (
      <div className="rounded-xl border border-dashed border-stone-200 p-12 text-center text-sm text-stone-400">
        No materials yet. Add one to get started.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {materials.map((m) => (
        <MaterialCard
          key={m.id}
          material={m}
          onToggle={() => toggle(m.id, m.status)}
          disabled={pending}
        />
      ))}
    </div>
  );
}

function MaterialCard({
  material,
  onToggle,
  disabled,
}: {
  material: MaterialModel;
  onToggle: () => void;
  disabled: boolean;
}) {
  const active = material.status === "ACTIVE";

  return (
    <div
      className={[
        "rounded-xl border bg-white overflow-hidden flex flex-col transition-opacity",
        !active ? "opacity-50" : "",
      ].join(" ")}
    >
      <div className="aspect-square bg-stone-100">
        <img
          src={material.textureUrl}
          alt={material.name}
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-3 flex flex-col gap-2">
        <div>
          <p className="text-sm font-medium text-stone-800 truncate">{material.name}</p>
          <p className="text-xs text-stone-400">
            {material.category.charAt(0) + material.category.slice(1).toLowerCase()}
          </p>
        </div>
        <button
          onClick={onToggle}
          disabled={disabled}
          className={[
            "w-full py-1.5 rounded-lg text-xs font-medium transition-colors",
            active
              ? "bg-stone-100 text-stone-600 hover:bg-stone-200"
              : "bg-green-50 text-green-700 hover:bg-green-100",
          ].join(" ")}
        >
          {active ? "Deactivate" : "Activate"}
        </button>
      </div>
    </div>
  );
}
