"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import {
  balance,
  daysLeft,
  filterTenants,
  fullName,
  PLAN_LABELS,
  renewalStatus,
  VEHICLE_LABELS,
  type RenewalStatus,
  type Tenant,
  type VehicleType,
} from "@/lib/tenants";
import { TenantDialog, type DialogState } from "./tenant-dialog";
import { useTenants } from "./tenants-store";

const PAGE_SIZE = 12;

// shortcut: no logged-in user yet, so Delete is always shown; show it only to the Super Admin once roles exist.
const CAN_DELETE = true;

const STATUS_FILTERS: { value: RenewalStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "soon", label: "Renews in 7 days" },
  { value: "expired", label: "For renewal" },
];

const VEHICLE_FILTERS: { value: VehicleType; label: string }[] = (["2", "3", "4"] as VehicleType[]).map((v) => ({ value: v, label: VEHICLE_LABELS[v] }));

// Secondary buttons: solid white with a border so they stand out from the grey page.
const plainButton = "btn btn-sm border-base-300 bg-base-100";

// A labelled row of joined buttons; "All" is always first and the selected one is green.
function FilterGroup<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  const choices = [{ value: null, label: "All" }, ...options];
  return (
    <div className="flex max-w-full flex-col gap-1">
      <span id={`${name}-label`} className="text-xs font-semibold text-base-content/70">
        {label}
      </span>
      <div className="join flex-wrap" role="radiogroup" aria-labelledby={`${name}-label`}>
        {choices.map((choice) => (
          <input
            key={choice.label}
            type="radio"
            name={name}
            aria-label={choice.label}
            checked={value === choice.value}
            onChange={() => onChange(choice.value)}
            className={`${plainButton} join-item checked:border-primary checked:bg-primary checked:text-primary-content`}
          />
        ))}
      </div>
    </div>
  );
}

