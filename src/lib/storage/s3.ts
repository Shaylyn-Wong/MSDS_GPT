import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// ─── Singleton S3 Client ───────────────────────────────────────────────────

const globalForS3 = globalThis as unknown as { s3Client?: S3Client };

function getS3Client(): S3Client {
  if (globalForS3.s3Client) return globalForS3.s3Client;

  const config: ConstructorParameters<typeof S3Client>[0] = {
    region: process.env.S3_REGION ?? "us-east-1",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY ?? "",
      secretAccessKey: process.env.S3_SECRET_KEY ?? "",
    },
  };

  // For MinIO or other S3-compatible services
  if (process.env.S3_ENDPOINT) {
    config.endpoint = process.env.S3_ENDPOINT;
    config.forcePathStyle = true;
  }

  const client = new S3Client(config);
  globalForS3.s3Client = client;
  return client;
}

function getBucket(): string {
  return process.env.S3_BUCKET ?? "msdgpt-uploads";
}

// ─── Upload ────────────────────────────────────────────────────────────────

export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
  return key;
}

export async function uploadPdf(key: string, body: Buffer): Promise<string> {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: "application/pdf",
    }),
  );
  return key;
}

// ─── Download ──────────────────────────────────────────────────────────────

export async function downloadFromS3(key: string): Promise<Buffer> {
  const client = getS3Client();
  const response = await client.send(
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
  );

  const stream = response.Body;
  if (!stream) throw new Error("Empty response body from S3");

  // Convert readable stream to Buffer
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// ─── Presigned URL ─────────────────────────────────────────────────────────

export async function getPresignedDownloadUrl(
  key: string,
  expiresIn: number = 3600,
): Promise<string> {
  const client = getS3Client();
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
    { expiresIn },
  );
}

// ─── Delete ────────────────────────────────────────────────────────────────

export async function deleteObject(key: string): Promise<void> {
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
  );
}
