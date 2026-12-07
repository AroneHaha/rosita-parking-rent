"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TextField } from "@/components/text-field";
import {
  amountPaid,
  ARRANGEMENT_LABELS,
  balance,
  daysLeft,
  formatDate,
  formatDateTime,
  formatPeso,
  fullName,
  initialPayments,
  lastPayment,
  MAX_LENGTHS,
  PLAN_DAYS,
  PLAN_LABELS,
  RENEWAL_LABELS,
  renewalStatus,
  rentalSummary,
  SPACE_CAPACITY,
  spaceLabel,
  usedUnits,
  validateDetails,
  validateRental,
  VEHICLE_LABELS,
  type DetailErrors,
  type RentalErrors,
  type RentalValues,
  type Tenant,
  type TenantDetails,
} from "@/lib/tenants";
import { NewTenantForm } from "./new-tenant-form";
import { PaymentChecklist } from "./payment-checklist";
import { ClockIcon, WarningIcon } from "./renewal-icons";
import { PaymentFields, RentalFields, Section as FormSection, type RentalChange } from "./rental-fields";
import { useTenants } from "./tenants-store";

// "delete" is shown to users as Remove.
export type TenantAction = "view" | "edit" | "renew" | "payment" | "delete";
export type DialogState = { kind: "add" } | { kind: TenantAction; tenant: Tenant } | null;

// One daisyUI modal that shows the add form, or a tenant's details, edit form, renew form or remove confirmation.
export function TenantDialog({ state, onChange }: { state: DialogState; onChange: (state: DialogState) => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (state && !dialog.open) dialog.showModal();
    if (!state && dialog.open) dialog.close();
  }, [state]);

  const close = () => onChange(null);

  return (
    <dialog ref={ref} onClose={close} className="modal modal-bottom sm:modal-middle" aria-labelledby="tenant-dialog-title">
      <div className={`modal-box ${state?.kind === "delete" ? "max-w-sm" : state?.kind === "add" || state?.kind === "payment" ? "max-w-3xl" : "max-w-2xl"}`}>
        {state?.kind === "add" && <NewTenantForm onClose={close} />}
        {state?.kind === "view" && <Details tenant={state.tenant} onClose={close} onOpen={(kind) => onChange({ kind, tenant: state.tenant })} />}
        {state?.kind === "edit" && <EditForm key={state.tenant.id} tenant={state.tenant} onClose={close} />}
        {state?.kind === "renew" && <RenewForm key={state.tenant.id} tenant={state.tenant} onClose={close} />}
        {state?.kind === "payment" && <PaymentChecklist key={state.tenant.id} tenantId={state.tenant.id} onClose={close} />}
        {state?.kind === "delete" && <DeleteConfirm tenant={state.tenant} onClose={close} />}
      </div>
      {/* No click-outside close on the add, renew and payment forms, so a stray click doesn't throw away what was filled in. Esc and Cancel still close them. */}
      {state?.kind !== "add" && state?.kind !== "renew" && state?.kind !== "payment" && (
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Close">Close</button>
        </form>
      )}
    </dialog>
  );
}

// One fact in the status strip at the top of the details: small label, big value, one line of context.
function Fact({ label, value, note, icon }: { label: string; value: ReactNode; note: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 p-4">
      <dt className="text-xs text-base-content/70">{label}</dt>
      <dd className="flex items-start gap-2 text-lg leading-tight font-semibold">
        {icon}
        {value}
      </dd>
      <dd className="text-xs text-base-content/70">{note}</dd>
    </div>
  );
}

