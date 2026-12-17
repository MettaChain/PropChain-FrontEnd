"use client"

import React, { useEffect, useId, useRef } from "react"
import { useFormContext, type FieldError, type FieldValues, type Path } from "react-hook-form"
import { cn } from "@/lib/utils"

export interface FormErrorSummaryField<T extends FieldValues> {
  name: Path<T>
  /** The visible label of the field, so each entry says where the problem is. */
  label: string
}

export interface FormErrorSummaryProps<T extends FieldValues> {
  /** Fields to summarise, in the order they appear in the form. */
  fields: ReadonlyArray<FormErrorSummaryField<T>>
  className?: string
}

function getFieldError(errors: Record<string, unknown>, name: string): FieldError | undefined {
  const value = name.split(".").reduce<unknown>(
    (current, key) => (current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined),
    errors,
  )
  return value && typeof value === "object" && "message" in value ? (value as FieldError) : undefined
}

/**
 * Accessible summary of a form's validation errors (issue #1615).
 *
 * Appears after a failed submit, receives focus so keyboard and screen-reader
 * users land on it, names the problem count, and links every error to its
 * field. Inline `FormMessage`s still describe each field on its own.
 *
 * Use with `useForm({ shouldFocusError: false })` so focus goes here first.
 */
export function FormErrorSummary<T extends FieldValues>({ fields, className }: FormErrorSummaryProps<T>) {
  const {
    formState: { errors, submitCount },
    setFocus,
  } = useFormContext<T>()
  const containerRef = useRef<HTMLDivElement>(null)
  const lastFocusedSubmit = useRef(0)
  const titleId = useId()

  const items = fields.flatMap((field) => {
    const message = getFieldError(errors as Record<string, unknown>, field.name)?.message
    return message ? [{ ...field, message: String(message) }] : []
  })
  const hasErrors = items.length > 0

  // Move focus here once per failed submit, never while the user is typing.
  useEffect(() => {
    if (submitCount > lastFocusedSubmit.current && hasErrors) {
      lastFocusedSubmit.current = submitCount
      containerRef.current?.focus()
    }
  }, [submitCount, hasErrors])

  if (submitCount === 0 || !hasErrors) return null

  const title =
    items.length === 1 ? "There is 1 problem with this form" : `There are ${items.length} problems with this form`

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      data-testid="form-error-summary"
      className={cn(
        "rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 outline-none focus-visible:ring-2 focus-visible:ring-red-500",
        "dark:border-red-800 dark:bg-red-950/40 dark:text-red-100",
        className,
      )}
    >
      <h3 id={titleId} className="font-semibold">
        {title}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
        {items.map((item) => (
          <li key={item.name}>
            <button
              type="button"
              onClick={() => setFocus(item.name, { shouldSelect: true })}
              className="text-left underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-sm"
            >
              {item.label}: {item.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
