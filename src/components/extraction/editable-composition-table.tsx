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
import type { ExtractedComposition } from "@/lib/extraction/types";

interface EditableCompositionTableProps {
  value: ExtractedComposition[];
  onChange: (value: ExtractedComposition[]) => void;
}

export function EditableCompositionTable({
  value,
  onChange,
}: EditableCompositionTableProps) {
  function updateRow(index: number, field: keyof ExtractedComposition, val: string | number) {
    const updated = value.map((row, i) =>
      i === index ? { ...row, [field]: val } : row,
    );
    onChange(updated);
  }

  function addRow() {
    onChange([...value, { name: "", percentage: 0 }]);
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
              <TableHead>Component</TableHead>
              <TableHead>CAS Number</TableHead>
              <TableHead className="w-24 text-right">%</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {value.map((row, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Input
                    value={row.name}
                    onChange={(e) => updateRow(i, "name", e.target.value)}
                    placeholder="Component name"
                    className="h-8"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.casNumber ?? ""}
                    onChange={(e) => updateRow(i, "casNumber", e.target.value)}
                    placeholder="e.g. 7732-18-5"
                    className="h-8 font-mono text-sm"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={row.percentage}
                    onChange={(e) => updateRow(i, "percentage", parseFloat(e.target.value) || 0)}
                    className="h-8 text-right"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.role ?? ""}
                    onChange={(e) => updateRow(i, "role", e.target.value)}
                    placeholder="e.g. Solvent"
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
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                  No components. Click "Add" to start.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Button variant="outline" size="sm" onClick={addRow}>
        <Plus className="mr-1 h-3.5 w-3.5" />
        Add Component
      </Button>
    </div>
  );
}
