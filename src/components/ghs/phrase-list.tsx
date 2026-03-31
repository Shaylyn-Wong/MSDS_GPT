"use client";

import { cn } from "@/lib/utils";

interface PhraseListProps {
  phrases: Array<{ code: string; text: string }>;
  type: "hazard" | "precautionary";
  className?: string;
}

export function PhraseList({ phrases, type, className }: PhraseListProps) {
  if (phrases.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No {type === "hazard" ? "hazard" : "precautionary"} statements
      </p>
    );
  }

  const borderColor =
    type === "hazard" ? "border-l-red-400" : "border-l-blue-400";

  return (
    <ul className={cn("space-y-1", className)}>
      {phrases.map((phrase) => (
        <li
          key={phrase.code}
          className={cn("border-l-2 pl-3 py-0.5 text-sm", borderColor)}
        >
          <span className="font-mono text-xs font-medium">{phrase.code}</span>
          {": "}
          {phrase.text}
        </li>
      ))}
    </ul>
  );
}
