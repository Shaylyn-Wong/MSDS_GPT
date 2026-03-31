import Link from "next/link";
import { format } from "date-fns";
import type { Product } from "@/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { IndustryTypeBadge } from "./industry-type-badge";
import { ProductActions } from "./product-actions";
import { Plus } from "lucide-react";

type ProductWithCounts = Product & {
  _count: {
    hazardClassifications: number;
    sdsDocuments: number;
  };
};

interface ProductTableProps {
  products: ProductWithCounts[];
}

export function ProductTable({ products }: ProductTableProps) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed py-12">
        <p className="mb-4 text-sm text-muted-foreground">
          No products found
        </p>
        <Button asChild size="sm">
          <Link href="/products/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>CAS Number</TableHead>
            <TableHead>Industry</TableHead>
            <TableHead className="text-center">Classifications</TableHead>
            <TableHead className="text-center">SDS Docs</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="w-[50px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              <TableCell className="font-medium">
                <Link
                  href={`/products/${product.id}`}
                  className="hover:underline"
                >
                  {product.name}
                </Link>
              </TableCell>
              <TableCell className="font-mono text-sm">
                {product.casNumber ?? "\u2014"}
              </TableCell>
              <TableCell>
                <IndustryTypeBadge industryType={product.industryType} />
              </TableCell>
              <TableCell className="text-center">
                {product._count.hazardClassifications}
              </TableCell>
              <TableCell className="text-center">
                {product._count.sdsDocuments}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {format(product.updatedAt, "MMM d, yyyy")}
              </TableCell>
              <TableCell>
                <ProductActions
                  productId={product.id}
                  productName={product.name}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
