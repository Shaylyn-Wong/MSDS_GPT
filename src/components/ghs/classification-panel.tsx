"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Zap, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { PictogramGrid } from "./pictogram-grid";
import { SignalWordBadge } from "./signal-word-badge";
import { RationaleDisplay } from "./rationale-display";
import { ClassificationSuggestionsDialog } from "./classification-suggestions-dialog";
import { ClassificationFormDialog } from "./classification-form-dialog";
import {
  classifyProduct,
  saveClassifications,
  deleteClassification,
} from "@/lib/actions/classification";
import { resolvePictogramPrecedence, resolveSignalWord } from "@/lib/ghs/rules";
import type { HazardClassification, RegulationType } from "@/types";
import type { ClassificationResult } from "@/lib/ghs/classifier";

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom 2012",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

interface ClassificationPanelProps {
  productId: string;
  classifications: HazardClassification[];
  hasComposition: boolean;
  defaultRegulation: RegulationType;
}

export function ClassificationPanel({
  productId,
  classifications,
  hasComposition,
  defaultRegulation,
}: ClassificationPanelProps) {
  const router = useRouter();
  const [isClassifying, setIsClassifying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [suggestionsResult, setSuggestionsResult] =
    useState<ClassificationResult | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingClassification, setEditingClassification] =
    useState<HazardClassification | undefined>(undefined);

  // Compute overall pictograms and signal word from existing classifications
  const allPictograms = resolvePictogramPrecedence(
    classifications.flatMap((c) => c.pictogramCodes),
  );
  const overallSignalWord = resolveSignalWord(
    classifications.map((c) => c.signalWord),
  );

  const handleClassify = useCallback(async () => {
    setIsClassifying(true);
    try {
      const result = await classifyProduct(productId, defaultRegulation);
      if (result.success && result.result) {
        if (result.result.classifications.length === 0) {
          toast.info(
            "No classifications could be derived. " +
              (result.result.warnings.length > 0
                ? result.result.warnings[0]
                : "Ensure composition chemicals have been looked up in PubChem."),
          );
        } else {
          setSuggestionsResult(result.result);
          setShowSuggestions(true);
        }
      } else {
        toast.error(result.error ?? "Classification failed");
      }
    } finally {
      setIsClassifying(false);
    }
  }, [productId, defaultRegulation]);

  const handleAcceptAll = useCallback(async () => {
    if (!suggestionsResult) return;
    setIsSaving(true);
    try {
      const result = await saveClassifications(
        productId,
        suggestionsResult.classifications.map((c) => ({
          regulation: defaultRegulation,
          hazardClass: c.hazardClass,
          hazardCategory: c.hazardCategory,
          hazardStatement: c.hazardStatement,
          precautionaryStatement: c.precautionaryStatement,
          pictogramCodes: c.pictogramCodes,
          signalWord: c.signalWord,
          rationale: c.rationale,
          source: "auto",
        })),
      );
      if (result.success) {
        toast.success("Classifications saved");
        setShowSuggestions(false);
        setSuggestionsResult(null);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to save");
      }
    } finally {
      setIsSaving(false);
    }
  }, [suggestionsResult, productId, defaultRegulation, router]);

  const handleAcceptSelected = useCallback(
    async (indices: number[]) => {
      if (!suggestionsResult) return;
      setIsSaving(true);
      try {
        const selected = indices.map(
          (i) => suggestionsResult.classifications[i],
        );
        const result = await saveClassifications(
          productId,
          selected.map((c) => ({
            regulation: defaultRegulation,
            hazardClass: c.hazardClass,
            hazardCategory: c.hazardCategory,
            hazardStatement: c.hazardStatement,
            precautionaryStatement: c.precautionaryStatement,
            pictogramCodes: c.pictogramCodes,
            signalWord: c.signalWord,
            rationale: c.rationale,
            source: "auto",
          })),
        );
        if (result.success) {
          toast.success(`${selected.length} classification(s) saved`);
          setShowSuggestions(false);
          setSuggestionsResult(null);
          router.refresh();
        } else {
          toast.error(result.error ?? "Failed to save");
        }
      } finally {
        setIsSaving(false);
      }
    },
    [suggestionsResult, productId, defaultRegulation, router],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const result = await deleteClassification(id);
      if (result.success) {
        toast.success("Classification deleted");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete");
      }
    },
    [router],
  );

  const handleEdit = useCallback((classification: HazardClassification) => {
    setEditingClassification(classification);
    setShowForm(true);
  }, []);

  const handleAddNew = useCallback(() => {
    setEditingClassification(undefined);
    setShowForm(true);
  }, []);

  const handleFormSaved = useCallback(() => {
    router.refresh();
  }, [router]);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Hazard Classifications</CardTitle>
              <CardDescription>
                {classifications.length} classification
                {classifications.length !== 1 ? "s" : ""}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleAddNew}>
                <Plus className="mr-1 h-4 w-4" />
                Add
              </Button>
              {hasComposition && (
                <Button
                  size="sm"
                  onClick={handleClassify}
                  disabled={isClassifying}
                >
                  <Zap className="mr-1 h-4 w-4" />
                  {isClassifying ? "Classifying..." : "Classify Hazards"}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {classifications.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No hazard classifications added yet.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasComposition
                  ? 'Click "Classify Hazards" to auto-classify from composition data, or "Add" to enter manually.'
                  : "Add composition data to the product first, then classify hazards."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary row */}
              <div className="flex items-center gap-4">
                <PictogramGrid codes={allPictograms} size="md" />
                <div>
                  <SignalWordBadge signalWord={overallSignalWord} />
                </div>
              </div>

              <Separator />

              {/* Classifications table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Regulation</TableHead>
                      <TableHead>Hazard Class</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Signal Word</TableHead>
                      <TableHead>H-Statement</TableHead>
                      <TableHead>P-Statement</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead className="w-[80px]" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classifications.map((hc) => (
                      <TableRow key={hc.id}>
                        <TableCell>
                          <Badge variant="outline">
                            {REGULATION_LABELS[hc.regulation] ?? hc.regulation}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[150px] text-sm">
                          {hc.hazardClass}
                        </TableCell>
                        <TableCell className="text-sm">
                          {hc.hazardCategory}
                        </TableCell>
                        <TableCell>
                          <SignalWordBadge signalWord={hc.signalWord} />
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs">
                          {hc.hazardStatement}
                        </TableCell>
                        <TableCell className="max-w-[150px] truncate text-xs">
                          {hc.precautionaryStatement}
                        </TableCell>
                        <TableCell>
                          <RationaleDisplay
                            rationale={hc.rationale}
                            source={hc.source}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => handleEdit(hc)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(hc.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Suggestions dialog */}
      {suggestionsResult && (
        <ClassificationSuggestionsDialog
          open={showSuggestions}
          onOpenChange={setShowSuggestions}
          suggestions={suggestionsResult.classifications}
          overallSignalWord={suggestionsResult.overallSignalWord}
          overallPictograms={suggestionsResult.overallPictograms}
          rationale={suggestionsResult.rationale}
          warnings={suggestionsResult.warnings}
          onAcceptAll={handleAcceptAll}
          onAcceptSelected={handleAcceptSelected}
          isSaving={isSaving}
        />
      )}

      {/* Manual add/edit dialog */}
      <ClassificationFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        productId={productId}
        existingClassification={editingClassification}
        onSaved={handleFormSaved}
      />
    </>
  );
}
