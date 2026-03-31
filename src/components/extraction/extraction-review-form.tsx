"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfidenceBadge } from "./confidence-badge";
import { EditableCompositionTable } from "./editable-composition-table";
import { EditableClassificationTable } from "./editable-classification-table";
import { EditablePropertiesTable } from "./editable-properties-table";
import { EditableSectionFields } from "./editable-section-fields";
import { applyExtraction, fillExtractionGaps } from "@/lib/actions/extraction";
import type {
  ExtractionResult,
  GapFillContext,
  ConfidenceLevel,
} from "@/lib/extraction/types";

// ─── Section config ────────────────────────────────────────────────────────

const REVIEW_SECTIONS = [
  {
    key: "firstAidMeasures",
    title: "Section 4: First-Aid Measures",
    labels: {
      inhalation: "Inhalation",
      skinContact: "Skin Contact",
      eyeContact: "Eye Contact",
      ingestion: "Ingestion",
      symptoms: "Symptoms",
      medicalAttention: "Medical Attention",
    } as Record<string, string>,
  },
  {
    key: "firefightingMeasures",
    title: "Section 5: Fire-Fighting Measures",
    labels: {
      extinguishingMedia: "Extinguishing Media",
      unsuitableMedia: "Unsuitable Media",
      hazards: "Special Hazards",
      protectiveEquipment: "Protective Equipment",
    } as Record<string, string>,
  },
  {
    key: "accidentalRelease",
    title: "Section 6: Accidental Release",
    labels: {
      personalPrecautions: "Personal Precautions",
      environmentalPrecautions: "Environmental Precautions",
      containment: "Containment",
      cleanup: "Cleanup",
    } as Record<string, string>,
  },
  {
    key: "handlingStorage",
    title: "Section 7: Handling & Storage",
    labels: {
      handlingPrecautions: "Handling Precautions",
      storageConditions: "Storage Conditions",
      incompatibleMaterials: "Incompatible Materials",
    } as Record<string, string>,
  },
  {
    key: "exposureControls",
    title: "Section 8: Exposure Controls / PPE",
    labels: {
      occupationalExposureLimits: "OEL",
      engineeringControls: "Engineering Controls",
      respiratoryProtection: "Respiratory Protection",
      handProtection: "Hand Protection",
      eyeProtection: "Eye Protection",
      skinProtection: "Skin Protection",
      ppe: "General PPE",
    } as Record<string, string>,
  },
  {
    key: "stabilityReactivity",
    title: "Section 10: Stability & Reactivity",
    labels: {
      stability: "Stability",
      conditionsToAvoid: "Conditions to Avoid",
      incompatibleMaterials: "Incompatible Materials",
      hazardousDecomposition: "Hazardous Decomposition",
      hazardousPolymerization: "Hazardous Polymerization",
    } as Record<string, string>,
  },
  {
    key: "toxicologicalInfo",
    title: "Section 11: Toxicological Information",
    labels: {
      routesOfExposure: "Routes of Exposure",
      acuteToxicity: "Acute Toxicity",
      oralToxicity: "Oral Toxicity",
      chronicEffects: "Chronic Effects",
      carcinogenicity: "Carcinogenicity",
      reproductiveToxicity: "Reproductive Toxicity",
      sensitization: "Sensitization",
    } as Record<string, string>,
  },
  {
    key: "ecologicalInfo",
    title: "Section 12: Ecological Information",
    labels: {
      ecotoxicity: "Ecotoxicity",
      aquaticToxicity: "Aquatic Toxicity",
      persistence: "Persistence",
      biodegradability: "Biodegradability",
      bioaccumulation: "Bioaccumulation",
      mobility: "Mobility",
    } as Record<string, string>,
  },
  {
    key: "disposalConsiderations",
    title: "Section 13: Disposal Considerations",
    labels: {
      disposalMethods: "Disposal Methods",
      wasteCode: "Waste Code",
      contaminatedPackaging: "Contaminated Packaging",
    } as Record<string, string>,
  },
  {
    key: "transportInfo",
    title: "Section 14: Transport Information",
    labels: {
      unNumber: "UN Number",
      properShippingName: "Proper Shipping Name",
      hazardClass: "Transport Hazard Class",
      packingGroup: "Packing Group",
      environmentalHazards: "Environmental Hazards",
      transportPrecautions: "Special Precautions",
    } as Record<string, string>,
  },
  {
    key: "regulatoryInfo",
    title: "Section 15: Regulatory Information",
    labels: {
      reachStatus: "REACH Status",
      nationalRegulations: "National Regulations",
    } as Record<string, string>,
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────

function isSectionEmpty(section?: { value: Record<string, string> }): boolean {
  if (!section?.value) return true;
  return Object.values(section.value).every((v) => !v || !v.trim());
}

function initSectionValue(
  section: { labels: Record<string, string> },
  existing?: { value: Record<string, string> },
): Record<string, string> {
  const base: Record<string, string> = {};
  for (const key of Object.keys(section.labels)) {
    base[key] = existing?.value?.[key] ?? "";
  }
  return base;
}

// ─── Component ─────────────────────────────────────────────────────────────

interface ExtractionReviewFormProps {
  productId: string;
  result: ExtractionResult;
  onDiscard: () => void;
  source?: string;
}

export function ExtractionReviewForm({
  productId,
  result,
  onDiscard,
  source = "extraction",
}: ExtractionReviewFormProps) {
  const router = useRouter();
  const [isApplying, setIsApplying] = useState(false);
  const [isFilling, setIsFilling] = useState(false);

  // Full editable state, deep-cloned from result
  const [data, setData] = useState<ExtractionResult>(() =>
    JSON.parse(JSON.stringify(result)),
  );

  // ─── Identity field updaters ─────────────────────────────────────────

  function setIdentity<K extends "productName" | "casNumber" | "molecularFormula">(
    key: K,
    value: string,
  ) {
    setData((prev) => ({
      ...prev,
      [key]: { ...prev[key], value: value || null },
    }));
  }

  function setSynonyms(value: string) {
    setData((prev) => ({
      ...prev,
      synonyms: {
        ...prev.synonyms,
        value: value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    }));
  }

  // ─── Section updaters ───────────────────────────────────────────────

  function updateSection(key: string, value: Record<string, string>) {
    setData((prev) => ({
      ...prev,
      [key]: {
        value,
        confidence: (prev[key as keyof ExtractionResult] as { confidence?: ConfidenceLevel } | undefined)?.confidence ?? "medium",
      },
    }));
  }

  // ─── Apply ──────────────────────────────────────────────────────────

  async function handleApply() {
    setIsApplying(true);
    try {
      const res = await applyExtraction(productId, data, source);
      if (res.success) {
        toast.success("Data applied to product");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to apply");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsApplying(false);
    }
  }

  // ─── AI Gap Fill ────────────────────────────────────────────────────

  async function handleFillGaps() {
    // Identify missing sections
    const missingSections: string[] = [];
    for (const sec of REVIEW_SECTIONS) {
      const section = data[sec.key as keyof ExtractionResult] as
        | { value: Record<string, string> }
        | undefined;
      if (isSectionEmpty(section)) {
        missingSections.push(sec.key);
      }
    }

    if (missingSections.length === 0) {
      toast.info("All sections already have content");
      return;
    }

    setIsFilling(true);
    try {
      const context: GapFillContext = {
        productName: data.productName.value ?? "",
        casNumber: data.casNumber.value ?? undefined,
        composition: data.composition.value,
        hazardClassifications: data.hazardClassifications.value,
        knownProperties: data.physicalProperties.value,
        missingSections,
      };

      const res = await fillExtractionGaps(context);
      if (!res.success || !res.result) {
        toast.error(res.error ?? "AI gap-fill failed");
        return;
      }

      // Merge AI result into state — only fill empty fields
      setData((prev) => {
        const updated = { ...prev };
        for (const sec of REVIEW_SECTIONS) {
          const aiSection = res.result![sec.key as keyof typeof res.result] as
            | { value: Record<string, string>; confidence: ConfidenceLevel }
            | undefined;
          if (!aiSection?.value) continue;

          const existing = updated[sec.key as keyof ExtractionResult] as
            | { value: Record<string, string>; confidence: ConfidenceLevel }
            | undefined;
          const existingValue = existing?.value ?? {};

          const merged: Record<string, string> = { ...existingValue };
          for (const [field, val] of Object.entries(aiSection.value)) {
            if ((!merged[field] || !merged[field].trim()) && val && val.trim()) {
              merged[field] = val;
            }
          }

          (updated as Record<string, unknown>)[sec.key] = {
            value: merged,
            confidence: existing?.confidence ?? "medium",
          };
        }

        // Also merge physical properties if AI provided them
        if (res.result!.physicalProperties?.value) {
          const existingNames = new Set(
            updated.physicalProperties.value.map((p) => p.propertyName),
          );
          const newProps = res.result!.physicalProperties.value.filter(
            (p) => !existingNames.has(p.propertyName),
          );
          if (newProps.length > 0) {
            updated.physicalProperties = {
              ...updated.physicalProperties,
              value: [...updated.physicalProperties.value, ...newProps],
            };
          }
        }

        return updated;
      });

      toast.success(`AI filled ${missingSections.length} section(s)`);
    } catch {
      toast.error("An unexpected error occurred during gap-fill");
    } finally {
      setIsFilling(false);
    }
  }

  // ─── Count missing sections ─────────────────────────────────────────

  const missingCount = REVIEW_SECTIONS.filter((sec) => {
    const section = data[sec.key as keyof ExtractionResult] as
      | { value: Record<string, string> }
      | undefined;
    return isSectionEmpty(section);
  }).length;

  // ─── Render ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Identity */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold">Product Identity</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="flex items-center gap-2">
              Product Name
              <ConfidenceBadge level={data.productName.confidence} />
            </Label>
            <Input
              value={data.productName.value ?? ""}
              onChange={(e) => setIdentity("productName", e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-2">
              CAS Number
              <ConfidenceBadge level={data.casNumber.confidence} />
            </Label>
            <Input
              value={data.casNumber.value ?? ""}
              onChange={(e) => setIdentity("casNumber", e.target.value)}
              placeholder="e.g. 7732-18-5"
            />
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-2">
              Molecular Formula
              <ConfidenceBadge level={data.molecularFormula.confidence} />
            </Label>
            <Input
              value={data.molecularFormula.value ?? ""}
              onChange={(e) => setIdentity("molecularFormula", e.target.value)}
              placeholder="e.g. H2O"
            />
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-2">
              Synonyms
              <ConfidenceBadge level={data.synonyms.confidence} />
            </Label>
            <Input
              value={data.synonyms.value.join(", ")}
              onChange={(e) => setSynonyms(e.target.value)}
              placeholder="Comma-separated"
            />
          </div>
        </div>
      </div>

      {/* Composition */}
      <div className="space-y-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          Composition
          <ConfidenceBadge level={data.composition.confidence} />
        </h4>
        <EditableCompositionTable
          value={data.composition.value}
          onChange={(value) =>
            setData((prev) => ({
              ...prev,
              composition: { ...prev.composition, value },
            }))
          }
        />
      </div>

      {/* Hazard Classifications */}
      <div className="space-y-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          Hazard Classifications
          <ConfidenceBadge level={data.hazardClassifications.confidence} />
        </h4>
        <EditableClassificationTable
          value={data.hazardClassifications.value}
          onChange={(value) =>
            setData((prev) => ({
              ...prev,
              hazardClassifications: { ...prev.hazardClassifications, value },
            }))
          }
        />
      </div>

      {/* Physical Properties */}
      <div className="space-y-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          Physical Properties
          <ConfidenceBadge level={data.physicalProperties.confidence} />
        </h4>
        <EditablePropertiesTable
          value={data.physicalProperties.value}
          onChange={(value) =>
            setData((prev) => ({
              ...prev,
              physicalProperties: { ...prev.physicalProperties, value },
            }))
          }
        />
      </div>

      {/* Sections 4–15 */}
      {REVIEW_SECTIONS.map((sec) => {
        const section = data[sec.key as keyof ExtractionResult] as
          | { value: Record<string, string>; confidence: ConfidenceLevel }
          | undefined;
        const sectionValue = initSectionValue(sec, section);

        return (
          <div key={sec.key} className="space-y-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              {sec.title}
              {section && <ConfidenceBadge level={section.confidence} />}
            </h4>
            <EditableSectionFields
              labels={sec.labels}
              value={sectionValue}
              onChange={(value) => updateSection(sec.key, value)}
            />
          </div>
        );
      })}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 border-t pt-4">
        <Button onClick={handleApply} disabled={isApplying || isFilling}>
          {isApplying ? "Applying..." : "Apply to Product"}
        </Button>
        {missingCount > 0 && (
          <Button
            variant="secondary"
            onClick={handleFillGaps}
            disabled={isApplying || isFilling}
          >
            {isFilling ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Filling gaps...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Fill {missingCount} Missing Section{missingCount > 1 ? "s" : ""} with AI
              </>
            )}
          </Button>
        )}
        <Button variant="outline" onClick={onDiscard} disabled={isApplying || isFilling}>
          Discard
        </Button>
      </div>
    </div>
  );
}
