"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode, type SelectHTMLAttributes } from "react";
import { DatePicker } from "@/components/date-picker";
import { TextField } from "@/components/text-field";
import {
  addDays,
  ARRANGEMENT_LABELS,
  formatDate,
  formatPeso,
  fullName,
  MAX_LENGTHS,
  PAYMENT_METHODS,
  PLAN_DAYS,
  PLAN_LABELS,
  RATES,
  SPACE_CAPACITY,
  SPACE_COUNT,
  spaceLabel,
  UNITS,
  usedUnits,
  validateDetails,
  VEHICLE_LABELS,
  type Arrangement,
  type DetailErrors,
  type Plan,
  type TenantDetails,
  type VehicleType,
} from "@/lib/tenants";
import { useTenants } from "../tenants-store";

type Errors = DetailErrors & Partial<Record<"vehicleType" | "space" | "plan" | "startDate" | "arrangement" | "paymentMethod" | "firstPayment", string>>;

const ARRANGEMENT_HINTS: Record<Arrangement, string> = {
  upfront: "Pays the full fee now.",
  daily: "Pays a part each day until the fee is covered.",
  later: "Pays the full fee later, for example on the last day.",
};

const SPACES = Array.from({ length: SPACE_COUNT }, (_, i) => i + 1);

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card card-border border-base-300 bg-base-100">
      <div className="card-body gap-4 p-5 sm:p-6">
        <h2 className="card-title text-base">{title}</h2>
        {children}
      </div>
    </section>
  );
}

