"use client";

import { useState, useRef, useEffect } from "react";
import { Loader2, Check, Zap, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INDUSTRY_TYPE_LABELS } from "@/lib/validations/product";
import { useChemicalSearch } from "@/hooks/use-chemical-search";
import {
  useQuickCreate,
  type QuickCreatePhase,
  type QuickCreateComponent,
} from "@/hooks/use-quick-create";

const MVP_INDUSTRIES = [
  "CHEMICAL_MANUFACTURING",
  "TEXTILE_DYE",
  "FOOD_BEVERAGE",
] as const;

const PIPELINE_STEPS: { phase: QuickCreatePhase; label: string }[] = [
  { phase: "lookup", label: "Looking up chemicals..." },
  { phase: "creating", label: "Creating product..." },
  { phase: "classifying", label: "Classifying hazards..." },
  { phase: "redirecting", label: "Opening product page..." },
];

function getStepStatus(
  stepPhase: QuickCreatePhase,
  currentPhase: QuickCreatePhase,
): "pending" | "active" | "done" {
  const order: QuickCreatePhase[] = [
    "lookup",
    "creating",
    "classifying",
    "redirecting",
  ];
  const stepIdx = order.indexOf(stepPhase);
  const currentIdx = order.indexOf(currentPhase);
  if (currentIdx < 0) return "pending";
  if (stepIdx < currentIdx) return "done";
  if (stepIdx === currentIdx) return "active";
  return "pending";
}

const EMPTY_COMPONENT: QuickCreateComponent = { input: "", percentage: "100" };

// ─── Autocomplete input for a single chemical ──────────────────────────────

function ChemicalInput({
  value,
  onChange,
  onResolveCas,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  onResolveCas?: (cas: string) => void;
  placeholder?: string;
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { setQuery, results } = useChemicalSearch();

  useEffect(() => {
    if (value.length >= 2) {
      setQuery(value);
    } else {
      setQuery("");
    }
  }, [value, setQuery]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const [notFound, setNotFound] = useState(false);

  async function handleSelect(name: string) {
    onChange(name);
    setShowDropdown(false);
    setQuery("");
    setNotFound(false);
    // Auto-resolve CAS from name
    if (onResolveCas) {
      try {
        const res = await fetch(
          `/api/chemicals/lookup-by-name?name=${encodeURIComponent(name)}`,
        );
        const data = await res.json();
        if (data.found && data.chemical?.casNumber) {
          onResolveCas(data.chemical.casNumber);
        } else {
          setNotFound(true);
        }
      } catch {
        setNotFound(true);
      }
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <Input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setShowDropdown(true);
          setNotFound(false);
        }}
        onFocus={() => results.length > 0 && setShowDropdown(true)}
        placeholder={placeholder}
        className="h-8"
      />
      {showDropdown && results.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-36 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {results.map((name) => (
            <button
              key={name}
              type="button"
              className="w-full cursor-pointer rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
              onClick={() => handleSelect(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {notFound && (
        <p className="mt-0.5 text-xs text-amber-600">
          Not found in PubChem. Check spelling or enter CAS# directly.
        </p>
      )}
    </div>
  );
}

// ─── Main Dialog ───────────────────────────────────────────────────────────

export function QuickCreateDialog() {
  const [open, setOpen] = useState(false);
  const [productName, setProductName] = useState("");
  const [components, setComponents] = useState<QuickCreateComponent[]>([
    { ...EMPTY_COMPONENT },
  ]);
  const [industryType, setIndustryType] = useState("");
  const [resolvedCas, setResolvedCas] = useState<Record<number, string>>({});

  const { phase, error, execute, reset } = useQuickCreate();

  function updateComponent(
    index: number,
    field: keyof QuickCreateComponent,
    value: string,
  ) {
    setComponents((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    );
  }

  function addComponent() {
    setComponents((prev) => [...prev, { ...EMPTY_COMPONENT, percentage: "" }]);
  }

  function removeComponent(index: number) {
    setComponents((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    const validComponents = components.filter((c) => c.input.trim());
    if (!productName.trim() || validComponents.length === 0 || !industryType)
      return;
    await execute(productName.trim(), validComponents, industryType);
  }

  function handleOpenChange(next: boolean) {
    if (next) {
      setProductName("");
      setComponents([{ ...EMPTY_COMPONENT }]);
      setIndustryType("");
      setResolvedCas({});
      reset();
    }
    setOpen(next);
  }

  // Close dialog when redirecting
  useEffect(() => {
    if (phase === "redirecting") {
      setOpen(false);
    }
  }, [phase]);

  const validComponents = components.filter((c) => c.input.trim());
  const canSubmit =
    productName.trim().length > 0 &&
    validComponents.length > 0 &&
    industryType.length > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Zap className="mr-2 h-4 w-4" />
          Quick Create
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Quick Create Product
          </DialogTitle>
          <DialogDescription>
            Enter a product name and its chemical components. We&apos;ll
            auto-fill safety data from PubChem and AI.
          </DialogDescription>
        </DialogHeader>

        {phase === "idle" || phase === "error" ? (
          <>
            <div className="space-y-4 py-2">
              {/* Product name */}
              <div className="space-y-2">
                <Label>Product Name</Label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Industrial Degreaser XR-500"
                  autoFocus
                />
              </div>

              {/* Composition - multiple chemicals */}
              <div className="space-y-2">
                <Label>Composition</Label>
                <div className="space-y-2">
                  {components.map((comp, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <ChemicalInput
                          value={comp.input}
                          onChange={(val) => {
                            updateComponent(i, "input", val);
                            // Clear resolved CAS when input changes manually
                            if (resolvedCas[i]) {
                              setResolvedCas((prev) => {
                                const next = { ...prev };
                                delete next[i];
                                return next;
                              });
                            }
                          }}
                          onResolveCas={(cas) =>
                            setResolvedCas((prev) => ({ ...prev, [i]: cas }))
                          }
                          placeholder="CAS# or chemical name"
                        />
                      </div>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={comp.percentage}
                        onChange={(e) =>
                          updateComponent(i, "percentage", e.target.value)
                        }
                        placeholder="%"
                        className="h-8 w-20 text-right"
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                      {components.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() => removeComponent(i)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                      {resolvedCas[i] && (
                        <p className="text-xs text-muted-foreground pl-1">
                          CAS: {resolvedCas[i]}
                        </p>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addComponent}
                    className="w-full"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Component
                  </Button>
                </div>
              </div>

              {/* Industry selector */}
              <div className="space-y-2">
                <Label>Industry</Label>
                <Select value={industryType} onValueChange={setIndustryType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {MVP_INDUSTRIES.map((key) => (
                      <SelectItem key={key} value={key}>
                        {INDUSTRY_TYPE_LABELS[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Error display */}
              {phase === "error" && error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            <DialogFooter>
              <Button onClick={handleSubmit} disabled={!canSubmit}>
                Create Product
              </Button>
            </DialogFooter>
          </>
        ) : (
          /* Progress steps */
          <div className="space-y-3 py-4">
            {PIPELINE_STEPS.map((step) => {
              const status = getStepStatus(step.phase, phase);
              return (
                <div key={step.phase} className="flex items-center gap-3">
                  {status === "done" ? (
                    <Check className="h-5 w-5 text-green-600" />
                  ) : status === "active" ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-muted" />
                  )}
                  <span
                    className={
                      status === "pending"
                        ? "text-sm text-muted-foreground"
                        : "text-sm font-medium"
                    }
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
