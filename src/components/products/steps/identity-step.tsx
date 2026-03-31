"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Database, Loader2, Search } from "lucide-react";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { INDUSTRY_TYPE_LABELS } from "@/lib/validations/product";
import type { ProductFormInstance } from "@/components/products/product-form";
import type { NormalizedChemical } from "@/types/pubchem";
import { useChemicalSearch } from "@/hooks/use-chemical-search";
import { useChemicalLookup } from "@/hooks/use-chemical-lookup";

// Only show MVP industries
const MVP_INDUSTRIES = [
  "CHEMICAL_MANUFACTURING",
  "TEXTILE_DYE",
  "FOOD_BEVERAGE",
] as const;

interface IdentityStepProps {
  form: ProductFormInstance;
  onIndustryChange: (industryType: string) => void;
  onPubChemData?: (chemical: NormalizedChemical) => void;
}

export function IdentityStep({ form, onIndustryChange, onPubChemData }: IdentityStepProps) {
  const { setQuery, results, isSearching, clearResults } = useChemicalSearch();
  const { lookupByCas, lookupByName, isLoading: isLookingUp, chemical, error: lookupError } = useChemicalLookup();
  const [nameInputFocused, setNameInputFocused] = useState(false);
  const [dropdownDismissed, setDropdownDismissed] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Derive dropdown visibility from state (no setState in effect)
  const showDropdown = useMemo(
    () => nameInputFocused && results.length > 0 && !dropdownDismissed,
    [nameInputFocused, results, dropdownDismissed],
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNameInputFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [nameLookupFailed, setNameLookupFailed] = useState(false);

  const handleCasLookup = async (cas: string) => {
    if (!cas?.trim()) return;
    const result = await lookupByCas(cas.trim());
    if (result && onPubChemData) {
      onPubChemData(result);
    }
  };

  return (
    <div className="space-y-4">
      {/* Product Name with search-as-you-type */}
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Product Name <span className="text-destructive">*</span>
            </FormLabel>
            <div className="relative" ref={dropdownRef}>
              <FormControl>
                <Input
                  placeholder="e.g., Sodium Hydroxide Solution"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    setQuery(e.target.value);
                    setDropdownDismissed(false);
                  }}
                  onFocus={() => setNameInputFocused(true)}
                />
              </FormControl>
              {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
              {showDropdown && results.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-md border bg-popover shadow-md">
                  {results.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                      onClick={async () => {
                        form.setValue("name", name);
                        setDropdownDismissed(true);
                        setNameLookupFailed(false);
                        clearResults();
                        // Auto-lookup CAS and other fields from name
                        const result = await lookupByName(name);
                        if (result) {
                          if (result.casNumber) {
                            form.setValue("casNumber", result.casNumber);
                          }
                          if (result.molecularFormula && !form.getValues("molecularFormula")?.trim()) {
                            form.setValue("molecularFormula", result.molecularFormula);
                          }
                          if (onPubChemData) onPubChemData(result);
                        } else {
                          setNameLookupFailed(true);
                        }
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <FormMessage />
            {nameLookupFailed && (
              <p className="text-xs text-amber-600">
                Chemical not found in PubChem. Check the spelling or enter the CAS number manually.
              </p>
            )}
          </FormItem>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {/* CAS Number with lookup button */}
        <FormField
          control={form.control}
          name="casNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>CAS Number</FormLabel>
              <div className="flex gap-2">
                <FormControl>
                  <Input
                    placeholder="e.g., 1310-73-2"
                    className="font-mono"
                    {...field}
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleCasLookup(field.value)}
                  disabled={!field.value?.trim() || isLookingUp}
                  title="Look up in PubChem"
                >
                  {isLookingUp ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <FormMessage />
              {lookupError && (
                <p className="text-xs text-amber-600">
                  {lookupError}. Try searching by name in the Product Name field above.
                </p>
              )}
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="molecularFormula"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Molecular Formula</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g., NaOH"
                  className="font-mono"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* PubChem attribution */}
      {chemical && (
        <div className="flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
          <Database className="h-3.5 w-3.5 shrink-0" />
          <span>
            Data sourced from PubChem (CID: {chemical.cid})
            {chemical.molecularWeight && (
              <> &middot; MW: {Number(chemical.molecularWeight).toFixed(2)} g/mol</>
            )}
          </span>
        </div>
      )}

      <FormField
        control={form.control}
        name="industryType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Industry <span className="text-destructive">*</span>
            </FormLabel>
            <Select
              value={field.value}
              onValueChange={(value) => {
                onIndustryChange(value);
              }}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select an industry" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {MVP_INDUSTRIES.map((key) => (
                  <SelectItem key={key} value={key}>
                    {INDUSTRY_TYPE_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="synonyms"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Synonyms</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Enter synonyms separated by commas (e.g., Caustic soda, Lye)"
                rows={2}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Supplier Information */}
      <div className="border-t pt-4 mt-2">
        <h3 className="mb-3 text-sm font-medium">Supplier Information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="supplierName"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Company Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Acme Chemicals Ltd." {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supplierAddress"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea placeholder="Full address" rows={2} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supplierPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., +1 555-0100" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supplierEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., safety@company.com" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="emergencyPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Emergency Phone</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., +1 800-555-0199" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supplierFax"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Fax</FormLabel>
                <FormControl>
                  <Input placeholder="Optional" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supplierWebsite"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., https://www.company.com" {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}
