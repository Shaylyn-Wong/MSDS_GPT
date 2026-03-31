import { Worker } from "bullmq";
import { getRedisConnection } from "./queue";
import { downloadFromS3 } from "@/lib/storage/s3";
import { parseDocument } from "@/lib/extraction/parser";
import { getLLMProvider } from "@/lib/extraction/providers";
import type { ExtractionJobPayload } from "@/lib/extraction/types";

let worker: Worker | null = null;

export function startExtractionWorker() {
  if (worker) return worker;

  worker = new Worker(
    "extraction",
    async (job) => {
      const payload = job.data as ExtractionJobPayload;

      // Step 1: Download file from S3
      await job.updateProgress(10);
      const buffer = await downloadFromS3(payload.s3Key);

      // Step 2: Parse document text
      await job.updateProgress(30);
      const text = await parseDocument(buffer, payload.mimeType);

      if (!text || text.trim().length < 20) {
        throw new Error(
          "Could not extract meaningful text from document. The file may be a scanned image (OCR not yet supported).",
        );
      }

      // Step 3: LLM extraction
      await job.updateProgress(50);
      const provider = getLLMProvider();
      const result = await provider.extract(text);

      await job.updateProgress(100);
      return result;
    },
    {
      connection: getRedisConnection(),
      concurrency: 2,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(`Extraction job ${job?.id} failed:`, err.message);
  });

  worker.on("completed", (job) => {
    console.log(`Extraction job ${job.id} completed`);
  });

  return worker;
}
