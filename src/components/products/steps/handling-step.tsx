"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import type { ProductFormInstance, IndustrySchemaData } from "@/components/products/product-form";
import {
  getFieldLabel,
  getFieldUnit,
  HANDLING_SECTIONS,
  CLASSIFICATION_SECTIONS,
  DEFAULT_SECTION_FIELDS,
} from "@/lib/validations/product-form";

interface HandlingStepProps {
  form: ProductFormInstance;
  industrySchema: IndustrySchemaData | null;
}

const SECTION_LABELS: Record<string, string> = {
  firstAid: "First-Aid Measures",
  firefighting: "Fire-Fighting Measures",
  accidentalRelease: "Accidental Release Measures",
  handlingAndStorage: "Handling & Storage",
  exposureControls: "Exposure Controls",
  stabilityReactivity: "Stability & Reactivity",
  toxicological: "Toxicological Information",
  ecological: "Ecological Information",
  disposal: "Disposal Considerations",
  transport: "Transport Information",
  regulatory: "Regulatory Information",
};

/** Fields that benefit from multi-line text input */
const TEXTAREA_FIELDS = new Set([
  "firstAidInhalation",
  "firstAidSkin",
  "firstAidEyes",
  "firstAidIngestion",
  "medicalAttention",
  "extinguishingMedia",
  "fireHazards",
  "fireProtectiveEquipment",
  "spillPersonalPrecautions",
  "spillEnvironmentalPrecautions",
  "spillContainment",
  "spillCleanup",
  "handlingPrecautions",
  "storageConditions",
  "incompatibleMaterials",
  "engineeringControls",
  "ppe",
  "hazardousDecomposition",
  "routesOfExposure",
  "acuteToxicity",
  "chronicEffects",
  "disposalMethods",
  "otherAdverseEffects",
  "reachStatus",
  "oekoTexCompliance",
  "azoFreeDeclaration",
  "allergenDeclaration",
  "regulatoryApprovals",
  "environmentalHazards",
  "transportPrecautions",
]);

export function HandlingStep({ form, industrySchema }: HandlingStepProps) {
  if (!industrySchema) {
    return (
      <p className="text-sm text-muted-foreground">
        Please select an industry on the first step to see relevant fields.
      </p>
    );
  }

  const { requiredFields, optionalFields } = industrySchema;

  // Build sections: use industry schema fields where available, fall back to defaults
  const sections = HANDLING_SECTIONS.filter(
    (section) => !CLASSIFICATION_SECTIONS.includes(section),
  );

  return (
    <div className="space-y-6">
      {sections.map((section, sectionIndex) => {
        const schemaRequired = requiredFields[section] ?? [];
        const schemaOptional = optionalFields[section] ?? [];
        const schemaFields = new Set([...schemaRequired, ...schemaOptional]);

        // Merge: industry schema fields + default fields for this section
        const defaultFields = DEFAULT_SECTION_FIELDS[section] ?? [];
        const allFieldsSet = new Set([...schemaFields, ...defaultFields]);
        const allFields = Array.from(allFieldsSet);

        if (allFields.length === 0) return null;

        const requiredSet = new Set(schemaRequired);

        return (
          <div key={section}>
            {sectionIndex > 0 && <Separator className="mb-6" />}
            <h3 className="mb-4 text-sm font-medium">
              {SECTION_LABELS[section] ?? section}
            </h3>
            <div className="space-y-4">
              {allFields.map((fieldName) => {
                const isRequired = requiredSet.has(fieldName);
                const isTextarea = TEXTAREA_FIELDS.has(fieldName);
                const unit = getFieldUnit(fieldName);

                return (
                  <FormField
                    key={fieldName}
                    control={form.control}
                    name={`handling.${fieldName}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          {getFieldLabel(fieldName)}
                          {unit && (
                            <span className="text-xs font-normal text-muted-foreground">
                              ({unit})
                            </span>
                          )}
                          {isRequired && (
                            <Badge
                              variant="outline"
                              className="ml-auto text-[10px] px-1.5 py-0"
                            >
                              Required
                            </Badge>
                          )}
                        </FormLabel>
                        <FormControl>
                          {isTextarea ? (
                            <Textarea
                              placeholder={`Enter ${getFieldLabel(fieldName).toLowerCase()}`}
                              rows={3}
                              {...field}
                              value={field.value ?? ""}
                            />
                          ) : (
                            <Input
                              placeholder={
                                unit ? `Value in ${unit}` : "Enter value"
                              }
                              {...field}
                              value={field.value ?? ""}
                            />
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