function Details({ tenant, onClose, onOpen }: { tenant: Tenant; onClose: () => void; onOpen: (kind: TenantAction) => void }) {
  const { tenants, today } = useTenants();
  const unpaid = balance(tenant);
  const paid = amountPaid(tenant);
  const last = lastPayment(tenant);
  const totalDays = PLAN_DAYS[tenant.plan];
  const days = today ? daysLeft(tenant.expirationDate, today) : null;
  const status = days !== null ? renewalStatus(days) : null;
  const overdue = status === "expired" && unpaid > 0;
  const dayOfRental = today ? 1 - daysLeft(tenant.startDate, today) : 0; // 1 on the start date
  const elapsed = Math.min(Math.max(dayOfRental, 0), totalDays);
  const used = tenants ? usedUnits(tenant.space, tenants) : null;

  const rentalProgress =
    dayOfRental < 1
      ? `Starts in ${1 - dayOfRental} ${1 - dayOfRental === 1 ? "day" : "days"}`
      : dayOfRental > totalDays
        ? "Rental period ended"
        : `Day ${dayOfRental} of ${totalDays}`;

  return (
    <>
      <h2 id="tenant-dialog-title" className="text-xl font-bold">
        {fullName(tenant)}
      </h2>
      <p className="text-sm text-base-content/70">
        {VEHICLE_LABELS[tenant.vehicleType]}, {tenant.plate}
      </p>

      <dl className="mt-5 grid grid-cols-1 divide-y divide-base-300 rounded-box bg-base-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {days !== null && status && (
          <Fact
            label="Renewal"
            icon={status === "expired" ? <WarningIcon /> : status === "soon" ? <ClockIcon /> : undefined}
            value={status === "expired" ? (overdue ? "Overdue" : "Expired") : days === 0 ? "Expires today" : `${days} ${days === 1 ? "day" : "days"} left`}
            note={
              status === "expired"
                ? `Expired ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ago${overdue ? "" : ", for renewal"}`
                : `${RENEWAL_LABELS[status]}, expires ${formatDate(tenant.expirationDate)}`
            }
          />
        )}
        <Fact
          label="Balance"
          value={unpaid > 0 ? formatPeso(unpaid) : "Fully paid"}
          note={unpaid > 0 ? `${formatPeso(paid)} of ${formatPeso(tenant.fee)} paid` : `${formatPeso(tenant.fee)} paid`}
        />
        <Fact label="Parking space" value={spaceLabel(tenant.space)} note={used !== null ? `${used} of ${SPACE_CAPACITY} units used` : ""} />
      </dl>

      <section className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-sm font-bold">Rental</h3>
          <p className="text-sm">
            {PLAN_LABELS[tenant.plan]} plan, {formatPeso(tenant.fee)}
          </p>
        </div>
        <progress className="progress progress-primary mt-3 h-2.5 w-full" value={elapsed} max={totalDays} aria-label={`Rental period: ${rentalProgress}`} />
        <div className="mt-1 flex justify-between gap-2 text-xs text-base-content/70">
          <span>{formatDate(tenant.startDate)}</span>
          <span className="font-semibold text-base-content">{rentalProgress}</span>
          <span>Expires {formatDate(tenant.expirationDate)}</span>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
        <section>
          <h3 className="mb-1.5 font-bold">Contact</h3>
          <a href={`tel:${tenant.contact.replace(/[^\d+]/g, "")}`} className="link link-hover block">
            {tenant.contact}
          </a>
          <p className="text-base-content/70">{tenant.address}</p>
        </section>
        <section>
          <h3 className="mb-1.5 font-bold">Vehicle</h3>
          <p>{VEHICLE_LABELS[tenant.vehicleType]}</p>
          <p className="text-base-content/70">Plate {tenant.plate}</p>
        </section>
      </div>

      <section className="mt-6 text-sm">
        <h3 className="mb-1.5 font-bold">Payment</h3>
        <p>
          {ARRANGEMENT_LABELS[tenant.arrangement]}. {last ? `Last paid ${formatPeso(last.amount)} by ${last.method} on ${formatDateTime(last.paidAt)}.` : "No payment yet."}
        </p>
      </section>

      <div className="modal-action flex-wrap">
        <button type="button" onClick={onClose} className="btn">
          Close
        </button>
        <button type="button" onClick={() => onOpen("payment")} className="btn">
          Payments
        </button>
        <button type="button" onClick={() => onOpen("renew")} className="btn">
          Renew
        </button>
        <button type="button" onClick={() => onOpen("edit")} className="btn btn-primary">
          Edit
        </button>
      </div>
    </>
  );
}

