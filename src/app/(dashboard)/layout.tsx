import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!session.user.organizationId) redirect("/onboarding");

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r bg-muted/40 p-4 flex flex-col">
        <div className="mb-6">
          <Link href="/products" className="text-lg font-semibold">
            MSDGPT
          </Link>
        </div>
        <nav className="flex-1 space-y-1">
          <Link
            href="/products"
            className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            Products
          </Link>
        </nav>
        <div className="border-t pt-4 mt-4 space-y-1">
          <div className="px-3">
            <p className="text-sm font-medium truncate">{session.user.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {session.user.email}
            </p>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
