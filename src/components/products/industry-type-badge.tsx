import { Badge } from "@/components/ui/badge";
import { INDUSTRY_TYPE_LABELS } from "@/lib/validations/product";

export function IndustryTypeBadge({
  industryType,
}: {
  industryType: string;
}) {
  return (
    <Badge variant="secondary">
      {INDUSTRY_TYPE_LABELS[industryType] ?? industryType}
    </Badge>
  );
}
