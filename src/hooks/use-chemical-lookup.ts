"use client";

import { useState, useCallback } from "react";
import type { NormalizedChemical } from "@/types/pubchem";

/**
 * Hook for looking up full chemical data by CAS number.
 * Calls /api/chemicals/[cas] and returns normalized chemical data.
 */
export function useChemicalLookup() {
  const [isLoading, setIsLoading] = useState(false);
  const [chemical, setChemical] = useState<NormalizedChemical | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lookupByCas = useCallback(async (cas: string) => {
    setIsLoading(true);
    setError(null);
    setChemical(null);

    try {
      const res = await fetch(`/api/chemicals/${encodeURIComponent(cas)}`);
      const data = await res.json();

      if (data.found && data.chemical) {
        setChemical(data.chemical);
        return data.chemical as NormalizedChemical;
      } else {
        setError(data.error ?? "Chemical not found in PubChem");
        return null;
      }
    } catch {
      setError("Failed to connect to chemical database");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const lookupByName = useCallback(async (name: string) => {
    setIsLoading(true);
    setError(null);
    setChemical(null);

    try {
      const res = await fetch(
        `/api/chemicals/lookup-by-name?name=${encodeURIComponent(name)}`,
      );
      const data = await res.json();

      if (data.found && data.chemical) {
        setChemical(data.chemical);
        return data.chemical as NormalizedChemical;
      } else {
        setError(data.error ?? "Chemical not found in PubChem");
        return null;
      }
    } catch {
      setError("Failed to connect to chemical database");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setChemical(null);
    setError(null);
  }, []);

  return { lookupByCas, lookupByName, isLoading, chemical, error, reset };
}
