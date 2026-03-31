"use client";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface EditableSectionFieldsProps {
  labels: Record<string, string>;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}

export function EditableSectionFields({
  labels,
  value,
  onChange,
}: EditableSectionFieldsProps) {
  function updateField(key: string, val: string) {
    onChange({ ...value, [key]: val });
  }

  return (
    <div className="grid gap-3">
      {Object.entries(labels).map(([key, label]) => (
        <div key={key} className="space-y-1">
          <Label className="text-xs font-medium text-muted-foreground">
            {label}
          </Label>
          <Textarea
            value={value[key] ?? ""}
            onChange={(e) => updateField(key, e.target.value)}
            placeholder="Not extracted"
            rows={2}
            className="min-h-[56px] resize-y text-sm"
          />
        </div>
      ))}
    </div>
  );
}
