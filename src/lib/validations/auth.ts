import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(100),
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createOrganizationSchema = z.object({
  name: z.string().min(1, "Organization name is required").max(200),
  logoUrl: z.string().url().optional(),
  defaultRegulation: z.enum([
    "OSHA_HAZCOM_2012",
    "EU_CLP",
    "CHINA_GB",
    "GHS_REV10",
  ]),
  tier: z.enum(["INDIVIDUAL", "TEAM"]).default("INDIVIDUAL"),
  // Supplier details (optional — saved to settingsJson)
  companyAddress: z.string().optional(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().optional(),
  companyFax: z.string().optional(),
  emergencyPhone: z.string().optional(),
  website: z.string().optional(),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;
export type CreateOrganizationInput = z.input<typeof createOrganizationSchema>;
