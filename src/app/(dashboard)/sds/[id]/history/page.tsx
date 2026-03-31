"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, History, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { VersionHistoryTable } from "@/components/sds/version-history-table";
import { VersionDiffViewer } from "@/components/sds/version-diff-viewer";

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom 2012",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

interface SdsVersionData {
  id: string;
  version: number;
  regulationType: string;
  language: string;
  status: string;
  generatedPdfUrl: string | null;
  createdAt: string;
  productId: string;
  createdBy: { name: string | null; email: string };
}

export default function SdsHistoryPage() {
  const params = useParams<{ id: string }>();
  const [versions, setVersions] = useState<SdsVersionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string] | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/sds/${params.id}/versions`);
        if (!res.ok) {
          setError("Failed to load version history");
          return;
        }
        const data = await res.json();
        setVersions(data.versions);
      } catch {
        setError("Failed to load version history");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 text-center">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }

  const current = versions.find((v) => v.id === params.id);
  const productId = current?.productId ?? versions[0]?.productId;
  const regulationType = current?.regulationType ?? versions[0]?.regulationType;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        {productId && (
          <Link
            href={`/products/${productId}`}
            className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to Product
          </Link>
        )}
        <div className="flex items-center gap-3">
          <History className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-2xl font-bold tracking-tight">
            Version History
          </h1>
          {regulationType && (
            <Badge variant="outline">
              {REGULATION_LABELS[regulationType] ?? regulationType}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          All versions for this product and regulation. Select two to compare.
        </p>
      </div>

      {/* Version Table */}
      <VersionHistoryTable
        versions={versions}
        onCompare={(idA, idB) => setCompareIds([idA, idB])}
      />

      {/* Diff Viewer */}
      {compareIds && (
        <VersionDiffViewer sdsIdA={compareIds[0]} sdsIdB={compareIds[1]} />
      )}
    </div>
  );
}
