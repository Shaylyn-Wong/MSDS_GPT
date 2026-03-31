"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { generateFromComposition } from "@/lib/actions/extraction";
import type {
  ExtractionResult,
  ExtractionJobResponse,
} from "@/lib/extraction/types";

type ExtractionStatus =
  | "idle"
  | "uploading"
  | "processing"
  | "generating"
  | "completed"
  | "error";

export function useExtraction(productId: string) {
  const [status, setStatus] = useState<ExtractionStatus>("idle");
  const [jobId, setJobId] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractionResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string>("extraction");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Poll job status
  useEffect(() => {
    if (status !== "processing" || !jobId) return;

    async function poll() {
      try {
        const res = await fetch(`/api/extraction/${jobId}`);
        if (!res.ok) return;

        const data: ExtractionJobResponse = await res.json();
        setProgress(data.progress ?? 0);

        if (data.status === "completed" && data.result) {
          setResult(data.result);
          setStatus("completed");
          toast.success("Document extraction completed");
        } else if (data.status === "failed") {
          setError(data.error ?? "Extraction failed");
          setStatus("error");
          toast.error(data.error ?? "Extraction failed");
        }
      } catch {
        // Silently retry on network errors
      }
    }

    intervalRef.current = setInterval(poll, 2000);
    poll(); // immediate first check

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [status, jobId]);

  const upload = useCallback(
    async (file: File) => {
      setStatus("uploading");
      setError(null);
      setProgress(0);
      setSource("extraction");

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("productId", productId);

        const res = await fetch("/api/extraction/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? "Upload failed");
        }

        const { jobId: newJobId } = await res.json();
        setJobId(newJobId);
        setStatus("processing");
        toast.success("Document uploaded — extraction started");
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Upload failed";
        setError(message);
        setStatus("error");
        toast.error(message);
      }
    },
    [productId],
  );

  const generate = useCallback(async () => {
    setStatus("generating");
    setError(null);
    setSource("ai-generated");

    try {
      const res = await generateFromComposition(productId);
      if (res.success && res.result) {
        setResult(res.result);
        setStatus("completed");
        toast.success("SDS sections generated from composition");
      } else {
        setError(res.error ?? "Generation failed");
        setStatus("error");
        toast.error(res.error ?? "Generation failed");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Generation failed";
      setError(message);
      setStatus("error");
      toast.error(message);
    }
  }, [productId]);

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setStatus("idle");
    setJobId(null);
    setResult(null);
    setProgress(0);
    setError(null);
    setSource("extraction");
  }, []);

  return { status, result, progress, error, source, upload, generate, reset };
}
