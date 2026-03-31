"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { generateSds } from "@/lib/actions/sds";
import type { RegulationType } from "@/types";

const REGULATION_OPTIONS: Array<{
  value: RegulationType;
  label: string;
  language: string;
}> = [
  { value: "GHS_REV10", label: "GHS Rev.10 (International)", language: "en" },
  { value: "OSHA_HAZCOM_2012", label: "OSHA HazCom 2012 (US)", language: "en" },
  { value: "EU_CLP", label: "EU CLP Reg. (EC) No 1272/2008", language: "en" },
  { value: "CHINA_GB", label: "China GB/T 16483-2008", language: "zh" },
];

interface GenerateSdsDialogProps {
  productId: string;
  defaultRegulation: RegulationType;
  existingDocuments: Array<{ regulationType: string; version: number }>;
  hasClassifications: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GenerateSdsDialog({
  productId,
  defaultRegulation,
  existingDocuments,
  hasClassifications,
  open,
  onOpenChange,
}: GenerateSdsDialogProps) {
  const router = useRouter();
  const [regulation, setRegulation] =
    useState<RegulationType>(defaultRegulation);
  const [isGenerating, setIsGenerating] = useState(false);

  const selectedOption = REGULATION_OPTIONS.find((o) => o.value === regulation);

  // Compute version info for the selected regulation
  const existingForRegulation = existingDocuments.filter(
    (d) => d.regulationType === regulation,
  );
  const maxPublishedVersion = existingForRegulation
    .filter((d) => d.version > 0)
    .reduce((max, d) => Math.max(max, d.version), 0);
  const hasDraft = existingForRegulation.some((d) => d.version === 0);

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      const result = await generateSds(
        productId,
        regulation,
        selectedOption?.language ?? "en",
      );
      if (result.success && result.sdsId) {
        toast.success("SDS document generated successfully");
        onOpenChange(false);
        router.push(`/sds/${result.sdsId}/preview`);
      } else {
        toast.error(result.error ?? "Failed to generate SDS");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generate SDS Document
          </DialogTitle>
          <DialogDescription>
            Select a regulation standard and generate a Safety Data Sheet.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Regulation Standard</label>
            <Select
              value={regulation}
              onValueChange={(v) => setRegulation(v as RegulationType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGULATION_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border p-3 text-sm">
            <p>
              <span className="font-medium">Language: </span>
              {selectedOption?.language === "zh"
                ? "Chinese (简体中文)"
                : "English"}
            </p>
            <p>
              <span className="font-medium">
                {hasDraft ? "Replaces existing draft" : "Creates new draft"}
              </span>
              {maxPublishedVersion > 0 && (
                <span className="text-muted-foreground">
                  {" "}(latest published: v{maxPublishedVersion})
                </span>
              )}
            </p>
          </div>

          {!hasClassifications && (
            <div className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-900 dark:bg-yellow-950 dark:text-yellow-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <p>
                No hazard classifications found. The SDS will be generated
                without hazard data in Section 2. Consider running GHS
                classification first.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isGenerating}
          >
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? "Generating..." : "Generate SDS"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
