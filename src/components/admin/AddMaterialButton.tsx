"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MaterialCategory } from "@/generated/prisma/enums";

const CATEGORIES = Object.values(MaterialCategory);

export function AddMaterialButton() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(MaterialCategory.GRANITE);
  const [textureUrl, setTextureUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = await fetch("/api/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category, textureUrl }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to add material");
      return;
    }

    setOpen(false);
    setName("");
    setTextureUrl("");
    startTransition(() => router.refresh());
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 transition-colors"
      >
        <span className="text-lg leading-none">+</span>
        Add material
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-stone-800">Add material</h3>
              <button
                onClick={() => setOpen(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-stone-500">Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Calacatta Gold"
                  className="rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-stone-500">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-400"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.charAt(0) + c.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-stone-500">Texture URL</label>
                <input
                  required
                  type="url"
                  value={textureUrl}
                  onChange={(e) => setTextureUrl(e.target.value)}
                  placeholder="https://…"
                  className="rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              {textureUrl && (
                <img
                  src={textureUrl}
                  alt="Preview"
                  className="h-24 w-full object-cover rounded-lg border border-stone-100"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
              )}

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 py-2 rounded-lg border border-stone-200 text-sm text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-700 disabled:opacity-60"
                >
                  {isPending ? "Adding…" : "Add material"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
