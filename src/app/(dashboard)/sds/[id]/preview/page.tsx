import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, FileText } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { SdsPreviewActions } from "@/components/sds/sds-preview-actions";

const REGULATION_LABELS: Record<string, string> = {
  GHS_REV10: "GHS Rev.10",
  OSHA_HAZCOM_2012: "OSHA HazCom 2012",
  EU_CLP: "EU CLP",
  CHINA_GB: "China GB",
};

interface SdsPreviewPageProps {
  params: Promise<{ id: string }>;
}

export default async function SdsPreviewPage({ params }: SdsPreviewPageProps) {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const { id } = await params;

  const sdsDoc = await prisma.sdsDocument.findFirst({
    where: { id },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          organizationId: true,
        },
      },
      createdBy: { select: { name: true, email: true } },
    },
  });

  if (
    !sdsDoc ||
    sdsDoc.product.organizationId !== session.user.organizationId
  ) {
    notFound();
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <Link
          href={`/products/${sdsDoc.product.id}`}
          className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to {sdsDoc.product.name}
        </Link>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <h1 className="text-2xl font-bold tracking-tight">
                {sdsDoc.product.name} — SDS
              </h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="outline">
                {REGULATION_LABELS[sdsDoc.regulationType] ??
                  sdsDoc.regulationType}
              </Badge>
              <span>{sdsDoc.version === 0 ? "Draft" : `Version ${sdsDoc.version}`}</span>
              <span>&middot;</span>
              <Badge
                variant={
                  sdsDoc.status === "PUBLISHED" ? "default" : "secondary"
                }
              >
                {sdsDoc.status}
              </Badge>
              <span>&middot;</span>
              <span>
                Created {format(sdsDoc.createdAt, "MMM d, yyyy")} by{" "}
                {sdsDoc.createdBy.name ?? sdsDoc.createdBy.email}
              </span>
            </div>
          </div>
          <SdsPreviewActions sdsId={sdsDoc.id} status={sdsDoc.status} />
        </div>
      </div>

      {/* Preview iframe */}
      <div className="rounded-lg border bg-white shadow-sm">
        <iframe
          src={`/api/sds/${sdsDoc.id}/preview`}
          className="h-[80vh] w-full rounded-lg"
          title="SDS Preview"
        />
      </div>
    </div>
  );
}
