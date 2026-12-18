"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { alertConfigurationSchema, type AlertConfigurationFormValues } from "@/lib/formSchemas"
import { PROPERTY_TYPE_LABELS, PROPERTY_TYPES } from "@/types/property"
import { FormErrorSummary, type FormErrorSummaryField } from "./FormErrorSummary"

interface AlertConfigurationFormProps {
  onSubmit: (values: AlertConfigurationFormValues) => void
}

/** What the inputs hold before Zod applies defaults (propertyTypes may be unset). */
type AlertConfigurationFormInput = z.input<typeof alertConfigurationSchema>
type PropertyType = (typeof PROPERTY_TYPES)[number]

const SUMMARY_FIELDS: ReadonlyArray<FormErrorSummaryField<AlertConfigurationFormInput>> = [
  { name: "alertName", label: "Alert name" },
  { name: "propertyTypes", label: "Property types" },
  { name: "minRoi", label: "Minimum ROI (%)" },
  { name: "maxPrice", label: "Maximum price" },
  { name: "notifyByEmail", label: "Notification channels" },
  { name: "frequency", label: "Delivery frequency" },
]

const checkboxClassName =
  "h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"

/**
 * Issue #1615 — each control is bound through `FormField`, so its error is
 * shown next to it, linked with `aria-describedby` and flagged with
 * `aria-invalid`. Checkbox groups are exposed as named groups, and a failed
 * submit focuses an error summary.
 */
export function AlertConfigurationForm({ onSubmit }: AlertConfigurationFormProps) {
  const form = useForm<AlertConfigurationFormInput, unknown, AlertConfigurationFormValues>({
    resolver: zodResolver(alertConfigurationSchema),
    defaultValues: {
      alertName: "",
      propertyTypes: [],
      minRoi: 0,
      maxPrice: 0,
      notifyByEmail: true,
      notifyByWallet: false,
      frequency: "instant",
    },
    mode: "onBlur",
    // The error summary takes focus instead of the first field.
    shouldFocusError: false,
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="alert-configuration-title"
        className="space-y-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900"
      >
        <div>
          <h2 id="alert-configuration-title" className="text-xl font-semibold text-gray-900 dark:text-white">Alert Configuration</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Set rules for price and ROI alerts so you never miss a property opportunity.</p>
        </div>

        <FormErrorSummary fields={SUMMARY_FIELDS} />

        <FormField
          control={form.control}
          name="alertName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Alert name</FormLabel>
              <FormControl>
                <Input aria-required="true" {...field} />
              </FormControl>
              <FormDescription>3 to 50 characters.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="propertyTypes"
          render={({ field }) => (
            <FormItem>
              <FormLabel id="alert-property-types-label">Property types</FormLabel>
              <FormControl>
                <div role="group" aria-labelledby="alert-property-types-label" className="grid gap-2">
                  {PROPERTY_TYPES.map((type: PropertyType, index) => {
                    const selected = field.value ?? []
                    return (
                      <label key={type} className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <Checkbox
                          ref={index === 0 ? field.ref : undefined}
                          checked={selected.includes(type)}
                          onBlur={field.onBlur}
                          onCheckedChange={(checked) => {
                            field.onChange(
                              checked ? [...selected, type] : selected.filter((current) => current !== type),
                            )
                          }}
                        />
                        {PROPERTY_TYPE_LABELS[type]}
                      </label>
                    )
                  })}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="minRoi"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Minimum ROI (%)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step={1}
                    aria-required="true"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(event) => field.onChange(event.target.valueAsNumber)}
                  />
                </FormControl>
                <FormDescription>Between 0 and 100.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="maxPrice"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maximum price</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={100}
                    aria-required="true"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isNaN(field.value) ? "" : field.value}
                    onChange={(event) => field.onChange(event.target.valueAsNumber)}
                  />
                </FormControl>
                <FormDescription>0 or more.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* The "at least one channel" rule is reported on notifyByEmail. */}
        <FormField
          control={form.control}
          name="notifyByEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel id="alert-channels-label">Notification channels</FormLabel>
              <FormControl>
                <div role="group" aria-labelledby="alert-channels-label" className="grid gap-3">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      name={field.name}
                      ref={field.ref}
                      checked={field.value}
                      onBlur={field.onBlur}
                      onChange={(event) => field.onChange(event.target.checked)}
                      className={checkboxClassName}
                    />
                    Email notifications
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      {...form.register("notifyByWallet", { deps: ["notifyByEmail"] })}
                      className={checkboxClassName}
                    />
                    Wallet push alerts
                  </label>
                </div>
              </FormControl>
              <FormDescription>Choose at least one.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="frequency"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery frequency</FormLabel>
              <FormControl>
                <select
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive"
                  {...field}
                >
                  <option value="instant">Instant</option>
                  <option value="daily">Daily digest</option>
                  <option value="weekly">Weekly summary</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit">Save alert</Button>
      </form>
    </Form>
  )
}