export function TenantsList() {
  const { tenants, today, flash, setFlash } = useTenants();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<RenewalStatus | null>(null);
  const [vehicle, setVehicle] = useState<VehicleType | null>(null);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(""), 4000);
    return () => clearTimeout(timer);
  }, [flash, setFlash]);

  const hasFilters = Boolean(query.trim() || status || vehicle);

  function clearFilters() {
    setQuery("");
    setStatus(null);
    setVehicle(null);
    setPage(1);
  }

  function openFromMenu(event: MouseEvent<HTMLButtonElement>, kind: "view" | "edit" | "delete", tenant: Tenant) {
    event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
    setDialog({ kind, tenant });
  }

  if (!tenants || !today) {
    return (
      <div className="mt-6 flex flex-1 flex-col gap-3" aria-busy="true" aria-label="Loading tenants">
        <div className="skeleton h-10 w-full max-w-sm" />
        <div className="skeleton min-h-80 w-full flex-1" />
      </div>
    );
  }

  const results = filterTenants(tenants, { query, status, vehicle }, today);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const firstShown = results.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <label className="input w-full xl:max-w-sm">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="opacity-60">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            maxLength={100}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or contact number"
            aria-label="Search tenants by name or contact number"
          />
        </label>

        <div className="flex flex-wrap items-end gap-4">
          <FilterGroup
            name="status"
            label="Renewal status"
            options={STATUS_FILTERS}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <FilterGroup
            name="vehicle"
            label="Vehicle type"
            options={VEHICLE_FILTERS}
            value={vehicle}
            onChange={(value) => {
              setVehicle(value);
              setPage(1);
            }}
          />
          {hasFilters && (
            <button type="button" onClick={clearFilters} className={plainButton}>
              Clear filters
            </button>
          )}
          <Link href="/tenants/new" className="btn btn-primary btn-sm">
            Add tenant
          </Link>
        </div>
      </div>

      <div className="mt-4 min-h-64 flex-1 overflow-auto rounded-box border border-base-300 bg-base-100">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            {tenants.length === 0 ? (
              <>
                <p className="font-semibold">No tenants yet</p>
                <p className="text-sm text-base-content/70">Add a tenant to assign them a parking space.</p>
                <Link href="/tenants/new" className="btn btn-primary btn-sm">
                  Add tenant
                </Link>
              </>
            ) : (
              <>
                <p className="font-semibold">No tenants match your search or filters</p>
                <p className="text-sm text-base-content/70">Check the spelling, or clear the filters to see everyone.</p>
                <button type="button" onClick={clearFilters} className={plainButton}>
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <table className="table table-pin-rows [&_td]:py-2">
            <thead>
              <tr>
                <th>Full name</th>
                <th>Address</th>
                <th>Contact number</th>
                <th>Plate number</th>
                <th>Days before renewal</th>
                <th>Plan</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const menuId = `tenant-menu-${t.id}`;
                return (
                  <tr
                    key={t.id}
                    onDoubleClick={() => setDialog({ kind: "view", tenant: t })}
                    title="Double-click to view details"
                    className="cursor-pointer hover:bg-base-200"
                  >
                    <td className="font-semibold whitespace-nowrap">{fullName(t)}</td>
                    <td className="min-w-48">{t.address}</td>
                    <td className="whitespace-nowrap">{t.contact}</td>
                    <td className="whitespace-nowrap">{t.plate}</td>
                    <td className="whitespace-nowrap">
                      <RenewalCell tenant={t} today={today} />
                    </td>
                    <td>{PLAN_LABELS[t.plan]}</td>
                    <td className="text-right" onDoubleClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        popoverTarget={menuId}
                        style={{ anchorName: `--${menuId}` } as CSSProperties}
                        aria-label={`Actions for ${fullName(t)}`}
                        className="btn btn-sm btn-square"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <circle cx="12" cy="5" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="12" cy="19" r="2" />
                        </svg>
                      </button>
                      <ul
                        popover="auto"
                        id={menuId}
                        style={{ positionAnchor: `--${menuId}` } as CSSProperties}
                        className="dropdown dropdown-end menu w-44 rounded-box border border-base-300 bg-base-100 p-2"
                      >
                        <li>
                          <button type="button" onClick={(e) => openFromMenu(e, "view", t)}>
                            View details
                          </button>
                        </li>
                        <li>
                          <button type="button" onClick={(e) => openFromMenu(e, "edit", t)}>
                            Edit
                          </button>
                        </li>
                        {CAN_DELETE && (
                          <li>
                            <button type="button" onClick={(e) => openFromMenu(e, "delete", t)} className="text-error">
                              Delete
                            </button>
                          </li>
                        )}
                      </ul>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {results.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-base-content/70">
            Showing {firstShown}–{firstShown + rows.length - 1} of {results.length} tenants
          </p>
          {pageCount > 1 && (
            <div className="join">
              <button type="button" className={`${plainButton} join-item disabled:border-base-300 disabled:bg-base-200 disabled:text-base-content/50`} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                Previous
              </button>
              <span className={`${plainButton} join-item pointer-events-none`}>
                Page {currentPage} of {pageCount}
              </span>
              <button type="button" className={`${plainButton} join-item disabled:border-base-300 disabled:bg-base-200 disabled:text-base-content/50`} disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      )}

      <TenantDialog state={dialog} onChange={setDialog} />

      {flash && (
        <div className="toast toast-end" role="status">
          <div className="alert border-base-300 bg-base-100">{flash}</div>
        </div>
      )}
    </div>
  );
}

function RenewalCell({ tenant, today }: { tenant: Tenant; today: string }) {
  const days = daysLeft(tenant.expirationDate, today);
  const state = renewalStatus(days);
  const unpaid = balance(tenant);

  if (state === "expired") {
    return (
      <div className="flex items-start gap-2">
        <WarningIcon />
        <div>
          <p className="font-semibold">
            Expired {Math.abs(days)} {Math.abs(days) === 1 ? "day" : "days"} ago
          </p>
          <p className="text-xs text-base-content/70">{unpaid > 0 ? "Overdue, unpaid balance" : "For renewal"}</p>
        </div>
      </div>
    );
  }
  if (state === "soon") {
    return (
      <div className="flex items-start gap-2">
        <ClockIcon />
        <div>
          <p className="font-semibold">{days === 0 ? "Expires today" : `${days} ${days === 1 ? "day" : "days"} left`}</p>
          <p className="text-xs text-base-content/70">Renew soon</p>
        </div>
      </div>
    );
  }
  return <p>{days} days left</p>;
}

function WarningIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
