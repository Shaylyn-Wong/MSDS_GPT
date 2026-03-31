"use client";

import Image from "next/image";
import { GHS_PICTOGRAMS } from "@/lib/ghs/pictograms";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: 32,
  md: 48,
  lg: 64,
} as const;

interface PictogramGridProps {
  codes: string[];
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function PictogramGrid({
  codes,
  size = "md",
  className,
}: PictogramGridProps) {
  const px = SIZES[size];
  const uniqueCodes = Array.from(new Set(codes)).sort();

  if (uniqueCodes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No pictograms</p>
    );
  }

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {uniqueCodes.map((code) => {
        const pictogram = GHS_PICTOGRAMS[code];
        if (!pictogram) return null;

        return (
          <div key={code} className="flex flex-col items-center gap-1">
            <Image
              src={pictogram.svgPath}
              alt={pictogram.name}
              width={px}
              height={px}
              title={`${pictogram.code}: ${pictogram.name}`}
            />
            {size !== "sm" && (
              <span className="text-[10px] text-muted-foreground">
                {pictogram.code}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
