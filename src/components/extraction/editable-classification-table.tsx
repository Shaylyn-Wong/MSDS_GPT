"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ExtractedClassification } from "@/lib/extraction/types";

interface EditableClassificationTableProps {
  value: ExtractedClassification[];
  onChange: (value: ExtractedClassification[]) => void;
}

export function EditableClassificationTable({
  value,
  onChange,
}: EditableClassificationTableProps) {
  function updateRow(index: number, field: keyof ExtractedClassification, val: string | string[]) {
    const updated = value.map((row, i) =>
      i === index ? { ...row, [field]: val } : row,
    );
    onChange(updated);
  }

  function addRow() {
    onChange([
      ...value,
      {
        hazardClass: "",
        hazardCategory: "",
        hazardStatement: "",
        precautionaryStatement: "",
        pictogramCodes: [],
        signalWord: "NONE",
      },
    ]);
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
              <TableHead>Class</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>H-Statement</TableHead>
              <TableHead>P-Statement</TableHead>
              <TableHead className="w-28">Signal</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {value.map((row, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Input
                    value={row.hazardClass}
                    onChange={(e) => updateRow(i, "hazardClass", e.target.value)}
                    placeholder="e.g. Flammable liquids"
                    className="h-8 text-sm"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.hazardCategory}
                    onChange={(e) => updateRow(i, "hazardCategory", e.target.value)}
                    placeholder="e.g. Category 2"
                    className="h-8 text-sm"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.hazardStatement}
                    onChange={(e) => updateRow(i, "hazardStatement", e.target.value)}
                    placeholder="e.g. H225: Highly flammable"
                    className="h-8 text-sm"
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={row.precautionaryStatement}
                    onChange={(e) => updateRow(i, "precautionaryStatement", e.target.value)}
                    placeholder="e.g. P210, P233"
                    className="h-8 text-sm"
                  />
                </TableCell>
                <TableCell>
                  <Select
                    value={row.signalWord}
                    onValueChange={(val) => updateRow(i, "signalWord", val)}
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DANGER">DANGER</SelectItem>
                      <SelectItem value="WARNING">WARNING</SelectItem>
                      <SelectItem value="NONE">NONE</SelectItem>
                    </SelectContent>
                  </Select>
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
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                  No classifications. Click "Add" to start.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Button variant="outline" size="sm" onClick={addRow}>
        <Plus className="mr-1 h-3.5 w-3.5" />
        Add Classification
      </Button>
    </div>
  );
}
