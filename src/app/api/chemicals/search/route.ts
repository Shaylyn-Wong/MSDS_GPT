import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { chemicalSearchSchema } from "@/lib/validations/chemical";
import { autocompleteCompound } from "@/lib/pubchem/client";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const parsed = chemicalSearchSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search parameters", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const results = await autocompleteCompound(parsed.data.q, parsed.data.limit);
    return NextResponse.json({ results });
  } catch (error) {
    console.error("PubChem autocomplete error:", error);
    return NextResponse.json({ results: [], error: "PubChem service unavailable" });
  }
}
