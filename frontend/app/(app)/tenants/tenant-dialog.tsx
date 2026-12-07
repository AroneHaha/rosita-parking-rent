"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TextField } from "@/components/text-field";
import {
  ARRANGEMENT_LABELS,
  balance,
  daysLeft,
  formatDate,
  formatPeso,
  fullName,
  MAX_LENGTHS,
  PLAN_LABELS,
  RENEWAL_LABELS,
  renewalStatus,
  spaceLabel,
  validateDetails,
  VEHICLE_LABELS,
  type DetailErrors,
  type Tenant,
  type TenantDetails,
} from "@/lib/tenants";
import { useTenants } from "./tenants-store";

export type DialogState = { kind: "view" | "edit" | "delete"; tenant: Tenant } | null;

// One daisyUI modal that shows the details, edit form or delete confirmation for a tenant.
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
    <dialog ref={ref} onClose={close} className="modal" aria-labelledby="tenant-dialog-title">
      <div className={`modal-box ${state?.kind === "delete" ? "max-w-sm" : "max-w-2xl"}`}>
        {state?.kind === "view" && <Details tenant={state.tenant} onClose={close} onEdit={() => onChange({ kind: "edit", tenant: state.tenant })} />}
        {state?.kind === "edit" && <EditForm key={state.tenant.id} tenant={state.tenant} onClose={close} />}
        {state?.kind === "delete" && <DeleteConfirm tenant={state.tenant} onClose={close} />}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button aria-label="Close">Close</button>
      </form>
    </dialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-bold">{title}</h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Item({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-base-content/70">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Details({ tenant, onClose, onEdit }: { tenant: Tenant; onClose: () => void; onEdit: () => void }) {
  const { today } = useTenants();
  const days = today ? daysLeft(tenant.expirationDate, today) : null;
  const unpaid = balance(tenant);
  const overdue = days !== null && days < 0 && unpaid > 0;

  return (
    <>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        {fullName(tenant)}
      </h2>
      <p className="text-sm text-base-content/70">
        {VEHICLE_LABELS[tenant.vehicleType]}, {tenant.plate}
      </p>

      <div className="mt-5 flex flex-col gap-5">
        <Section title="Personal information">
          <Item label="First name" value={tenant.firstName} />
          <Item label="Surname" value={tenant.surname} />
          <Item label="Address" value={tenant.address} />
          <Item label="Contact number" value={tenant.contact} />
        </Section>
        <Section title="Vehicle">
          <Item label="Vehicle type" value={VEHICLE_LABELS[tenant.vehicleType]} />
          <Item label="Plate number" value={tenant.plate} />
          <Item label="Parking space" value={spaceLabel(tenant.space)} />
        </Section>
        <Section title="Rental">
          <Item label="Plan" value={PLAN_LABELS[tenant.plan]} />
          <Item label="Total rental fee" value={formatPeso(tenant.fee)} />
          <Item label="Start date" value={formatDate(tenant.startDate)} />
          <Item label="Expiration date" value={formatDate(tenant.expirationDate)} />
          {days !== null && (
            <Item
              label="Days before renewal"
              value={`${days < 0 ? `Expired ${Math.abs(days)} days ago` : `${days} days left`} (${RENEWAL_LABELS[renewalStatus(days)]})`}
            />
          )}
        </Section>
        <Section title="Payment">
          <Item label="Arrangement" value={ARRANGEMENT_LABELS[tenant.arrangement]} />
          <Item label="Payment method" value={tenant.paymentMethod ?? "No payment yet"} />
          <Item label="Amount paid" value={formatPeso(tenant.amountPaid)} />
          <Item label="Balance" value={unpaid > 0 ? `${formatPeso(unpaid)}${overdue ? " (overdue)" : ""}` : "Fully paid"} />
        </Section>
      </div>

      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Close
        </button>
        <button type="button" onClick={onEdit} className="btn btn-primary">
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

function DeleteConfirm({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const { remove, setFlash } = useTenants();

  function handleDelete() {
    // shortcut: removed in memory only; the backend must check the Super Admin role, keep payment records and write the audit log.
    remove(tenant.id);
    setFlash(`${fullName(tenant)} was deleted.`);
    onClose();
  }

  return (
    <>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Delete tenant?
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
          Delete tenant
        </button>
      </div>
    </>
  );
}
