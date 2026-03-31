"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, Save } from "lucide-react";
import type { NormalizedChemical } from "@/types/pubchem";
import { mapToFormFields } from "@/lib/pubchem/mapper";
import { toast } from "sonner";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { IdentityStep } from "@/components/products/steps/identity-step";
import { CompositionStep } from "@/components/products/steps/composition-step";
import { PropertiesStep } from "@/components/products/steps/properties-step";
import { HandlingStep } from "@/components/products/steps/handling-step";

import {
  productFormSchema,
  identityStepSchema,
  compositionStepSchema,
  FORM_STEPS,
  DEFAULT_FORM_VALUES,
  type ProductFormValues,
  type FormStepId,
} from "@/lib/validations/product-form";
import {
  createProduct,
  updateProduct,
  saveProductDraft,
  getIndustrySchema,
} from "@/lib/actions/product";
import { useAutoSave } from "@/hooks/use-auto-save";
import { cn } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface IndustrySchemaData {
  requiredFields: Record<string, string[]>;
  optionalFields: Record<string, string[]>;
  validationRules: Record<string, Record<string, unknown>>;
}

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  initialValues?: ProductFormValues;
  initialIndustrySchema?: IndustrySchemaData | null;
}

export type ProductFormInstance = UseFormReturn<ProductFormValues>;

// ─── Component ──────────────────────────────────────────────────────────────

