import { z } from "zod";

export const extractionUploadSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
});

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
