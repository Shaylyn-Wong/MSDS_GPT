"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSdsVersionDiff } from "@/lib/actions/sds-history";
import type { SdsDiffResult, SectionDiff } from "@/lib/sds/diff";

interface VersionDiffViewerProps {
  sdsIdA: string;
  sdsIdB: string;
}

const STATUS_COLORS: Record<string, string> = {
  added: "bg-green-100 text-green-800",
  removed: "bg-red-100 text-red-800",
  modified: "bg-amber-100 text-amber-800",
  unchanged: "bg-gray-100 text-gray-600",
};

function SectionDiffRow({ section }: { section: SectionDiff }) {
  if (section.status === "unchanged") return null;

  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center gap-2">
        <Badge variant="outline" className={STATUS_COLORS[section.status]}>
          {section.status}
        </Badge>
        <span className="text-sm font-medium">{section.sectionTitle}</span>
        {section.changes.length > 0 && (
          <span className="text-xs text-muted-foreground">
            ({section.changes.length} field
            {section.changes.length !== 1 ? "s" : ""} changed)
          </span>
        )}
      </div>
      {section.changes.length > 0 && (
        <div className="mt-2 space-y-1">
          {section.changes.slice(0, 5).map((change, i) => (
            <div key={i} className="text-xs">
              <span className="font-mono font-medium">{change.field}</span>
              {change.oldValue !== undefined && (
                <span className="ml-2 text-red-600 line-through">
                  {typeof change.oldValue === "string"
                    ? change.oldValue.slice(0, 80)
                    : JSON.stringify(change.oldValue)?.slice(0, 80)}
                </span>
              )}
              {change.newValue !== undefined && (
                <span className="ml-2 text-green-600">
                  {typeof change.newValue === "string"
                    ? change.newValue.slice(0, 80)
                    : JSON.stringify(change.newValue)?.slice(0, 80)}
                </span>
              )}
            </div>
          ))}
          {section.changes.length > 5 && (
            <p className="text-xs text-muted-foreground">
              +{section.changes.length - 5} more changes
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function VersionDiffViewer({ sdsIdA, sdsIdB }: VersionDiffViewerProps) {
  const [diff, setDiff] = useState<SdsDiffResult | null>(null);
  const [versions, setVersions] = useState<{ a: number; b: number } | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      const result = await getSdsVersionDiff(sdsIdA, sdsIdB);
      if (result.success && result.diff) {
        setDiff(result.diff);
        setVersions({
          a: result.versionA!,
          b: result.versionB!,
        });
      } else {
        setError(result.error ?? "Failed to load diff");
      }
      setLoading(false);
    }
    load();
  }, [sdsIdA, sdsIdB]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="py-4 text-center text-sm text-destructive">{error}</p>
    );
  }

  if (!diff || !versions) return null;

  const changedSections = diff.sections.filter(
    (s) => s.status !== "unchanged",
  );

  return (
    <div className="space-y-4">
      {/* Diff Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Changes: v{versions.a} &rarr; v{versions.b}
          </CardTitle>
          <div className="flex gap-3 text-sm">
            {diff.summary.modified > 0 && (
              <span className="text-amber-700">
                {diff.summary.modified} modified
              </span>
            )}
            {diff.summary.added > 0 && (
              <span className="text-green-700">{diff.summary.added} added</span>
            )}
            {diff.summary.removed > 0 && (
              <span className="text-red-700">
                {diff.summary.removed} removed
              </span>
            )}
            <span className="text-muted-foreground">
              {diff.summary.unchanged} unchanged
            </span>
          </div>
        </CardHeader>
        {changedSections.length > 0 && (
          <CardContent className="space-y-2">
            {changedSections.map((section) => (
              <SectionDiffRow key={section.sectionKey} section={section} />
            ))}
          </CardContent>
        )}
      </Card>

      {/* Side-by-side Preview */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="mb-2 text-center text-sm font-medium">
            Version {versions.a} (older)
          </p>
          <div className="rounded-lg border bg-white shadow-sm">
            <iframe
              src={`/api/sds/${sdsIdA}/preview`}
              className="h-[60vh] w-full rounded-lg"
              title={`Version ${versions.a}`}
            />
          </div>
        </div>
        <div>
          <p className="mb-2 text-center text-sm font-medium">
            Version {versions.b} (newer)
          </p>
          <div className="rounded-lg border bg-white shadow-sm">
            <iframe
              src={`/api/sds/${sdsIdB}/preview`}
              className="h-[60vh] w-full rounded-lg"
              title={`Version ${versions.b}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
