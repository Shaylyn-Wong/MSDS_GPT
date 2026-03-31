import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/products/product-form";
import { getIndustrySchema } from "@/lib/actions/product";
import type { CompositionComponent, OrganizationSettings } from "@/types";
import type { ProductFormValues } from "@/lib/validations/product-form";
import { DEFAULT_SECTION_FIELDS } from "@/lib/validations/product-form";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      organizationId: session.user.organizationId,
    },
    include: {
      chemicalProperties: true,
      organization: true,
    },
  });

  if (!product) notFound();

  // Load industry schema
  const industrySchema = await getIndustrySchema(product.industryType);

  // Transform DB data → form values
  const composition = (product.compositionJson as CompositionComponent[] | null) ?? [];
  const properties: Record<string, string> = {};
  const handling: Record<string, string> = {};

  // Collect all handling field names from industry schema + default section fields
  const handlingFieldNames = new Set<string>();
  // Add default section fields (covers all 16 SDS sections)
  for (const fields of Object.values(DEFAULT_SECTION_FIELDS)) {
    for (const field of fields) {
      handlingFieldNames.add(field);
    }
  }
  // Add any extra fields from the industry schema
  if (industrySchema) {
    const { requiredFields, optionalFields } = industrySchema;
    for (const section of Object.keys(requiredFields)) {
      if (section !== "productIdentity" && section !== "composition" &&
          section !== "physicalProperties" && section !== "hazardIdentification") {
        for (const field of requiredFields[section] ?? []) {
          handlingFieldNames.add(field);
        }
      }
    }
    for (const section of Object.keys(optionalFields)) {
      if (section !== "productIdentity" && section !== "composition" &&
          section !== "physicalProperties" && section !== "hazardIdentification") {
        for (const field of optionalFields[section] ?? []) {
          handlingFieldNames.add(field);
        }
      }
    }
  }

  for (const cp of product.chemicalProperties) {
    if (cp.propertyName.startsWith("handling.")) {
      handling[cp.propertyName.replace("handling.", "")] = cp.value;
    } else if (handlingFieldNames.has(cp.propertyName)) {
      // Non-prefixed property that belongs in a handling section
      handling[cp.propertyName] = cp.value;
    } else {
      properties[cp.propertyName] = cp.value;
    }
  }

  // Load supplier fields: prefer product-level overrides, fall back to org settings
  const orgSettings = (product.organization.settingsJson as OrganizationSettings) ?? {};
  const supplierProps: Record<string, string> = {};
  for (const cp of product.chemicalProperties) {
    if (cp.propertyName.startsWith("supplier.")) {
      supplierProps[cp.propertyName.replace("supplier.", "")] = cp.value;
    }
  }

  const initialValues: ProductFormValues = {
    name: product.name,
    casNumber: product.casNumber ?? "",
    molecularFormula: product.molecularFormula ?? "",
    synonyms: product.synonyms.join(", "),
    industryType: product.industryType,
    supplierName: supplierProps.name || product.organization.name || "",
    supplierAddress: supplierProps.address || orgSettings.companyAddress || "",
    supplierPhone: supplierProps.phone || orgSettings.companyPhone || "",
    supplierEmail: supplierProps.email || orgSettings.companyEmail || "",
    supplierFax: supplierProps.fax || orgSettings.companyFax || "",
    emergencyPhone: supplierProps.emergencyPhone || orgSettings.emergencyPhone || "",
    supplierWebsite: supplierProps.website || orgSettings.website || "",
    composition:
      composition.length > 0
        ? composition.map((c) => ({
            name: c.name,
            casNumber: c.casNumber ?? "",
            percentage: String(c.percentage),
            role: c.role ?? "",
          }))
        : [{ name: "", casNumber: "", percentage: "", role: "" }],
    properties,
    handling,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/products/${product.id}`}
          className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Product
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Edit Product</h1>
        <p className="text-sm text-muted-foreground">
          Update {product.name}
        </p>
      </div>

      <ProductForm
        mode="edit"
        productId={product.id}
        initialValues={initialValues}
        initialIndustrySchema={industrySchema}
      />
    </div>
  );
}
