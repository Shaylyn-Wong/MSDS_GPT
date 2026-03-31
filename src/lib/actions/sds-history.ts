"use server";

import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { diffSdsContent, type SdsDiffResult } from "@/lib/sds/diff";
import type { SdsContentJson } from "@/types";

export async function getSdsVersionDiff(
  sdsIdA: string,
  sdsIdB: string,
): Promise<{
  success: boolean;
  diff?: SdsDiffResult;
  versionA?: number;
  versionB?: number;
  error?: string;
}> {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return { success: false, error: "Not authenticated" };
  }

  const [docA, docB] = await Promise.all([
    prisma.sdsDocument.findFirst({
      where: { id: sdsIdA },
      include: { product: { select: { organizationId: true } } },
    }),
    prisma.sdsDocument.findFirst({
      where: { id: sdsIdB },
      include: { product: { select: { organizationId: true } } },
    }),
  ]);

  if (
    !docA ||
    !docB ||
    docA.product.organizationId !== session.user.organizationId ||
    docB.product.organizationId !== session.user.organizationId
  ) {
    return { success: false, error: "SDS document not found" };
  }

  if (
    docA.productId !== docB.productId ||
    docA.regulationType !== docB.regulationType
  ) {
    return {
      success: false,
      error: "Cannot compare documents from different products or regulations",
    };
  }

  // Ensure A is the older version
  const [older, newer] =
    docA.version < docB.version ? [docA, docB] : [docB, docA];

  const diff = diffSdsContent(
    (older.contentJson ?? {}) as SdsContentJson,
    (newer.contentJson ?? {}) as SdsContentJson,
  );

  return {
    success: true,
    diff,
    versionA: older.version,
    versionB: newer.version,
  };
}
