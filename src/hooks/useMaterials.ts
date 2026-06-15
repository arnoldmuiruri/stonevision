"use client";
import { useState, useEffect } from "react";
import type { Material } from "@/types";

export function useMaterials() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/materials")
      .then((r) => r.json())
      .then((data) => {
        setMaterials(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load materials");
        setLoading(false);
      });
  }, []);

  return { materials, loading, error };
}
