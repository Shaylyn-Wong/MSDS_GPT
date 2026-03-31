import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/products/product-form";
import { DEFAULT_FORM_VALUES } from "@/lib/validations/product-form";
import type { OrganizationSettings } from "@/types";

export default async function NewProductPage() {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  // Load org settings to pre-fill supplier info
  const org = await prisma.organization.findUnique({
    where: { id: session.user.organizationId },
  });

  const orgSettings = (org?.settingsJson as OrganizationSettings) ?? {};

  const initialValues = {
    ...DEFAULT_FORM_VALUES,
    supplierName: org?.name ?? "",
    supplierAddress: orgSettings.companyAddress ?? "",
    supplierPhone: orgSettings.companyPhone ?? "",
    supplierEmail: orgSettings.companyEmail ?? "",
    supplierFax: orgSettings.companyFax ?? "",
    emergencyPhone: orgSettings.emergencyPhone ?? "",
    supplierWebsite: orgSettings.website ?? "",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/products"
          className="mb-4 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to Products
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">New Product</h1>
        <p className="text-sm text-muted-foreground">
          Create a new product entry for SDS generation.
        </p>
      </div>

      <ProductForm mode="create" initialValues={initialValues} />
    </div>
  );
}
