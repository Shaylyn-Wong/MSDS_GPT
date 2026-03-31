"use client";

import { FileSearch, AlertCircle, Loader2, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadZone } from "./upload-zone";
import { ExtractionReviewForm } from "./extraction-review-form";
import { useExtraction } from "@/hooks/use-extraction";

interface ExtractionPanelProps {
  productId: string;
  hasComposition?: boolean;
}

export function ExtractionPanel({
  productId,
  hasComposition = false,
}: ExtractionPanelProps) {
  const { status, result, progress, error, source, upload, generate, reset } =
    useExtraction(productId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSearch className="h-5 w-5" />
          Extract from Document
        </CardTitle>
        <CardDescription>
          Upload an existing SDS or product spec to auto-extract chemical data
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status === "idle" && (
          <div className="space-y-4">
            <UploadZone onUpload={upload} />
            {hasComposition && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">
                      or
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={generate}
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate All Sections from Composition
                </Button>
              </>
            )}
          </div>
        )}

        {status === "uploading" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Uploading document...
            </p>
          </div>
        )}

        {status === "processing" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Analyzing document...</p>
            <div className="h-2 w-48 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{progress}% complete</p>
          </div>
        )}

        {status === "generating" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">
              Generating SDS sections from composition...
            </p>
            <p className="text-xs text-muted-foreground">
              This may take 15-30 seconds
            </p>
          </div>
        )}

        {status === "completed" && result && (
          <ExtractionReviewForm
            productId={productId}
            result={result}
            onDiscard={reset}
            source={source}
          />
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-3 py-8">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={reset}>
              Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
