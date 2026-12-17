"use client"

import React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { z } from "zod"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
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
import { profileSettingsSchema, type ProfileSettingsFormValues } from "@/lib/formSchemas"
import { BLOCKCHAIN_NETWORKS } from "@/types/property"
import { FormErrorSummary, type FormErrorSummaryField } from "./FormErrorSummary"

interface ProfileSettingsFormProps {
  initialValues?: ProfileSettingsFormValues
  onSubmit: (values: ProfileSettingsFormValues) => void
}

const defaultValues: ProfileSettingsFormValues = {
  displayName: "",
  email: "",
  phoneNumber: "",
  preferredNetwork: "ethereum",
  receiveNewsletter: false,
}

/** What the inputs hold before Zod applies defaults (phoneNumber may be unset). */
type ProfileSettingsFormInput = z.input<typeof profileSettingsSchema>

const SUMMARY_FIELDS: ReadonlyArray<FormErrorSummaryField<ProfileSettingsFormInput>> = [
  { name: "displayName", label: "Display name" },
  { name: "email", label: "Email address" },
  { name: "phoneNumber", label: "Phone number" },
  { name: "preferredNetwork", label: "Preferred network" },
  { name: "receiveNewsletter", label: "Receive product updates" },
]

/**
 * Issue #1615 — each control is bound through `FormField`, so its error is
 * shown next to it, linked with `aria-describedby` and flagged with
 * `aria-invalid`. A failed submit also focuses an error summary.
 */
export function ProfileSettingsForm({ initialValues = defaultValues, onSubmit }: ProfileSettingsFormProps) {
  const form = useForm<ProfileSettingsFormInput, unknown, ProfileSettingsFormValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: initialValues,
    mode: "onBlur",
    // The error summary takes focus instead of the first field.
    shouldFocusError: false,
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="profile-settings-title"
        className="space-y-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900"
      >
        <div>
          <h2 id="profile-settings-title" className="text-xl font-semibold text-gray-900 dark:text-white">Profile Settings</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Keep your profile information up to date for wallet-backed account access.</p>
        </div>

        <FormErrorSummary fields={SUMMARY_FIELDS} />

        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input autoComplete="name" aria-required="true" {...field} />
              </FormControl>
              <FormDescription>2 to 50 characters.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" aria-required="true" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phoneNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone number</FormLabel>
              <FormControl>
                <Input type="tel" autoComplete="tel" {...field} value={field.value ?? ""} />
              </FormControl>
              <FormDescription>Optional. Include country code if applicable.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="preferredNetwork"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Preferred network</FormLabel>
              <FormControl>
                <select
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive"
                  {...field}
                >
                  {BLOCKCHAIN_NETWORKS.map((chain) => (
                    <option key={chain} value={chain}>{chain}</option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="receiveNewsletter"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Receive product updates</FormLabel>
              <FormControl>
                <Switch
                  ref={field.ref}
                  name={field.name}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                />
              </FormControl>
              <FormDescription>Enable email notifications for new property drops and platform announcements.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit">Save profile</Button>
      </form>
    </Form>
  )
}
