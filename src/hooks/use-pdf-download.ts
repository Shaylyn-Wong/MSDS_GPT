"use client";

import { useState } from "react";
import { toast } from "sonner";

export function usePdfDownload() {
  const [isDownloading, setIsDownloading] = useState(false);

  async function downloadPdf(sdsId: string, filename?: string) {
    setIsDownloading(true);
    try {
      const res = await fetch(`/api/sds/${sdsId}/pdf`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "Failed to generate PDF");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename ?? "sds.pdf";
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      a.remove();

      toast.success("PDF downloaded");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to download PDF",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return { isDownloading, downloadPdf };
}
