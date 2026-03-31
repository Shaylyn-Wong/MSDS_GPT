import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, Pencil } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { IndustryTypeBadge } from "@/components/products/industry-type-badge";
import { ClassificationPanel } from "@/components/ghs/classification-panel";
import { SdsDocumentsPanel } from "@/components/sds/sds-documents-panel";
import { ExtractionPanel } from "@/components/extraction/extraction-panel";
import { INDUSTRY_TYPE_LABELS } from "@/lib/validations/product";
import type { CompositionComponent, RegulationType } from "@/types";

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      organizationId: session.user.organizationId,
    },
    include: {
      hazardClassifications: true,
      chemicalProperties: true,
      sdsDocuments: { orderBy: { createdAt: "desc" } },
      createdBy: { select: { name: true, email: true } },
      organization: { select: { defaultRegulation: true } },
    },
  });

  if (!product) notFound();

  const composition = product.compositionJson as
    | CompositionComponent[]
    | null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link
          href="/products"
          className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Products
        </Link>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {product.name}
              </h1>
              <IndustryTypeBadge industryType={product.industryType} />
            </div>
            <p className="text-sm text-muted-foreground">
              Created {format(product.createdAt, "MMM d, yyyy")} by{" "}
              {product.createdBy.name ?? product.createdBy.email} &middot; Last
              updated {format(product.updatedAt, "MMM d, yyyy")}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={`/products/${product.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
        </div>
      </div>

      {/* Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                CAS Number
              </p>
              <p className="font-mono">{product.casNumber ?? "\u2014"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Molecular Formula
              </p>
              <p className="font-mono">
                {product.molecularFormula ?? "\u2014"}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Industry
              </p>
              <p>
                {INDUSTRY_TYPE_LABELS[product.industryType] ??
                  product.industryType}
              </p>
            </div>
          </div>

          {product.synonyms.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-muted-foreground">
                Synonyms
              </p>
              <div className="flex flex-wrap gap-1">
                {product.synonyms.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {composition && composition.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">
                Composition
              </p>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Component</TableHead>
                      <TableHead>CAS Number</TableHead>
                      <TableHead className="text-right">%</TableHead>
                      <TableHead>Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {composition.map((c, i) => (
                      <TableRow key={i}>
                        <TableCell>{c.name}</TableCell>
                        <TableCell className="font-mono text-sm">
                          {c.casNumber ?? "\u2014"}
                        </TableCell>
                        <TableCell className="text-right">
                          {c.percentage}
                        </TableCell>
                        <TableCell>{c.role ?? "\u2014"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hazard Classifications */}
      <ClassificationPanel
        productId={product.id}
        classifications={product.hazardClassifications}
        hasComposition={!!composition && composition.length > 0}
        defaultRegulation={
          (product.organization?.defaultRegulation as RegulationType) ?? "GHS_REV10"
        }
      />

      {/* Chemical Properties */}
      <Card>
        <CardHeader>
          <CardTitle>Chemical Properties</CardTitle>
          <CardDescription>
            {product.chemicalProperties.length} propert
            {product.chemicalProperties.length !== 1 ? "ies" : "y"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {product.chemicalProperties.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No chemical properties added yet.
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {product.chemicalProperties.map((cp) => (
                    <TableRow key={cp.id}>
                      <TableCell className="font-medium">
                        {cp.propertyName}
                      </TableCell>
                      <TableCell>{cp.value}</TableCell>
                      <TableCell>{cp.unit ?? "\u2014"}</TableCell>
                      <TableCell>{cp.source ?? "\u2014"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extract from Document */}
      <ExtractionPanel
        productId={product.id}
        hasComposition={
          Array.isArray(product.compositionJson) &&
          (product.compositionJson as unknown[]).length > 0
        }
      />

      {/* SDS Documents */}
      <SdsDocumentsPanel
        productId={product.id}
        documents={product.sdsDocuments}
        defaultRegulation={
          (product.organization?.defaultRegulation as RegulationType) ?? "GHS_REV10"
        }
        hasClassifications={product.hazardClassifications.length > 0}
      />
    </div>
  );
}
