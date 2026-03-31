"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ExtractedProperty } from "@/lib/extraction/types";

interface EditablePropertiesTableProps {
  value: ExtractedProperty[];
  onChange: (value: ExtractedProperty[]) => void;
}

export function EditablePropertiesTable({
  value,
  onChange,
}: EditablePropertiesTableProps) {
  function updateRow(index: number, field: keyof ExtractedProperty, val: string) {
    const updated = value.map((row, i) =>
      i === index ? { ...row, [field]: val } : row,
    );
    onChange(updated);
  }

  function addRow() {
    onChange([...value, { propertyName: "", value: "" }]);
  }

  function removeRow(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Property</TableHead>
              <TableHead>Value</TableHead>
              <TableHead className="w-28">Unit</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {value.map((row, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Input
                    value={row.propertyName}
                    onChange={(e) => updateRow(i, "propertyName", e.target.value)}
                    placeholder="e.g. boilingPoint"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.value}
                    onChange={(e) => updateRow(i, "value", e.target.value)}
                    placeholder="e.g. 100"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.unit ?? ""}
                    onChange={(e) => updateRow(i, "unit", e.target.value)}
                    placeholder="e.g. C"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => removeRow(i)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {value.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                  No properties. Click "Add" to start.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Button variant="outline" size="sm" onClick={addRow}>
        <Plus className="mr-1 h-3.5 w-3.5" />
        Add Property
      </Button>
    </div>
  );
}
