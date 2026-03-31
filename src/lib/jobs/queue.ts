import { Queue } from "bullmq";
import Redis from "ioredis";

// ─── Redis Connection (shared by queue + worker) ───────────────────────────

const globalForRedis = globalThis as unknown as { bullmqRedis?: Redis };

export function getRedisConnection(): Redis {
  if (globalForRedis.bullmqRedis) return globalForRedis.bullmqRedis;

  const connection = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: null, // Required by BullMQ
  });

  globalForRedis.bullmqRedis = connection;
  return connection;
}

// ─── Extraction Queue ──────────────────────────────────────────────────────

const globalForQueue = globalThis as unknown as { extractionQueue?: Queue };

export function getExtractionQueue(): Queue {
  if (globalForQueue.extractionQueue) return globalForQueue.extractionQueue;

  const queue = new Queue("extraction", {
    connection: getRedisConnection(),
    defaultJobOptions: {
      removeOnComplete: { age: 86400 }, // 24 hours
      removeOnFail: { age: 86400 },
      attempts: 2,
      backoff: { type: "exponential", delay: 5000 },
    },
  });

  globalForQueue.extractionQueue = queue;
  return queue;
}
