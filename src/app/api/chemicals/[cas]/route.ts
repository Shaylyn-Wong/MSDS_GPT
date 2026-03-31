import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isValidCAS } from "@/lib/cas-validation";
import { getCachedChemical, setCachedChemical } from "@/lib/pubchem/cache";
import {
  getCompoundByCas,
  getCompoundProperties,
  getCompoundGhsData,
  PubChemApiError,
} from "@/lib/pubchem/client";
import {
  mapCompoundResponse,
  extractCidFromCompound,
} from "@/lib/pubchem/mapper";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ cas: string }> },
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { cas } = await params;

  if (!isValidCAS(cas)) {
    return NextResponse.json({ error: "Invalid CAS number" }, { status: 400 });
  }

  // Check cache first
  const cached = await getCachedChemical(cas, "cas");
  if (cached) {
    return NextResponse.json({ found: true, chemical: cached, cached: true });
  }

  // Fetch from PubChem
  try {
    const compoundResponse = await getCompoundByCas(cas);
    const cid = extractCidFromCompound(compoundResponse);

    if (!cid) {
      return NextResponse.json({ found: false, cached: false });
    }

    // Fetch properties and GHS data in parallel
    const [properties, ghsView] = await Promise.all([
      getCompoundProperties(cid),
      getCompoundGhsData(cid).catch(() => null),
    ]);

    const normalized = mapCompoundResponse(compoundResponse, properties, ghsView);
    normalized.casNumber = cas;

    // Store in cache
    await setCachedChemical(cas, "cas", cid, normalized);

    return NextResponse.json({ found: true, chemical: normalized, cached: false });
  } catch (error) {
    if (error instanceof PubChemApiError && error.status === 404) {
      return NextResponse.json({ found: false, cached: false });
    }
    console.error("PubChem lookup error:", error);
    return NextResponse.json(
      { found: false, error: "PubChem service unavailable", cached: false },
      { status: 502 },
    );
  }
}
