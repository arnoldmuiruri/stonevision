"use client";
import type { Material } from "@/types";
import { SwatchCard } from "./SwatchCard";

interface SwatchGridProps {
  materials: Material[];
  selected: Material | null;
  onSelect: (material: Material) => void;
}

const CATEGORIES = ["GRANITE", "QUARTZ", "QUARTZITE", "MARBLE", "SOAPSTONE", "OTHER"] as const;

export function SwatchGrid({ materials, selected, onSelect }: SwatchGridProps) {
  const byCategory = CATEGORIES.map((cat) => ({
    label: cat.charAt(0) + cat.slice(1).toLowerCase(),
    items: materials.filter((m) => m.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-6">
      {byCategory.map(({ label, items }) => (
        <div key={label}>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-stone-400 mb-2">
            {label}
          </h4>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((m) => (
              <SwatchCard
                key={m.id}
                material={m}
                selected={selected?.id === m.id}
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
