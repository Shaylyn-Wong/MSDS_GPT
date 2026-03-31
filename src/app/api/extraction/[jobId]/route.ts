import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getExtractionQueue } from "@/lib/jobs/queue";
import type {
  ExtractionJobPayload,
  ExtractionJobStatus,
  ExtractionJobResponse,
} from "@/lib/extraction/types";

function mapJobState(state: string): ExtractionJobStatus {
  switch (state) {
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    case "active":
      return "active";
    default:
      return "waiting";
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const session = await auth();
  if (!session?.user?.organizationId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { jobId } = await params;

  const queue = getExtractionQueue();
  const job = await queue.getJob(jobId);

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Verify org ownership
  const payload = job.data as ExtractionJobPayload;
  if (payload.orgId !== session.user.organizationId) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const state = await job.getState();
  const status = mapJobState(state);

  const response: ExtractionJobResponse = {
    jobId: job.id ?? jobId,
    status,
    progress: typeof job.progress === "number" ? job.progress : 0,
  };

  if (status === "completed") {
    response.result = job.returnvalue;
  }

  if (status === "failed") {
    response.error = job.failedReason ?? "Extraction failed";
  }

  return NextResponse.json(response);
}