function EditForm({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const { update, setFlash } = useTenants();
  const [values, setValues] = useState<TenantDetails>({
    firstName: tenant.firstName,
    surname: tenant.surname,
    address: tenant.address,
    contact: tenant.contact,
    plate: tenant.plate,
  });
  const [errors, setErrors] = useState<DetailErrors>({});

  function field(name: keyof TenantDetails) {
    return {
      id: `edit-${name}`,
      value: values[name],
      maxLength: MAX_LENGTHS[name],
      error: errors[name],
      onChange: (e: { target: { value: string } }) => {
        setValues({ ...values, [name]: e.target.value });
        if (errors[name]) setErrors({ ...errors, [name]: undefined });
      },
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateDetails(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) return document.getElementById(`edit-${firstInvalid}`)?.focus();

    // shortcut: saved in memory only; send to the tenants API once it exists.
    update({
      ...tenant,
      firstName: values.firstName.trim(),
      surname: values.surname.trim(),
      address: values.address.trim(),
      contact: values.contact.trim(),
      plate: values.plate.trim().toUpperCase(),
    });
    setFlash("Tenant updated.");
    onClose();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Edit {fullName(tenant)}
      </h2>
      <p className="text-sm text-base-content/70">To move the vehicle to another space, use Parking Spaces.</p>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="off" {...field("firstName")} />
        <TextField label="Surname" autoComplete="off" {...field("surname")} />
        <TextField label="Address" autoComplete="off" className="sm:col-span-2" {...field("address")} />
        <TextField label="Contact number" type="tel" inputMode="tel" autoComplete="off" {...field("contact")} />
        <TextField label="Plate number" autoComplete="off" {...field("plate")} />
      </div>

      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Save changes
        </button>
      </div>
    </form>
  );
}

function RenewForm({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const { update, setFlash } = useTenants();
  const [rental, setRental] = useState<RentalValues>({ plan: tenant.plan, startDate: tenant.expirationDate, arrangement: "", paymentMethod: "", daysPaid: "" });
  const [errors, setErrors] = useState<RentalErrors>({});
  const summary = rentalSummary(rental, tenant.vehicleType, null);
  const owed = balance(tenant);

  const changeRental: RentalChange = (patch, alsoClear = []) => {
    setRental({ ...rental, ...patch });
    const keys = [...Object.keys(patch), ...alsoClear] as (keyof RentalErrors)[];
    if (keys.some((key) => errors[key])) setErrors({ ...errors, ...Object.fromEntries(keys.map((key) => [key, undefined])) });
  };

  // A tenant with an unpaid balance can't be renewed until it's paid.
  if (owed > 0) {
    return (
      <>
        <h2 id="tenant-dialog-title" className="text-lg font-bold">
          Can&apos;t renew yet
        </h2>
        <p className="py-3 text-sm">
          <span className="font-semibold">{fullName(tenant)}</span> still owes {formatPeso(owed)} for the current rental. Collect the balance first, then renew.
        </p>
        <div className="modal-action">
          <button type="button" onClick={onClose} className="btn">
            Close
          </button>
        </div>
      </>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateRental(rental, summary);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) return document.getElementById(`renew-${firstInvalid}`)?.focus();
    const { start, expiration, fee } = summary;
    if (!rental.plan || !start || !expiration || fee === null || !rental.arrangement) return;

    // shortcut: saved in memory only, replacing the old period; the backend must recheck the balance, keep the old period and payments, and save the new period and its payment in one transaction.
    update({
      ...tenant,
      plan: rental.plan,
      startDate: start,
      expirationDate: expiration,
      fee,
      arrangement: rental.arrangement,
      // shortcut: "Admin" until there is a logged-in user to record.
      payments: initialPayments(summary, rental.paymentMethod, new Date().toISOString(), "Admin"),
    });
    setFlash(`${fullName(tenant)} was renewed until ${formatDate(expiration)}.`);
    onClose();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Renew {fullName(tenant)}
      </h2>
      <p className="text-sm text-base-content/70">
        {VEHICLE_LABELS[tenant.vehicleType]}, {tenant.plate}, {spaceLabel(tenant.space)}. Current rental ends {formatDate(tenant.expirationDate)}.
      </p>

      <div className="mt-5 flex flex-col gap-6">
        <FormSection title="New rental">
          <RentalFields idPrefix="renew" values={rental} summary={summary} errors={errors} onChange={changeRental} feeHint="Choose a plan" />
        </FormSection>
        <FormSection title="Payment">
          <PaymentFields idPrefix="renew" values={rental} summary={summary} errors={errors} onChange={changeRental} />
        </FormSection>
      </div>

      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          Renew
        </button>
      </div>
    </form>
  );
}

function DeleteConfirm({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const { remove, setFlash } = useTenants();

  function handleDelete() {
    // shortcut: removed in memory only; the backend must check the Super Admin role, keep payment records and write the audit log.
    remove(tenant.id);
    setFlash(`${fullName(tenant)} was removed.`);
    onClose();
  }

  return (
    <>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Remove tenant?
      </h2>
      <p className="py-3 text-sm">
        <span className="font-semibold">{fullName(tenant)}</span> ({tenant.plate}, {spaceLabel(tenant.space)}) will be removed from the tenants list.
        Their payment records are kept.
      </p>
      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Cancel
        </button>
        <button type="button" onClick={handleDelete} className="btn btn-error">
          Remove tenant
        </button>
      </div>
    </>
  );
}
