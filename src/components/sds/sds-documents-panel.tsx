"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { FileText, Eye, MoreHorizontal, Download, History, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GenerateSdsDialog } from "./generate-sds-dialog";
import { updateSdsStatus, deleteSdsDraft } from "@/lib/actions/sds";
import { usePdfDownload } from "@/hooks/use-pdf-download";
import type { RegulationType } from "@/types";

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

interface SdsDocumentRow {
  id: string;
  version: number;
  regulationType: string;
  language: string;
  status: string;
  createdAt: Date;
}

interface SdsDocumentsPanelProps {
  productId: string;
  documents: SdsDocumentRow[];
  defaultRegulation: RegulationType;
  hasClassifications: boolean;
}

export function SdsDocumentsPanel({
  productId,
  documents,
  defaultRegulation,
  hasClassifications,
}: SdsDocumentsPanelProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const { downloadPdf } = usePdfDownload();

  async function handleStatusToggle(sdsId: string, currentStatus: string) {
    const newStatus = currentStatus === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const result = await updateSdsStatus(sdsId, newStatus);
    if (result.success) {
      toast.success(
        newStatus === "PUBLISHED" ? "SDS published" : "SDS unpublished",
      );
      router.refresh();
    } else {
      toast.error(result.error ?? "Failed to update status");
    }
  }

  async function handleDelete(sdsId: string) {
    const result = await deleteSdsDraft(sdsId);
    if (result.success) {
      toast.success("Draft deleted");
      router.refresh();
    } else {
      toast.error(result.error ?? "Failed to delete draft");
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>SDS Documents</CardTitle>
              <CardDescription>
                {documents.length} document
                {documents.length !== 1 ? "s" : ""}
              </CardDescription>
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <FileText className="mr-2 h-4 w-4" />
              Generate SDS
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="py-8 text-center">
              <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No SDS documents generated yet. Click &quot;Generate SDS&quot; to
                create one.
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Regulation</TableHead>
                    <TableHead>Language</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((sds) => (
                    <TableRow key={sds.id}>
                      <TableCell>
                        {sds.version === 0 ? "Draft" : `v${sds.version}`}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {REGULATION_LABELS[sds.regulationType] ??
                            sds.regulationType}
                        </Badge>
                      </TableCell>
                      <TableCell>{sds.language.toUpperCase()}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            sds.status === "PUBLISHED"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {sds.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(sds.createdAt, "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                          >
                            <Link href={`/sds/${sds.id}/preview`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/sds/${sds.id}/preview`}>
                                  View Preview
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => downloadPdf(sds.id)}
                              >
                                <Download className="mr-2 h-4 w-4" />
                                Download PDF
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/sds/${sds.id}/history`}>
                                  <History className="mr-2 h-4 w-4" />
                                  Version History
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  handleStatusToggle(sds.id, sds.status)
                                }
                              >
                                {sds.status === "PUBLISHED"
                                  ? "Unpublish"
                                  : "Publish"}
                              </DropdownMenuItem>
                              {sds.status === "DRAFT" && (
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => handleDelete(sds.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete Draft
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <GenerateSdsDialog
        productId={productId}
        defaultRegulation={defaultRegulation}
        existingDocuments={documents.map((d) => ({
          regulationType: d.regulationType,
          version: d.version,
        }))}
        hasClassifications={hasClassifications}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
