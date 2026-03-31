import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { id } = await params;

  // Fetch the SDS to get productId + regulationType, verify org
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

  // Fetch all versions for same product + regulation
  const versions = await prisma.sdsDocument.findMany({
    where: {
      productId: sdsDoc.productId,
      regulationType: sdsDoc.regulationType,
    },
    orderBy: { version: "desc" },
    include: {
      createdBy: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({ versions });
}
