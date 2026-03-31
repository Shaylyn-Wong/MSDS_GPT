"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { registerSchema, createOrganizationSchema } from "@/lib/validations/auth";
import type { RegisterInput, CreateOrganizationInput } from "@/lib/validations/auth";

export async function register(
  input: RegisterInput
): Promise<{ success: boolean; error?: string }> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, error: "Email already in use" };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.create({
    data: { name, email, passwordHash },
  });

  return { success: true };
}

export async function createOrganization(
  input: CreateOrganizationInput
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Not authenticated" };
  }

  if (session.user.organizationId) {
    return { success: false, error: "Already belongs to an organization" };
  }

  const parsed = createOrganizationSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const {
    name, defaultRegulation, tier,
    companyAddress, companyPhone, companyEmail, companyFax, emergencyPhone, website,
  } = parsed.data;

  // Build settingsJson from supplier fields (omit empty values)
  const settings: Record<string, string> = {};
  if (companyAddress?.trim()) settings.companyAddress = companyAddress.trim();
  if (companyPhone?.trim()) settings.companyPhone = companyPhone.trim();
  if (companyEmail?.trim()) settings.companyEmail = companyEmail.trim();
  if (companyFax?.trim()) settings.companyFax = companyFax.trim();
  if (emergencyPhone?.trim()) settings.emergencyPhone = emergencyPhone.trim();
  if (website?.trim()) settings.website = website.trim();

  await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name,
        defaultRegulation,
        tier,
        settingsJson: Object.keys(settings).length > 0 ? settings : undefined,
      },
    });
    await tx.user.update({
      where: { id: session.user.id },
      data: { organizationId: org.id, role: "ADMIN" },
    });
  });

  return { success: true };
}
