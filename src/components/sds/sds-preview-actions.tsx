"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateSdsStatus } from "@/lib/actions/sds";
import { usePdfDownload } from "@/hooks/use-pdf-download";

interface SdsPreviewActionsProps {
  sdsId: string;
  status: string;
}

export function SdsPreviewActions({ sdsId, status }: SdsPreviewActionsProps) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);
  const { isDownloading, downloadPdf } = usePdfDownload();

  async function handleStatusToggle() {
    setIsUpdating(true);
    const newStatus = status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      const result = await updateSdsStatus(sdsId, newStatus);
      if (result.success) {
        toast.success(
          `Document ${newStatus === "PUBLISHED" ? "published" : "unpublished"}`,
        );
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to update status");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={status === "PUBLISHED" ? "outline" : "default"}
        onClick={handleStatusToggle}
        disabled={isUpdating}
      >
        {isUpdating
          ? "Updating..."
          : status === "PUBLISHED"
            ? "Unpublish"
            : "Publish"}
      </Button>
      <Button
        variant="outline"
        onClick={() => downloadPdf(sdsId)}
        disabled={isDownloading}
      >
        <Download className="mr-2 h-4 w-4" />
        {isDownloading ? "Generating..." : "Download PDF"}
      </Button>
      <Button variant="outline" asChild>
        <Link href={`/sds/${sdsId}/history`}>
          <History className="mr-2 h-4 w-4" />
          History
        </Link>
      </Button>
    </div>
  );
}
