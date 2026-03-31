import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isValidCASFormat, isValidCASChecksum } from "@/lib/cas-validation";
import { getCachedChemical, setCachedChemical } from "@/lib/pubchem/cache";
import {
  getCompoundByName,
  getCompoundProperties,
  getCompoundGhsData,
  getCompoundSynonyms,
  PubChemApiError,
} from "@/lib/pubchem/client";
import {
  mapCompoundResponse,
  extractCidFromCompound,
} from "@/lib/pubchem/mapper";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const name = request.nextUrl.searchParams.get("name")?.trim();
  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Name must be at least 2 characters" },
      { status: 400 },
    );
  }

  // Check cache
  const cached = await getCachedChemical(name.toLowerCase(), "name");
  if (cached) {
    return NextResponse.json({ found: true, chemical: cached, cached: true });
  }

  try {
    const compoundResponse = await getCompoundByName(name);
    const cid = extractCidFromCompound(compoundResponse);

    if (!cid) {
      return NextResponse.json({ found: false, cached: false });
    }

    const [properties, ghsView, synonyms] = await Promise.all([
      getCompoundProperties(cid),
      getCompoundGhsData(cid).catch(() => null),
      getCompoundSynonyms(cid).catch(() => [] as string[]),
    ]);

    const normalized = mapCompoundResponse(compoundResponse, properties, ghsView);

    // Find CAS number from PubChem synonyms (CAS is typically in the first few)
    if (!normalized.casNumber) {
      for (const syn of synonyms) {
        if (isValidCASFormat(syn) && isValidCASChecksum(syn)) {
          normalized.casNumber = syn;
          break;
        }
      }
    }

    // Enrich synonyms list with depositor-supplied synonyms (up to 5)
    if (synonyms.length > 0 && normalized.synonyms.length < 5) {
      const existing = new Set(normalized.synonyms.map((s) => s.toLowerCase()));
      for (const syn of synonyms) {
        if (
          normalized.synonyms.length >= 5 ||
          isValidCASFormat(syn) // skip CAS numbers in synonyms list
        ) break;
        if (!existing.has(syn.toLowerCase())) {
          normalized.synonyms.push(syn);
          existing.add(syn.toLowerCase());
        }
      }
    }

    await setCachedChemical(name.toLowerCase(), "name", cid, normalized);

    return NextResponse.json({ found: true, chemical: normalized, cached: false });
  } catch (error) {
    if (error instanceof PubChemApiError && error.status === 404) {
      return NextResponse.json({ found: false, cached: false });
    }
    console.error("PubChem name lookup error:", error);
    return NextResponse.json(
      { found: false, error: "PubChem service unavailable", cached: false },
      { status: 502 },
    );
  }
}
