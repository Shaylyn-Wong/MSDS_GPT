"use client";

import { useState, useRef, useEffect } from "react";

/**
 * Debounced search-as-you-type hook for PubChem chemical name autocomplete.
 * Aborts in-flight requests when new input arrives.
 */
export function useChemicalSearch(debounceMs = 300) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();
      setIsSearching(true);

      try {
        const res = await fetch(
          `/api/chemicals/search?q=${encodeURIComponent(query)}&limit=10`,
          { signal: abortRef.current.signal },
        );
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        // Aborted or network error — ignore
      } finally {
        setIsSearching(false);
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, debounceMs]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const clearResults = () => setResults([]);

  return { query, setQuery, results, isSearching, clearResults };
}
