"use client";

import { useState } from "react";
import { TextField } from "@/components/text-field";
import {
  amountPaid,
  balance,
  dayAmounts,
  dayDate,
  formatDate,
  formatDateTime,
  formatDays,
  formatPeso,
  fullName,
  MAX_REASON,
  paidDays,
  PAYMENT_METHODS,
  PLAN_LABELS,
  recordPayment,
  sumPesos,
  voidPayment,
  type Payment,
} from "@/lib/tenants";
import { SelectField } from "./rental-fields";
import { useTenants } from "./tenants-store";

// shortcut: "Admin" until there is a logged-in user to record.
const RECORDED_BY = "Admin";

function monthShort(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-PH", { month: "short", timeZone: "UTC" });
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

// Daily Payment Checklist (docs/business/modules/tenants/tenants-list.md §4.5): a small calendar with one square per rental day.
// Select unpaid days to record one payment for them; select a paid day to see its payment or mark it unpaid.
// Reads the tenant from the store by id, so it shows the latest payments after each change.
export function PaymentChecklist({ tenantId, onClose }: { tenantId: number; onClose: () => void }) {
  const { tenants, today, update } = useTenants();
  const tenant = tenants?.find((t) => t.id === tenantId);
  const [selected, setSelected] = useState<number[]>([]);
  const [method, setMethod] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [showAllHistory, setShowAllHistory] = useState(false);

  if (!tenant || !today) {
    return (
      <>
        <h2 id="tenant-dialog-title" className="text-lg font-bold">
          Tenant not found
        </h2>
        <p className="py-3 text-sm">This tenant is no longer in the tenants list.</p>
        <div className="modal-action">
          <button type="button" onClick={onClose} className="btn">
            Close
          </button>
        </div>
      </>
    );
  }

  const shares = dayAmounts(tenant.fee, tenant.plan);
  const days = shares.map((_, i) => i + 1);
  const paid = paidDays(tenant);
  const paymentFor = new Map<number, Payment>();
  for (const p of tenant.payments) if (!p.voided) for (const d of p.days) paymentFor.set(d, p);
  const unpaid = days.filter((d) => !paid.has(d));
  const dueByToday = unpaid.filter((d) => dayDate(tenant.startDate, d) <= today);
  const selectedTotal = sumPesos(selected.map((d) => shares[d - 1]));
  const viewing = tenant.payments.find((p) => p.id === viewingId && !p.voided) ?? null;

  function select(next: number[]) {
    setSelected([...next].sort((a, b) => a - b));
    setViewingId(null);
    setVoiding(false);
    setError("");
    setStatus("");
  }

  function handleDay(day: number) {
    const payment = paymentFor.get(day);
    if (payment) {
      setSelected([]);
      setViewingId(payment.id === viewingId ? null : payment.id);
      setVoiding(false);
      setReason("");
      setReasonError("");
      setError("");
      setStatus("");
      return;
    }
    select(selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day]);
  }

  function handleRecord() {
    if (!tenant) return;
    const result = recordPayment(tenant, selected, method, new Date().toISOString(), RECORDED_BY);
    if (typeof result === "string") return setError(result);
    // shortcut: saved in memory only; the backend must lock the rental, recheck the days are unpaid and save the payment in one transaction.
    update(result);
    setStatus(`Recorded ${formatPeso(selectedTotal)} for ${formatDays(selected)}.`);
    setSelected([]);
    setError("");
  }

  function handleMarkUnpaid() {
    if (!tenant || !viewing) return;
    const result = voidPayment(tenant, viewing.id, reason, new Date().toISOString());
    if (typeof result === "string") return setReasonError(result);
    // shortcut: saved in memory only; the backend must keep the payment, mark it voided and write the correction to the audit log.
    update(result);
    setStatus(`${formatDays(viewing.days)} marked unpaid. The payment stays in the history.`);
    setViewingId(null);
    setVoiding(false);
    setReason("");
    setReasonError("");
  }

  const lastDay = dayDate(tenant.startDate, days.length);
  const leadingBlanks = new Date(`${tenant.startDate}T00:00:00Z`).getUTCDay(); // so each day sits under its weekday
  const evenSplit = shares[0] === shares[shares.length - 1];
  const history = [...tenant.payments].reverse();
  const shownHistory = showAllHistory ? history : history.slice(0, 3);

  return (
    <>
      <h2 id="tenant-dialog-title" className="text-lg font-bold">
        Payments for {fullName(tenant)}
      </h2>
      <p className="text-sm text-base-content/70">
        {PLAN_LABELS[tenant.plan]} plan, {days.length === 1 ? formatDate(tenant.startDate) : `${formatDate(tenant.startDate)} to ${formatDate(lastDay)}`}.{" "}
        {evenSplit ? `${formatPeso(shares[0])} a day.` : `${formatPeso(shares[0])} a day, last day ${formatPeso(shares[shares.length - 1])}.`}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div>
          <div role="group" aria-label="Daily checklist" className="grid w-full grid-cols-7 gap-1 sm:w-72">
            {WEEKDAYS.map((d) => (
              <span key={d} aria-hidden="true" className="pb-1 text-center text-xs text-base-content/70">
                {d.slice(0, 2)}
              </span>
            ))}
            {Array.from({ length: leadingBlanks }, (_, i) => (
              <span key={`blank-${i}`} aria-hidden="true" />
            ))}
            {days.map((day) => {
              const date = dayDate(tenant.startDate, day);
              const dayOfMonth = Number(date.slice(8));
              const isPaid = paid.has(day);
              const isSelected = selected.includes(day);
              const isViewing = viewing?.days.includes(day) ?? false;
              const isToday = date === today;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDay(day)}
                  aria-pressed={isPaid ? undefined : isSelected}
                  aria-label={`Day ${day} of ${days.length}, ${formatDate(date)}${isToday ? ", today" : ""}, ${formatPeso(shares[day - 1])}, ${isPaid ? "paid" : "unpaid"}`}
                  title={`Day ${day}, ${formatDate(date)}, ${formatPeso(shares[day - 1])}, ${isPaid ? "paid" : "unpaid"}`}
                  className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-md border text-sm leading-none ${
                    isSelected
                      ? "border-primary bg-primary text-primary-content"
                      : isPaid
                        ? "border-base-300 bg-base-200"
                        : "border-base-300 bg-base-100 hover:border-base-content/50"
                  } ${isViewing ? "outline-2 -outline-offset-2 outline-base-content" : ""}`}
                >
                  {(day === 1 || dayOfMonth === 1) && <span className="mb-0.5 text-[10px] text-current opacity-70">{monthShort(date)}</span>}
                  <span className={isToday ? "font-bold underline underline-offset-2" : ""}>{dayOfMonth}</span>
                  {isPaid && <CheckIcon className="absolute right-1 bottom-1" />}
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
            <span className="flex items-center gap-1.5">
              <span className="relative size-3.5 rounded-sm border border-base-300 bg-base-200" aria-hidden="true" />
              Paid (✓)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3.5 rounded-sm border border-base-300 bg-base-100" aria-hidden="true" />
              Unpaid
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3.5 rounded-sm bg-primary" aria-hidden="true" />
              Selected
            </span>
            <span className="font-bold underline underline-offset-2">Today</span>
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <dl className="grid grid-cols-3 gap-3 rounded-box bg-base-200 p-3 text-sm">
            <div>
              <dt className="text-base-content/70">Paid</dt>
              <dd className="font-semibold">{formatPeso(amountPaid(tenant))}</dd>
            </div>
            <div>
              <dt className="text-base-content/70">Balance</dt>
              <dd className="font-semibold">{formatPeso(balance(tenant))}</dd>
            </div>
            <div>
              <dt className="text-base-content/70">Days paid</dt>
              <dd className="font-semibold">
                {paid.size} of {days.length}
              </dd>
            </div>
          </dl>

          <div className="text-sm">
            <p className="text-base-content/70">
              {unpaid.length === 0 ? "Every day is paid. Select a day to see its payment." : "Select unpaid days to record a payment, or a paid day to see it."}
            </p>
            {unpaid.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {dueByToday.length > 0 && dueByToday.length < unpaid.length && (
                  <button type="button" onClick={() => select(dueByToday)} className="btn btn-sm">
                    Select unpaid up to today
                  </button>
                )}
                <button type="button" onClick={() => select(unpaid)} className="btn btn-sm">
                  Select all unpaid
                </button>
                {selected.length > 0 && (
                  <button type="button" onClick={() => select([])} className="btn btn-sm">
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {status && (
            <p role="status" className="text-sm font-medium">
              {status}
            </p>
          )}
        </div>
      </div>

      {/* Full-width row under the calendar, so the right column stays short. */}
      {selected.length > 0 && (
        <div className="mt-5 flex flex-col gap-3 rounded-box border border-base-300 p-4 sm:flex-row sm:items-end">
          <div className="text-sm sm:mr-auto sm:self-center">
            <p className="font-semibold">{formatDays(selected)}</p>
            <p className="text-base-content/70">{formatPeso(selectedTotal)} to collect</p>
          </div>
          <div className="sm:w-52">
            <SelectField
              id="payment-method"
              label="Payment method"
              value={method}
              error={error && !method ? error : undefined}
              onChange={(e) => {
                setMethod(e.target.value);
                setError("");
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
          <button type="button" onClick={handleRecord} className="btn btn-primary">
            Record {formatPeso(selectedTotal)}
          </button>
        </div>
      )}
      {selected.length > 0 && error && method && <p className="mt-2 text-sm text-error">{error}</p>}

      {viewing && (
        <div className="mt-5 rounded-box border border-base-300 p-4 text-sm">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold">Payment for {formatDays(viewing.days)}</h3>
            <button type="button" onClick={() => setViewingId(null)} className="btn btn-xs">
              Hide
            </button>
          </div>
          <p className="mt-1">
            {formatPeso(viewing.amount)} by {viewing.method}
          </p>
          <p className="text-base-content/70">
            {formatDateTime(viewing.paidAt)}, recorded by {viewing.recordedBy}
          </p>
          {viewing.days.length > 1 && <p className="mt-2 text-base-content/70">The outlined days are all part of this payment.</p>}
          {voiding ? (
            <div className="mt-4 flex flex-col gap-3">
              <p>
                This marks {formatDays(viewing.days).toLowerCase()} unpaid by voiding the whole {formatPeso(viewing.amount)} payment. The payment stays in the history with your reason.
              </p>
              <TextField
                id="void-reason"
                label="Reason for the correction"
                autoComplete="off"
                maxLength={MAX_REASON}
                value={reason}
                error={reasonError}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonError("");
                }}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setVoiding(false)} className="btn btn-sm">
                  Keep as paid
                </button>
                <button type="button" onClick={handleMarkUnpaid} className="btn btn-error btn-sm">
                  Mark unpaid
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setVoiding(true)} className="btn btn-sm mt-3">
              Mark as unpaid
            </button>
          )}
        </div>
      )}

      <section className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-bold">Payment history</h3>
          {history.length > 3 && (
            <button type="button" onClick={() => setShowAllHistory(!showAllHistory)} className="btn btn-link btn-sm px-0">
              {showAllHistory ? "Show latest 3" : `Show all ${history.length}`}
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-base-content/70">No payments recorded yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-base-300 rounded-box border border-base-300 text-sm">
            {shownHistory.map((p) => (
              <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                <p>
                  <span className={`font-medium ${p.voided ? "line-through" : ""}`}>
                    {formatPeso(p.amount)}, {p.method}
                  </span>
                  <span className="text-base-content/70"> for {formatDays(p.days).toLowerCase()}</span>
                </p>
                <p className="text-base-content/70">
                  {formatDateTime(p.paidAt)}, {p.recordedBy}
                </p>
                {p.voided && (
                  <p className="w-full text-base-content/70">
                    Marked unpaid on {formatDateTime(p.voided.at)}: {p.voided.reason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="modal-action">
        <button type="button" onClick={onClose} className="btn">
          Close
        </button>
      </div>
    </>
  );
}
