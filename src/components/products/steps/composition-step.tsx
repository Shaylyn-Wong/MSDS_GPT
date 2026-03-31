"use client";

import { useState } from "react";
import { useFieldArray } from "react-hook-form";
import { Loader2, Plus, Search, Trash2 } from "lucide-react";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ProductFormInstance } from "@/components/products/product-form";

interface CompositionStepProps {
  form: ProductFormInstance;
}

export function CompositionStep({ form }: CompositionStepProps) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "composition",
  });

  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);

  const watchComposition = form.watch("composition");
  const totalPercentage = watchComposition.reduce(
    (sum, c) => sum + (parseFloat(c.percentage) || 0),
    0
  );

  const handleComponentLookup = async (index: number, cas: string) => {
    if (!cas?.trim()) return;
    setLoadingIndex(index);
    try {
      const res = await fetch(`/api/chemicals/${encodeURIComponent(cas.trim())}`);
      const data = await res.json();
      if (data.found && data.chemical) {
        const currentName = form.getValues(`composition.${index}.name`);
        if (!currentName?.trim()) {
          form.setValue(`composition.${index}.name`, data.chemical.name);
        }
      }
    } catch {
      // Silently fail — component lookup is best-effort
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="grid grid-cols-[1fr_1fr_40px_100px_1fr_40px] items-start gap-3 rounded-md border p-3"
          >
            <FormField
              control={form.control}
              name={`composition.${index}.name`}
              render={({ field }) => (
                <FormItem>
                  {index === 0 && <FormLabel>Component Name</FormLabel>}
                  <FormControl>
                    <Input placeholder="e.g., Water" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={`composition.${index}.casNumber`}
              render={({ field }) => (
                <FormItem>
                  {index === 0 && <FormLabel>CAS Number</FormLabel>}
                  <FormControl>
                    <Input
                      placeholder="e.g., 7732-18-5"
                      className="font-mono"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className={index === 0 ? "mt-8" : ""}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  handleComponentLookup(
                    index,
                    form.getValues(`composition.${index}.casNumber`),
                  )
                }
                disabled={
                  !form.getValues(`composition.${index}.casNumber`)?.trim() ||
                  loadingIndex === index
                }
                title="Look up in PubChem"
              >
                {loadingIndex === index ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>

            <FormField
              control={form.control}
              name={`composition.${index}.percentage`}
              render={({ field }) => (
                <FormItem>
                  {index === 0 && <FormLabel>%</FormLabel>}
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="0"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={`composition.${index}.role`}
              render={({ field }) => (
                <FormItem>
                  {index === 0 && <FormLabel>Role</FormLabel>}
                  <FormControl>
                    <Input placeholder="e.g., Solvent" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className={index === 0 ? "mt-8" : ""}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(index)}
                disabled={fields.length === 1}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({ name: "", casNumber: "", percentage: "", role: "" })
          }
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Component
        </Button>

        <div className="text-sm">
          Total:{" "}
          <span
            className={
              Math.abs(totalPercentage - 100) < 0.01
                ? "font-medium text-green-600"
                : totalPercentage > 0
                  ? "font-medium text-amber-600"
                  : "text-muted-foreground"
            }
          >
            {totalPercentage.toFixed(2)}%
          </span>
          {totalPercentage > 0 && Math.abs(totalPercentage - 100) >= 0.01 && (
            <span className="ml-1 text-xs text-amber-600">
              (should sum to 100%)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
