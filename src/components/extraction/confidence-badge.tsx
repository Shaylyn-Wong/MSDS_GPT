import { Badge } from "@/components/ui/badge";
import type { ConfidenceLevel } from "@/lib/extraction/types";

const CONFIDENCE_STYLES: Record<
  ConfidenceLevel,
  { label: string; className: string }
> = {
  high: {
    label: "High",
    className: "bg-green-100 text-green-800 hover:bg-green-100",
  },
  medium: {
    label: "Medium",
    className: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  },
  low: {
    label: "Low",
    className: "bg-red-100 text-red-800 hover:bg-red-100",
  },
};

interface ConfidenceBadgeProps {
  level: ConfidenceLevel;
}

export function ConfidenceBadge({ level }: ConfidenceBadgeProps) {
  const style = CONFIDENCE_STYLES[level];
  return (
    <Badge variant="outline" className={style.className}>
      {style.label}
    </Badge>
  );
}
