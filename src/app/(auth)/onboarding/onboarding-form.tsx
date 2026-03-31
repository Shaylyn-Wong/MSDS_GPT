"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createOrganization } from "@/lib/actions/auth";
import {
  createOrganizationSchema,
  type CreateOrganizationInput,
} from "@/lib/validations/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const REGULATION_LABELS: Record<string, string> = {
  OSHA_HAZCOM_2012: "OSHA HazCom 2012",
  EU_CLP: "EU CLP (EC) No 1272/2008",
  CHINA_GB: "China GB/T 16483-2008",
  GHS_REV10: "GHS Rev. 10",
};

const TIER_LABELS: Record<string, string> = {
  INDIVIDUAL: "Individual",
  TEAM: "Team",
};

export function OnboardingForm() {
  const { update } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(0);

  const form = useForm<CreateOrganizationInput>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
      defaultRegulation: "GHS_REV10",
      tier: "INDIVIDUAL",
      companyAddress: "",
      companyPhone: "",
      companyEmail: "",
      companyFax: "",
      emergencyPhone: "",
      website: "",
    },
  });

  async function doSubmit() {
    setIsLoading(true);
    try {
      const data = {
        ...form.getValues(),
        ...step1Values, // Merge preserved Step 1 values (Select fields lose value when unmounted)
      } as CreateOrganizationInput;
      const result = await createOrganization(data);

      if (!result.success) {
        toast.error(result.error ?? "Failed to create organization");
        return;
      }

      await update({ organizationCreated: true });

      toast.success("Organization created!");
      window.location.href = "/products";
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  // Store Step 1 values before navigating to Step 2 (Select fields unmount)
  const [step1Values, setStep1Values] = useState<Partial<CreateOrganizationInput>>({});

  function handleNext(e: React.MouseEvent) {
    e.preventDefault();
    const name = form.getValues("name");
    if (!name?.trim()) {
      form.setError("name", { message: "Organization name is required" });
      return;
    }
    // Capture all Step 1 values before they unmount
    setStep1Values({
      name: form.getValues("name"),
      defaultRegulation: form.getValues("defaultRegulation") || "GHS_REV10",
      tier: form.getValues("tier") || "INDIVIDUAL",
    });
    setStep(1);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    doSubmit();
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">
          {step === 0 ? "Set Up Your Organization" : "Supplier Details"}
        </CardTitle>
        <CardDescription>
          {step === 0
            ? "Create your organization to start generating Safety Data Sheets"
            : "These details will auto-fill Section 1 of every SDS you generate. You can skip this and add them later."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={handleFormSubmit}
            className="space-y-4"
          >
            {step === 0 ? (
              <>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Organization Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Acme Chemicals"
                          {...field}
                          autoFocus
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="defaultRegulation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Regulation</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a regulation" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(REGULATION_LABELS).map(
                            ([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Plan</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a plan" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(TIER_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleNext}
                >
                  Continue
                </Button>
              </>
            ) : (
              <>
                <FormField
                  control={form.control}
                  name="companyAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Address</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="123 Chemical Way, Houston TX 77001"
                          rows={2}
                          {...field}
                          autoFocus
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="companyPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="+1 555-0100"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="companyEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="safety@company.com"
                            {...field}
                          />
                        </FormControl>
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
                          <Input
                            placeholder="+1 800-555-0199"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://www.company.com"
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(0)}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="flex-1"
                    onClick={doSubmit}
                    disabled={isLoading}
                  >
                    Skip for now
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={isLoading}
                  >
                    {isLoading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Complete Setup
                  </Button>
                </div>
              </>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
