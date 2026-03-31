"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface RationaleDisplayProps {
  rationale: string | null;
  source: string;
  className?: string;
}

export function RationaleDisplay({
  rationale,
  source,
  className,
}: RationaleDisplayProps) {
  const sourceBadge = {
    auto: { label: "Auto", className: "bg-blue-100 text-blue-800 border-blue-200" },
    manual: { label: "Manual", className: "bg-gray-100 text-gray-800 border-gray-200" },
    override: { label: "Override", className: "bg-amber-100 text-amber-800 border-amber-200" },
  }[source] ?? { label: source, className: "" };

  return (
    <div className={cn("flex items-start gap-2", className)}>
      <Badge variant="outline" className={cn("shrink-0 text-[10px]", sourceBadge.className)}>
        {sourceBadge.label}
      </Badge>
      {rationale && (
        <p className="text-xs text-muted-foreground line-clamp-2">
          {rationale}
        </p>
      )}
    </div>
  );
}
