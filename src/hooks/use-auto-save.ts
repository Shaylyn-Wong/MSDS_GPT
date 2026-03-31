"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseAutoSaveOptions<T> {
  data: T;
  onSave: (data: T) => Promise<void>;
  interval?: number; // ms, default 30000
  enabled?: boolean;
}

export function useAutoSave<T>({
  data,
  onSave,
  interval = 30_000,
  enabled = true,
}: UseAutoSaveOptions<T>) {
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const lastSavedDataRef = useRef<string>("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(async () => {
    const serialized = JSON.stringify(data);
    if (serialized === lastSavedDataRef.current) return;

    setIsSaving(true);
    try {
      await onSave(data);
      lastSavedDataRef.current = serialized;
      setLastSavedAt(new Date());
    } catch {
      // Silently fail — auto-save is best-effort
    } finally {
      setIsSaving(false);
    }
  }, [data, onSave]);

  useEffect(() => {
    if (!enabled) return;

    timerRef.current = setTimeout(save, interval);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [save, interval, enabled]);

  return { lastSavedAt, isSaving, saveNow: save };
}
