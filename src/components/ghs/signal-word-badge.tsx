"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SignalWordBadgeProps {
  signalWord: string;
  className?: string;
}

export function SignalWordBadge({ signalWord, className }: SignalWordBadgeProps) {
  if (signalWord === "DANGER") {
    return (
      <Badge variant="destructive" className={className}>
        DANGER
      </Badge>
    );
  }

  if (signalWord === "WARNING") {
    return (
      <Badge
        variant="default"
        className={cn("border-amber-500 bg-amber-100 text-amber-800 hover:bg-amber-200", className)}
      >
        WARNING
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={className}>
      NONE
    </Badge>
  );
}