function SelectField({ id, label, error, hint, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; error?: string; hint?: string }) {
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

export function NewTenantForm() {
  const { tenants, today, add, setFlash } = useTenants();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [details, setDetails] = useState<TenantDetails>({ firstName: "", surname: "", address: "", contact: "", plate: "" });
  const [vehicleType, setVehicleType] = useState<VehicleType | "">("");
  const [space, setSpace] = useState<number | "">("");
  const [plan, setPlan] = useState<Plan | "">("");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [arrangement, setArrangement] = useState<Arrangement | "">("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [firstPayment, setFirstPayment] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const start = startDate ?? today;
  const fee = vehicleType && plan ? RATES[vehicleType][plan] : null;
  const expiration = start && plan ? addDays(start, PLAN_DAYS[plan]) : null;
  const payNow = arrangement === "upfront" ? (fee ?? 0) : arrangement === "daily" ? Number(firstPayment) || 0 : 0;
  const used = space && tenants ? usedUnits(space, tenants) : 0;

  function clearError(name: keyof Errors) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  function detail(name: keyof TenantDetails) {
    return {
      id: `new-${name}`,
      value: details[name],
      maxLength: MAX_LENGTHS[name],
      error: errors[name],
      onChange: (e: { target: { value: string } }) => {
        setDetails({ ...details, [name]: e.target.value });
        clearError(name);
      },
    };
  }

  function validate(): Errors {
    const found: Errors = validateDetails(details);
    if (!vehicleType) found.vehicleType = "Choose the vehicle type.";
    if (!space) found.space = "Choose a parking space.";
    else if (vehicleType && used + UNITS[vehicleType] > SPACE_CAPACITY) found.space = `${spaceLabel(space)} doesn't have room for a ${VEHICLE_LABELS[vehicleType]} vehicle.`;
    if (!plan) found.plan = "Choose a rental plan.";
    if (!start) found.startDate = "Pick the start date.";
    if (!arrangement) found.arrangement = "Choose how the tenant will pay.";
    if (arrangement === "daily" && firstPayment.trim()) {
      const amount = Number(firstPayment);
      if (!Number.isFinite(amount) || amount <= 0 || (fee !== null && amount > fee)) {
        found.firstPayment = fee ? `Enter an amount from ₱1 to ${formatPeso(fee)}.` : "Enter an amount greater than ₱0.";
      }
    }
    if (payNow > 0 && !paymentMethod) found.paymentMethod = "Choose the payment method.";
    return found;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    const firstInvalid = Object.keys(found).find((key) => found[key as keyof Errors]);
    if (firstInvalid) {
      document.getElementById(`new-${firstInvalid}`)?.focus();
      return;
    }
    if (!vehicleType || !space || !plan || !start || !expiration || fee === null || !arrangement) return;

    // shortcut: saved in memory only; the backend must recheck capacity, recalculate the fee and save the payment in one transaction.
    const tenant = {
      firstName: details.firstName.trim(),
      surname: details.surname.trim(),
      address: details.address.trim(),
      contact: details.contact.trim(),
      plate: details.plate.trim().toUpperCase(),
      vehicleType,
      space,
      plan,
      startDate: start,
      expirationDate: expiration,
      fee,
      arrangement,
      amountPaid: payNow,
      paymentMethod: payNow > 0 ? paymentMethod : null,
    };
    add(tenant);
    setFlash(`${fullName(tenant)} was added.`);
    startTransition(() => router.push("/tenants"));
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
      <Card title="Personal information">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="First name" autoComplete="off" {...detail("firstName")} />
          <TextField label="Surname" autoComplete="off" {...detail("surname")} />
          <TextField label="Address" autoComplete="off" className="sm:col-span-2" {...detail("address")} />
          <TextField label="Contact number" type="tel" inputMode="tel" autoComplete="off" {...detail("contact")} />
        </div>
      </Card>

      <Card title="Vehicle and parking space">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            id="new-vehicleType"
            label="Vehicle type"
            value={vehicleType}
            error={errors.vehicleType}
            onChange={(e) => {
              setVehicleType(e.target.value as VehicleType | "");
              clearError("vehicleType");
              clearError("space");
            }}
          >
            <option value="" disabled>
              Choose type
            </option>
            {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((v) => (
              <option key={v} value={v}>
                {VEHICLE_LABELS[v]}
              </option>
            ))}
          </SelectField>
          <TextField label="Plate number" autoComplete="off" {...detail("plate")} />
          <div className="sm:col-span-2">
            <SelectField
              id="new-space"
              label="Parking space"
              value={space}
              error={errors.space}
              hint={
                space && vehicleType
                  ? `After this vehicle: ${used + UNITS[vehicleType]} of ${SPACE_CAPACITY} units used.`
                  : "Each space holds 4 units. A 2-wheeled uses 1, a 3-wheeled uses 2, a 4-wheeled uses all 4."
              }
              onChange={(e) => {
                setSpace(e.target.value ? Number(e.target.value) : "");
                clearError("space");
              }}
            >
              <option value="" disabled>
                Choose a space
              </option>
              {SPACES.map((s) => {
                const taken = tenants ? usedUnits(s, tenants) : 0;
                const noRoom = vehicleType ? taken + UNITS[vehicleType] > SPACE_CAPACITY : taken >= SPACE_CAPACITY;
                return (
                  <option key={s} value={s} disabled={noRoom}>
                    {spaceLabel(s)} ({taken} of {SPACE_CAPACITY} units used{noRoom ? ", no room" : ""})
                  </option>
                );
              })}
            </SelectField>
          </div>
        </div>
      </Card>

      <Card title="Rental">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            id="new-plan"
            label="Rental plan"
            value={plan}
            error={errors.plan}
            onChange={(e) => {
              setPlan(e.target.value as Plan | "");
              clearError("plan");
            }}
          >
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
            <label htmlFor="new-startDate" className="text-sm font-semibold">
              Start date
            </label>
            <DatePicker
              id="new-startDate"
              value={start}
              error={errors.startDate}
              onChange={(value) => {
                setStartDate(value);
                clearError("startDate");
              }}
            />
            {errors.startDate && (
              <p id="new-startDate-error" className="text-sm text-error">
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
            <dd className="text-base font-semibold">{fee !== null ? formatPeso(fee) : "Choose vehicle type and plan"}</dd>
          </div>
        </dl>
      </Card>

      <Card title="Payment">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">How will the tenant pay?</legend>
          <div className="flex flex-col gap-2">
            {(Object.keys(ARRANGEMENT_LABELS) as Arrangement[]).map((a, i) => (
              <label key={a} className={`flex cursor-pointer items-start gap-3 rounded-box border p-3 ${arrangement === a ? "border-primary" : "border-base-300"}`}>
                <input
                  id={i === 0 ? "new-arrangement" : undefined}
                  type="radio"
                  name="arrangement"
                  value={a}
                  checked={arrangement === a}
                  onChange={() => {
                    setArrangement(a);
                    clearError("arrangement");
                    clearError("paymentMethod");
                  }}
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
                id="new-firstPayment"
                label="Paid today (optional)"
                type="number"
                inputMode="decimal"
                min={1}
                max={fee ?? undefined}
                value={firstPayment}
                error={errors.firstPayment}
                onChange={(e) => {
                  setFirstPayment(e.target.value);
                  clearError("firstPayment");
                }}
              />
            )}
            <SelectField
              id="new-paymentMethod"
              label="Payment method"
              value={paymentMethod}
              error={errors.paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value);
                clearError("paymentMethod");
              }}
            >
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
      </Card>

      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/tenants" className="btn">
          Cancel
        </Link>
        <button type="submit" disabled={isPending} className="btn btn-primary disabled:bg-primary disabled:text-primary-content">
          {isPending && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
          Add tenant
        </button>
      </div>
    </form>
  );
}
