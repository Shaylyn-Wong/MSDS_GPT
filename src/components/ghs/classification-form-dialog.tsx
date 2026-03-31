"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { upsertClassification } from "@/lib/actions/classification";
import { PictogramGrid } from "./pictogram-grid";
import { GHS_PICTOGRAMS } from "@/lib/ghs/pictograms";
import type { HazardClassification } from "@/types";

const formSchema = z.object({
  regulation: z.enum(["OSHA_HAZCOM_2012", "EU_CLP", "CHINA_GB", "GHS_REV10"]),
  hazardClass: z.string().min(1, "Required"),
  hazardCategory: z.string().min(1, "Required"),
  hazardStatement: z.string().min(1, "Required"),
  precautionaryStatement: z.string().min(1, "Required"),
  pictogramCodes: z.array(z.string()),
  signalWord: z.enum(["DANGER", "WARNING", "NONE"]),
  rationale: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom 2012",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

const PICTOGRAM_CODES = Object.keys(GHS_PICTOGRAMS);

interface ClassificationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  existingClassification?: HazardClassification;
  onSaved: () => void;
}

export function ClassificationFormDialog({
  open,
  onOpenChange,
  productId,
  existingClassification,
  onSaved,
}: ClassificationFormDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const isEditing = !!existingClassification;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: existingClassification
      ? {
          regulation: existingClassification.regulation,
          hazardClass: existingClassification.hazardClass,
          hazardCategory: existingClassification.hazardCategory,
          hazardStatement: existingClassification.hazardStatement,
          precautionaryStatement: existingClassification.precautionaryStatement,
          pictogramCodes: existingClassification.pictogramCodes,
          signalWord: existingClassification.signalWord,
          rationale: existingClassification.rationale ?? "",
        }
      : {
          regulation: "GHS_REV10",
          hazardClass: "",
          hazardCategory: "",
          hazardStatement: "",
          precautionaryStatement: "",
          pictogramCodes: [],
          signalWord: "WARNING",
          rationale: "",
        },
  });

  const selectedPictograms = form.watch("pictogramCodes");

  function togglePictogram(code: string) {
    const current = form.getValues("pictogramCodes");
    if (current.includes(code)) {
      form.setValue(
        "pictogramCodes",
        current.filter((c) => c !== code),
      );
    } else {
      form.setValue("pictogramCodes", [...current, code]);
    }
  }

  async function onSubmit(values: FormValues) {
    setIsSaving(true);
    try {
      const result = await upsertClassification({
        id: existingClassification?.id,
        productId,
        regulation: values.regulation,
        hazardClass: values.hazardClass,
        hazardCategory: values.hazardCategory,
        hazardStatement: values.hazardStatement,
        precautionaryStatement: values.precautionaryStatement,
        pictogramCodes: values.pictogramCodes,
        signalWord: values.signalWord,
        rationale: values.rationale || null,
        source: isEditing ? "override" : "manual",
      });

      if (result.success) {
        toast.success(
          isEditing ? "Classification updated" : "Classification added",
        );
        onSaved();
        onOpenChange(false);
      } else {
        toast.error(result.error ?? "Failed to save");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Classification" : "Add Classification"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="regulation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Regulation</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(REGULATION_LABELS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hazardClass"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hazard Class</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Acute toxicity (oral)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hazardCategory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hazard Category</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Category 4" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="signalWord"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Signal Word</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="DANGER">Danger</SelectItem>
                      <SelectItem value="WARNING">Warning</SelectItem>
                      <SelectItem value="NONE">None</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hazardStatement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hazard Statement(s)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. H302: Harmful if swallowed"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="precautionaryStatement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precautionary Statement(s)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. P264, P270, P301, P312, P330, P501"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Pictogram selector */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Pictograms</p>
              <div className="grid grid-cols-5 gap-2">
                {PICTOGRAM_CODES.map((code) => {
                  const pic = GHS_PICTOGRAMS[code];
                  const isSelected = selectedPictograms.includes(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => togglePictogram(code)}
                      className={`flex flex-col items-center gap-1 rounded-md border-2 p-2 transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-transparent hover:border-muted-foreground/30"
                      }`}
                    >
                      <PictogramGrid codes={[code]} size="sm" />
                      <span className="text-[10px] text-muted-foreground">
                        {pic.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <FormField
              control={form.control}
              name="rationale"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rationale (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Why this classification was assigned..."
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : isEditing ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
