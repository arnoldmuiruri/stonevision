"use client";
import type { Material } from "@/types";

interface SwatchCardProps {
  material: Material;
  selected: boolean;
  onSelect: (material: Material) => void;
}

export function SwatchCard({ material, selected, onSelect }: SwatchCardProps) {
  return (
    <button
      onClick={() => onSelect(material)}
      className={[
        "group relative flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-left transition-all",
        selected
          ? "ring-2 ring-stone-800 bg-stone-50"
          : "hover:bg-stone-50 ring-1 ring-transparent hover:ring-stone-200",
      ].join(" ")}
    >
      <div className="w-full aspect-square rounded-lg overflow-hidden bg-stone-100">
        <img
          src={material.textureUrl}
          alt={material.name}
          className="w-full h-full object-cover transition-transform group-hover:scale-105"
        />
      </div>
      <span className="text-xs text-stone-600 font-medium text-center leading-tight px-0.5 truncate w-full">
        {material.name}
      </span>
      {selected && (
        <span className="absolute top-1 right-1 w-4 h-4 bg-stone-800 rounded-full flex items-center justify-center">
          <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 10 10" fill="currentColor">
            <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </button>
  );
}
