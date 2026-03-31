import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import type { NormalizedChemical } from "@/types/pubchem";

const TTL_DAYS = 30;

/** Build prefixed lookup key to avoid collisions between lookup types */
function buildKey(key: string, type: "cas" | "cid" | "name"): string {
  return `${type}:${key}`;
}

/** Get cached chemical data. Returns null if not found or expired. */
export async function getCachedChemical(
  key: string,
  type: "cas" | "cid" | "name",
): Promise<NormalizedChemical | null> {
  const lookupKey = buildKey(key, type);

  const entry = await prisma.chemicalCache.findUnique({
    where: { lookupKey },
  });

  if (!entry) return null;

  // Check TTL
  if (entry.expiresAt < new Date()) {
    // Expired — clean up asynchronously
    prisma.chemicalCache.delete({ where: { lookupKey } }).catch(() => {});
    return null;
  }

  return entry.responseJson as unknown as NormalizedChemical;
}

/** Store chemical data in cache with 30-day TTL. Also cross-references by CID. */
export async function setCachedChemical(
  key: string,
  type: "cas" | "cid" | "name",
  cid: number | null,
  data: NormalizedChemical,
): Promise<void> {
  const lookupKey = buildKey(key, type);
  const expiresAt = new Date(Date.now() + TTL_DAYS * 24 * 60 * 60 * 1000);
  const jsonData = JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;

  const payload = {
    lookupKey,
    lookupType: type,
    cid,
    responseJson: jsonData,
    expiresAt,
  };

  await prisma.chemicalCache.upsert({
    where: { lookupKey },
    create: payload,
    update: {
      responseJson: jsonData,
      cid: payload.cid,
      fetchedAt: new Date(),
      expiresAt,
    },
  });

  // Cross-reference: if we looked up by CAS and have a CID, also cache under CID key
  if (type === "cas" && cid != null) {
    const cidKey = buildKey(cid.toString(), "cid");
    await prisma.chemicalCache
      .upsert({
        where: { lookupKey: cidKey },
        create: { ...payload, lookupKey: cidKey, lookupType: "cid" },
        update: {
          responseJson: jsonData,
          fetchedAt: new Date(),
          expiresAt,
        },
      })
      .catch(() => {});
  }
}

/** Delete all expired cache entries. Returns the number of deleted rows. */
export async function purgeExpiredCache(): Promise<number> {
  const result = await prisma.chemicalCache.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  return result.count;
}
