import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { productSearchSchema } from "@/lib/validations/product";
import { Button } from "@/components/ui/button";
import { ProductSearchBar } from "@/components/products/product-search-bar";
import { ProductFilters } from "@/components/products/product-filters";
import { ProductTable } from "@/components/products/product-table";
import { ProductPagination } from "@/components/products/product-pagination";
import { QuickCreateDialog } from "@/components/products/quick-create-dialog";
import type { Prisma } from "@/generated/prisma/client";

interface ProductsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const session = await auth();
  if (!session?.user?.organizationId) redirect("/login");

  const rawParams = await searchParams;
  const parsed = productSearchSchema.safeParse(rawParams);
  const params = parsed.success
    ? parsed.data
    : { page: 1, pageSize: 25, sortBy: "updatedAt" as const, sortOrder: "desc" as const };

  const where: Prisma.ProductWhereInput = {
    organizationId: session.user.organizationId,
    ...(params.industryType && { industryType: params.industryType }),
    ...(params.query && {
      OR: [
        { name: { contains: params.query, mode: "insensitive" as const } },
        { casNumber: { contains: params.query, mode: "insensitive" as const } },
      ],
    }),
  };

  const [totalCount, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: { [params.sortBy]: params.sortOrder },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      include: {
        _count: {
          select: {
            hazardClassifications: true,
            sdsDocuments: true,
          },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / params.pageSize));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Product Library
          </h1>
          <p className="text-muted-foreground">
            Manage your products and generate Safety Data Sheets
          </p>
        </div>
        <div className="flex gap-2">
          <QuickCreateDialog />
          <Button asChild>
            <Link href="/products/new">
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Link>
          </Button>
        </div>
      </div>

      <Suspense>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <ProductSearchBar defaultValue={params.query} />
          <ProductFilters
            industryType={params.industryType}
            sortBy={params.sortBy}
            sortOrder={params.sortOrder}
            pageSize={params.pageSize}
          />
        </div>
      </Suspense>

      <ProductTable products={products} />

      <Suspense>
        <ProductPagination
          page={params.page}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={params.pageSize}
        />
      </Suspense>
    </div>
  );
}
