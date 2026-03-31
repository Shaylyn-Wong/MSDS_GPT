"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

import type { ProductFormInstance, IndustrySchemaData } from "@/components/products/product-form";
import {
  getFieldLabel,
  getFieldUnit,
  PROPERTIES_SECTIONS,
} from "@/lib/validations/product-form";

interface PropertiesStepProps {
  form: ProductFormInstance;
  industrySchema: IndustrySchemaData | null;
  pubChemFields?: Set<string>;
}

const SECTION_LABELS: Record<string, string> = {
  physicalProperties: "Physical & Chemical Properties",
  dyeProperties: "Dye Properties",
  foodSafety: "Food Safety",
};

export function PropertiesStep({ form, industrySchema, pubChemFields }: PropertiesStepProps) {
  if (!industrySchema) {
    return (
      <p className="text-sm text-muted-foreground">
        Please select an industry on the first step to see relevant property
        fields.
      </p>
    );
  }

  const { requiredFields, optionalFields } = industrySchema;

  // Collect fields from property-related sections
  const sections = PROPERTIES_SECTIONS.filter(
    (section) => requiredFields[section] || optionalFields[section]
  );

  if (sections.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No physical property fields defined for this industry.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {sections.map((section, sectionIndex) => {
        const required = (requiredFields[section] ?? []).filter(
          (f) => !f.startsWith("components")
        );
        const optional = optionalFields[section] ?? [];
        const allFields = [...required, ...optional];

        if (allFields.length === 0) return null;

        return (
          <div key={section}>
            {sectionIndex > 0 && <Separator className="mb-6" />}
            <h3 className="mb-4 text-sm font-medium">
              {SECTION_LABELS[section] ?? section}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {allFields.map((fieldName) => {
                const isRequired = required.includes(fieldName);
                const unit = getFieldUnit(fieldName);
                const isPubChem = pubChemFields?.has(fieldName);

                return (
                  <FormField
                    key={fieldName}
                    control={form.control}
                    name={`properties.${fieldName}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          {getFieldLabel(fieldName)}
                          {unit && (
                            <span className="text-xs font-normal text-muted-foreground">
                              ({unit})
                            </span>
                          )}
                          {isPubChem && (
                            <Badge
                              variant="secondary"
                              className="ml-1 text-[10px] px-1 py-0"
                            >
                              PubChem
                            </Badge>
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
                          <Input
                            placeholder={
                              unit ? `Value in ${unit}` : "Enter value"
                            }
                            {...field}
                            value={field.value ?? ""}
                          />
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
