"use client";

import type { ReactNode, SelectHTMLAttributes } from "react";
import { DatePicker } from "@/components/date-picker";
import { TextField } from "@/components/text-field";
import {
  ARRANGEMENT_LABELS,
  formatDate,
  formatPeso,
  PAYMENT_METHODS,
  PLAN_DAYS,
  PLAN_LABELS,
  type Arrangement,
  type Plan,
  type RentalErrors,
  type RentalSummary,
  type RentalValues,
} from "@/lib/tenants";

// Form pieces shared by the add tenant and renew forms.

const ARRANGEMENT_HINTS: Record<Arrangement, string> = {
  upfront: "Pays the full fee now.",
  daily: "Pays a part each day until the fee is covered.",
  later: "Pays the full fee later, for example on the last day.",
};

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h3 className="text-sm font-bold">{title}</h3>
      {children}
    </section>
  );
}

export function SelectField({ id, label, error, hint, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; error?: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`select w-full ${error ? "select-error" : ""}`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-base-content/70">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

// Changing a value clears that field's error; alsoClear clears others that depend on it.
export type RentalChange = (patch: Partial<RentalValues>, alsoClear?: (keyof RentalErrors)[]) => void;

type FieldsProps = { idPrefix: string; values: RentalValues; summary: RentalSummary; errors: RentalErrors; onChange: RentalChange };

// Field ids are `${idPrefix}-${key}`, so the form can focus the first field with an error.
export function RentalFields({ idPrefix, values, summary, errors, onChange, feeHint }: FieldsProps & { feeHint: string }) {
  const { start, fee, expiration } = summary;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField id={`${idPrefix}-plan`} label="Rental plan" value={values.plan} error={errors.plan} onChange={(e) => onChange({ plan: e.target.value as Plan | "" })}>
          <option value="" disabled>
            Choose a plan
          </option>
          {(Object.keys(PLAN_LABELS) as Plan[]).map((p) => (
            <option key={p} value={p}>
              {PLAN_LABELS[p]} ({PLAN_DAYS[p]} {PLAN_DAYS[p] === 1 ? "day" : "days"})
            </option>
          ))}
        </SelectField>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-startDate`} className="text-sm font-semibold">
            Start date
          </label>
          <DatePicker id={`${idPrefix}-startDate`} value={start} error={errors.startDate} onChange={(value) => onChange({ startDate: value })} />
          {errors.startDate && (
            <p id={`${idPrefix}-startDate-error`} className="text-sm text-error">
              {errors.startDate}
            </p>
          )}
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-4 rounded-box bg-base-200 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-base-content/70">Expiration date</dt>
          <dd className="text-base font-semibold">{expiration ? formatDate(expiration) : "Choose a plan"}</dd>
        </div>
        <div>
          <dt className="text-base-content/70">Total rental fee</dt>
          <dd className="text-base font-semibold">{fee !== null ? formatPeso(fee) : feeHint}</dd>
        </div>
      </dl>
    </>
  );
}

export function PaymentFields({ idPrefix, values, summary, errors, onChange }: FieldsProps) {
  const { fee, payNow, perDay } = summary;
  const { arrangement } = values;
  return (
    <>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">How will the tenant pay?</legend>
        <div className="flex flex-col gap-2">
          {(Object.keys(ARRANGEMENT_LABELS) as Arrangement[]).map((a, i) => (
            <label key={a} className={`flex cursor-pointer items-start gap-3 rounded-box border p-3 ${arrangement === a ? "border-primary" : "border-base-300"}`}>
              <input
                id={i === 0 ? `${idPrefix}-arrangement` : undefined}
                type="radio"
                name={`${idPrefix}-arrangement`}
                value={a}
                checked={arrangement === a}
                onChange={() => onChange({ arrangement: a }, ["paymentMethod"])}
                className="radio radio-primary radio-sm mt-0.5"
              />
              <span>
                <span className="block text-sm font-semibold">{ARRANGEMENT_LABELS[a]}</span>
                <span className="block text-sm text-base-content/70">{ARRANGEMENT_HINTS[a]}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.arrangement && <p className="mt-1.5 text-sm text-error">{errors.arrangement}</p>}
      </fieldset>

      {(arrangement === "upfront" || arrangement === "daily") && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {arrangement === "daily" && (
            <TextField
              id={`${idPrefix}-daysPaid`}
              label="Days paid today (optional)"
              type="number"
              inputMode="numeric"
              min={0}
              max={perDay.length || undefined}
              step={1}
              value={values.daysPaid}
              error={errors.daysPaid}
              onChange={(e) => onChange({ daysPaid: e.target.value })}
            />
          )}
          <SelectField id={`${idPrefix}-paymentMethod`} label="Payment method" value={values.paymentMethod} error={errors.paymentMethod} onChange={(e) => onChange({ paymentMethod: e.target.value })}>
            <option value="" disabled>
              Choose method
            </option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </SelectField>
        </div>
      )}

      {arrangement === "daily" && perDay.length > 0 && (
        <p className="text-sm text-base-content/70">
          {perDay.length === 1
            ? `The day costs ${formatPeso(perDay[0])}.`
            : perDay[0] === perDay[perDay.length - 1]
              ? `Each day costs ${formatPeso(perDay[0])}. Days paid now count from the start date; the rest are recorded later in Payment.`
              : `Each day costs ${formatPeso(perDay[0])} (last day ${formatPeso(perDay[perDay.length - 1])}). Days paid now count from the start date; the rest are recorded later in Payment.`}
        </p>
      )}

      {arrangement && fee !== null && (
        <dl className="grid grid-cols-1 gap-4 rounded-box bg-base-200 p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-base-content/70">Paid now</dt>
            <dd className="text-base font-semibold">{formatPeso(payNow)}</dd>
          </div>
          <div>
            <dt className="text-base-content/70">Remaining balance</dt>
            <dd className="text-base font-semibold">{formatPeso(Math.max(fee - payNow, 0))}</dd>
          </div>
        </dl>
      )}
    </>
  );
}
