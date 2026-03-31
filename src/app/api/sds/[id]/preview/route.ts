import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderSds } from "@/lib/sds/renderer";
import type { RegulationType, SdsContentJson } from "@/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { id } = await params;

  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id },
    include: {
      product: { select: { organizationId: true } },
    },
  });

  if (
    !sdsDoc ||
    sdsDoc.product.organizationId !== session.user.organizationId
  ) {
    return NextResponse.json(
      { error: "SDS document not found" },
      { status: 404 },
    );
  }

  const html = renderSds(
    sdsDoc.contentJson as SdsContentJson,
    sdsDoc.regulationType as RegulationType,
  );

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
