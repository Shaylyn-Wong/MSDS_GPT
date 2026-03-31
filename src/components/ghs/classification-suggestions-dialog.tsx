"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { PictogramGrid } from "./pictogram-grid";
import { SignalWordBadge } from "./signal-word-badge";
import type { SuggestedClassification, ClassificationRationale } from "@/lib/ghs/classifier";

interface ClassificationSuggestionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestions: SuggestedClassification[];
  overallSignalWord: string;
  overallPictograms: string[];
  rationale: ClassificationRationale[];
  warnings: string[];
  onAcceptAll: () => void;
  onAcceptSelected: (indices: number[]) => void;
  isSaving: boolean;
}

export function ClassificationSuggestionsDialog({
  open,
  onOpenChange,
  suggestions,
  overallSignalWord,
  overallPictograms,
  warnings,
  onAcceptAll,
  onAcceptSelected,
  isSaving,
}: ClassificationSuggestionsDialogProps) {
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(suggestions.map((_, i) => i)),
  );

  function toggleSelection(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  const allSelected = selected.size === suggestions.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Suggested Classifications</DialogTitle>
          <DialogDescription>
            Review the auto-generated hazard classifications based on composition data.
          </DialogDescription>
        </DialogHeader>

        {/* Overall summary */}
        <div className="flex items-center gap-4">
          <PictogramGrid codes={overallPictograms} size="sm" />
          <SignalWordBadge signalWord={overallSignalWord} />
          <span className="text-sm text-muted-foreground">
            {suggestions.length} classification{suggestions.length !== 1 ? "s" : ""} found
          </span>
        </div>

        {warnings.length > 0 && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-800">Warnings:</p>
            <ul className="mt-1 space-y-0.5">
              {warnings.map((w, i) => (
                <li key={i} className="text-xs text-amber-700">{w}</li>
              ))}
            </ul>
          </div>
        )}

        <Separator />

        {/* Classification list */}
        <div className="space-y-3">
          {suggestions.map((s, i) => (
            <label
              key={i}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-muted/50"
            >
              <input
                type="checkbox"
                checked={selected.has(i)}
                onChange={() => toggleSelection(i)}
                className="mt-1 h-4 w-4 rounded border-gray-300"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{s.hazardClass}</span>
                  <SignalWordBadge signalWord={s.signalWord} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Category: {s.hazardCategory}
                </p>
                <p className="text-xs">
                  <span className="font-medium">H:</span> {s.hazardStatement}
                </p>
                <p className="text-xs">
                  <span className="font-medium">P:</span> {s.precautionaryStatement}
                </p>
                {s.pictogramCodes.length > 0 && (
                  <PictogramGrid codes={s.pictogramCodes} size="sm" />
                )}
                <p className="text-[10px] text-muted-foreground italic">
                  {s.rationale}
                </p>
              </div>
            </label>
          ))}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          {!allSelected && selected.size > 0 && (
            <Button
              variant="secondary"
              onClick={() => onAcceptSelected(Array.from(selected))}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : `Accept Selected (${selected.size})`}
            </Button>
          )}
          <Button
            onClick={onAcceptAll}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Accept All"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