export function ProductForm({
  mode,
  productId: initialProductId,
  initialValues,
  initialIndustrySchema,
}: ProductFormProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [productId, setProductId] = useState(initialProductId);
  const [industrySchema, setIndustrySchema] =
    useState<IndustrySchemaData | null>(initialIndustrySchema ?? null);
  const [pubChemFields, setPubChemFields] = useState<Set<string>>(new Set());
  const [pubChemSourceFields, setPubChemSourceFields] = useState<string[]>([]);

  const form = useForm<ProductFormValues>({
    resolver: (values, context, options) => {
      // Coerce undefined record values to "" before Zod validates
      const cleaned = {
        ...values,
        properties: Object.fromEntries(
          Object.entries(values.properties ?? {}).map(([k, v]) => [k, v ?? ""]),
        ),
        handling: Object.fromEntries(
          Object.entries(values.handling ?? {}).map(([k, v]) => [k, v ?? ""]),
        ),
      };
      return zodResolver(productFormSchema)(cleaned, context, options);
    },
    defaultValues: initialValues ?? DEFAULT_FORM_VALUES,
    mode: "onTouched",
  });

  const watchedValues = form.watch();

  // ── Auto-save ───────────────────────────────────────────────────────────

  const handleAutoSave = useCallback(
    async (data: ProductFormValues) => {
      if (!data.name?.trim() || !data.industryType) return;
      const result = await saveProductDraft(data, productId);
      if (result.success && result.productId && !productId) {
        setProductId(result.productId);
      }
    },
    [productId]
  );

  const { lastSavedAt, isSaving } = useAutoSave({
    data: watchedValues,
    onSave: handleAutoSave,
    // Disable auto-save in edit mode — only save on explicit submit
    enabled: mode !== "edit" && !!watchedValues.name?.trim() && !!watchedValues.industryType,
  });

  // ── Industry schema loading ─────────────────────────────────────────────

  const handleIndustryChange = useCallback(
    async (industryType: string) => {
      form.setValue("industryType", industryType);
      // Reset dynamic fields when industry changes
      form.setValue("properties", {});
      form.setValue("handling", {});
      const schema = await getIndustrySchema(industryType);
      setIndustrySchema(schema);
    },
    [form]
  );

  // ── PubChem auto-fill ───────────────────────────────────────────────────

  const handlePubChemData = useCallback(
    (chemical: NormalizedChemical) => {
      const fields = mapToFormFields(chemical);
      const filled = new Set<string>();

      // Fill identity fields only if currently empty
      const currentName = form.getValues("name");
      if (!currentName?.trim() && fields.identity.name) {
        form.setValue("name", fields.identity.name);
      }
      if (!form.getValues("molecularFormula")?.trim() && fields.identity.molecularFormula) {
        form.setValue("molecularFormula", fields.identity.molecularFormula);
      }
      if (!form.getValues("synonyms")?.trim() && fields.identity.synonyms) {
        form.setValue("synonyms", fields.identity.synonyms);
      }

      // Fill property fields
      for (const [key, value] of Object.entries(fields.properties)) {
        if (value?.trim()) {
          const currentVal = form.getValues(`properties.${key}`);
          if (!currentVal?.trim()) {
            form.setValue(`properties.${key}`, value);
            filled.add(key);
          }
        }
      }

      setPubChemFields(filled);
      // Track field names for source attribution on save
      setPubChemSourceFields(Array.from(filled));
    },
    [form],
  );

  // ── Step validation ─────────────────────────────────────────────────────

  const validateCurrentStep = async (): Promise<boolean> => {
    const values = form.getValues();
    const stepId = FORM_STEPS[currentStep].id;

    if (stepId === "identity") {
      const result = identityStepSchema.safeParse(values);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.join(".") as keyof ProductFormValues;
          form.setError(path, { message: issue.message });
        }
        return false;
      }
    }

    if (stepId === "composition") {
      const result = compositionStepSchema.safeParse(values);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.join(".") as keyof ProductFormValues;
          form.setError(path, { message: issue.message });
        }
        return false;
      }
    }

    return true;
  };

  const goToStep = (step: number) => {
    if (step >= 0 && step < FORM_STEPS.length) {
      setCurrentStep(step);
    }
  };

  const handleNext = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const valid = await validateCurrentStep();
    if (valid && currentStep < FORM_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // ── Submit ──────────────────────────────────────────────────────────────

  const onSubmit = (values: ProductFormValues) => {
    // Coerce any undefined record values to "" before server action
    const cleaned: ProductFormValues = {
      ...values,
      properties: Object.fromEntries(
        Object.entries(values.properties).map(([k, v]) => [k, v ?? ""]),
      ),
      handling: Object.fromEntries(
        Object.entries(values.handling).map(([k, v]) => [k, v ?? ""]),
      ),
    };
    startTransition(async () => {
      let result;
      if (mode === "edit" && productId) {
        result = await updateProduct(productId, cleaned, pubChemSourceFields);
      } else if (productId) {
        // Was auto-saved, so update
        result = await updateProduct(productId, cleaned, pubChemSourceFields);
      } else {
        result = await createProduct(cleaned, pubChemSourceFields);
      }

      if (result.success) {
        const id = "productId" in result ? result.productId : productId;
        toast.success(
          mode === "edit" ? "Product updated successfully" : "Product created successfully",
        );
        router.push(id ? `/products/${id}` : "/products");
        router.refresh();
      } else {
        toast.error(result.error ?? "Something went wrong");
      }
    });
  };

  // ── Render ──────────────────────────────────────────────────────────────

  const stepId = FORM_STEPS[currentStep].id;

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <nav aria-label="Form progress">
        <ol className="flex items-center gap-2">
          {FORM_STEPS.map((step, index) => (
            <li key={step.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (index < currentStep) goToStep(index);
                }}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors",
                  index === currentStep &&
                    "bg-primary text-primary-foreground",
                  index < currentStep &&
                    "bg-primary/20 text-primary cursor-pointer hover:bg-primary/30",
                  index > currentStep &&
                    "bg-muted text-muted-foreground cursor-default"
                )}
                disabled={index > currentStep}
              >
                {index < currentStep ? (
                  <Check className="h-4 w-4" />
                ) : (
                  step.number
                )}
              </button>
              <span
                className={cn(
                  "hidden text-sm sm:inline",
                  index === currentStep
                    ? "font-medium"
                    : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
              {index < FORM_STEPS.length - 1 && (
                <div
                  className={cn(
                    "mx-2 h-px w-8",
                    index < currentStep ? "bg-primary" : "bg-border"
                  )}
                />
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* Auto-save indicator */}
      {(isSaving || lastSavedAt) && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {isSaving ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving draft...
            </>
          ) : lastSavedAt ? (
            <>
              <Save className="h-3 w-3" />
              Draft saved at{" "}
              {lastSavedAt.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </>
          ) : null}
        </div>
      )}

      {/* Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>{FORM_STEPS[currentStep].label}</CardTitle>
              <CardDescription>
                {stepDescriptions[stepId]}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {stepId === "identity" && (
                <IdentityStep
                  form={form}
                  onIndustryChange={handleIndustryChange}
                  onPubChemData={handlePubChemData}
                />
              )}
              {stepId === "composition" && (
                <CompositionStep form={form} />
              )}
              {stepId === "properties" && (
                <PropertiesStep
                  form={form}
                  industrySchema={industrySchema}
                  pubChemFields={pubChemFields}
                />
              )}
              {stepId === "handling" && (
                <HandlingStep
                  form={form}
                  industrySchema={industrySchema}
                />
              )}
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="mt-6 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 0}
            >
              Back
            </Button>

            <div className="flex gap-2">
              {currentStep < FORM_STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Button type="submit" disabled={isPending}>
                  {isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {mode === "edit" ? "Update Product" : "Create Product"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}

// ─── Step descriptions ──────────────────────────────────────────────────────

const stepDescriptions: Record<FormStepId, string> = {
  identity:
    "Enter the basic product information. Selecting an industry will customize the remaining form steps.",
  composition:
    "Define the mixture components. Each component needs a name and concentration percentage.",
  properties:
    "Enter the physical and chemical properties relevant to your product's industry.",
  handling:
    "Specify handling precautions, storage conditions, and other safety-related information.",
};
