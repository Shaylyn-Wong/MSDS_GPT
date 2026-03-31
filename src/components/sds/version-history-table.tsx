"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Eye, Download, GitCompare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePdfDownload } from "@/hooks/use-pdf-download";

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

interface VersionRow {
  id: string;
  version: number;
  regulationType: string;
  language: string;
  status: string;
  generatedPdfUrl: string | null;
  createdAt: string;
  createdBy: { name: string | null; email: string };
}

interface VersionHistoryTableProps {
  versions: VersionRow[];
  onCompare: (idA: string, idB: string) => void;
}

export function VersionHistoryTable({
  versions,
  onCompare,
}: VersionHistoryTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { downloadPdf } = usePdfDownload();

  function toggleSelection(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        // Max 2 selected
        if (next.size >= 2) {
          const first = next.values().next().value;
          if (first) next.delete(first);
        }
        next.add(id);
      }
      return next;
    });
  }

  function handleCompare() {
    const ids = Array.from(selected);
    if (ids.length === 2) {
      onCompare(ids[0], ids[1]);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {versions.length} version{versions.length !== 1 ? "s" : ""}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={selected.size !== 2}
          onClick={handleCompare}
        >
          <GitCompare className="mr-2 h-4 w-4" />
          Compare Selected
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]" />
              <TableHead>Version</TableHead>
              <TableHead>Regulation</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>By</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {versions.map((v) => (
              <TableRow key={v.id}>
                <TableCell>
                  <Checkbox
                    checked={selected.has(v.id)}
                    onCheckedChange={() => toggleSelection(v.id)}
                  />
                </TableCell>
                <TableCell className="font-medium">v{v.version}</TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {REGULATION_LABELS[v.regulationType] ?? v.regulationType}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={v.status === "PUBLISHED" ? "default" : "secondary"}
                  >
                    {v.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {format(new Date(v.createdAt), "MMM d, yyyy HH:mm")}
                </TableCell>
                <TableCell className="text-sm">
                  {v.createdBy.name ?? v.createdBy.email}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/sds/${v.id}/preview`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => downloadPdf(v.id)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
