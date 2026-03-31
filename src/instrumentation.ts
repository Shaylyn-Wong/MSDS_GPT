export async function register() {
  // Start BullMQ worker in the Node.js runtime (not Edge)
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.REDIS_URL
  ) {
    try {
      // Test Redis connectivity before starting worker
      const net = await import("net");
      const url = new URL(process.env.REDIS_URL);
      const host = url.hostname || "localhost";
      const port = parseInt(url.port || "6379", 10);

      await new Promise<void>((resolve, reject) => {
        const socket = net.createConnection({ host, port }, () => {
          socket.destroy();
          resolve();
        });
        socket.setTimeout(2000);
        socket.on("timeout", () => {
          socket.destroy();
          reject(new Error("timeout"));
        });
        socket.on("error", reject);
      });

      const { startExtractionWorker } = await import("@/lib/jobs/extraction-worker");
      startExtractionWorker();
      console.log("Extraction worker started");
    } catch {
      console.log("Redis not available — extraction worker skipped");
    }
  }
}
