"use client";

import { useState, type FormEvent } from "react";
import { TextField } from "@/components/text-field";
import {
  fullName,
  initialPayments,
  MAX_LENGTHS,
  rentalSummary,
  SPACE_CAPACITY,
  SPACE_COUNT,
  spaceLabel,
  UNITS,
  usedUnits,
  validateDetails,
  validateRental,
  VEHICLE_LABELS,
  type DetailErrors,
  type RentalErrors,
  type RentalValues,
  type TenantDetails,
  type VehicleType,
} from "@/lib/tenants";
import { PaymentFields, RentalFields, Section, SelectField, type RentalChange } from "./rental-fields";
import { useTenants } from "./tenants-store";

type Errors = DetailErrors & RentalErrors & Partial<Record<"vehicleType" | "space", string>>;

const SPACES = Array.from({ length: SPACE_COUNT }, (_, i) => i + 1);

// Shown inside TenantDialog; each open mounts it fresh, so the form starts empty.
export function NewTenantForm({ onClose }: { onClose: () => void }) {
  const { tenants, today, add, setFlash } = useTenants();
  const [details, setDetails] = useState<TenantDetails>({ firstName: "", surname: "", address: "", contact: "", plate: "" });
  const [vehicleType, setVehicleType] = useState<VehicleType | "">("");
  const [space, setSpace] = useState<number | "">("");
  const [rental, setRental] = useState<RentalValues>({ plan: "", startDate: null, arrangement: "", paymentMethod: "", daysPaid: "" });
  const [errors, setErrors] = useState<Errors>({});

  const summary = rentalSummary(rental, vehicleType, today);
  const { start, fee, expiration } = summary;
  const used = space && tenants ? usedUnits(space, tenants) : 0;

  function clearError(name: keyof Errors) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  const changeRental: RentalChange = (patch, alsoClear = []) => {
    setRental({ ...rental, ...patch });
    const keys = [...Object.keys(patch), ...alsoClear] as (keyof Errors)[];
    if (keys.some((key) => errors[key])) setErrors({ ...errors, ...Object.fromEntries(keys.map((key) => [key, undefined])) });
  };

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
    Object.assign(found, validateRental(rental, summary));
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
    if (!vehicleType || !space || !rental.plan || !start || !expiration || fee === null || !rental.arrangement) return;

    // shortcut: saved in memory only; the backend must recheck capacity, recalculate the fee and save the payment in one transaction.
    const tenant = {
      firstName: details.firstName.trim(),
      surname: details.surname.trim(),
      address: details.address.trim(),
      contact: details.contact.trim(),
      plate: details.plate.trim().toUpperCase(),
      vehicleType,
      space,
      plan: rental.plan,
      startDate: start,
      expirationDate: expiration,
      fee,
      arrangement: rental.arrangement,
      // shortcut: "Admin" until there is a logged-in user to record.
      payments: initialPayments(summary, rental.paymentMethod, new Date().toISOString(), "Admin"),
    };
    add(tenant);
    setFlash(`${fullName(tenant)} was added.`);
    onClose();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Add tenant
      </h2>
      <p className="text-sm text-base-content/70">The rental fee and expiration date fill in from the vehicle type and plan.</p>

      <div className="mt-5 flex flex-col gap-6">
        <Section title="Personal information">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField label="First name" autoComplete="off" {...detail("firstName")} />
            <TextField label="Surname" autoComplete="off" {...detail("surname")} />
            <TextField label="Address" autoComplete="off" className="sm:col-span-2" {...detail("address")} />
            <TextField label="Contact number" type="tel" inputMode="tel" autoComplete="off" {...detail("contact")} />
          </div>
        </Section>

        <Section title="Vehicle and parking space">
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
        </Section>

        <Section title="Rental">
          <RentalFields idPrefix="new" values={rental} summary={summary} errors={errors} onChange={changeRental} feeHint="Choose vehicle type and plan" />
        </Section>

        <Section title="Payment">
          <PaymentFields idPrefix="new" values={rental} summary={summary} errors={errors} onChange={changeRental} />
        </Section>
      </div>

      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Add tenant
        </button>
      </div>
    </form>
  );
}
