"use client";

import { useRouter, useSearchParams } from "next/navigation";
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
import { ClockIcon, WarningIcon } from "./renewal-icons";
import { TenantDialog, type DialogState, type TenantAction } from "./tenant-dialog";
import { useTenants } from "./tenants-store";

const PAGE_SIZE = 12;

// shortcut: no logged-in user yet, so Remove is always shown; show it only to the Super Admin once roles exist.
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

export function TenantsListSkeleton() {
  return (
    <div className="mt-6 flex flex-1 flex-col gap-3" aria-busy="true" aria-label="Loading tenants">
      <div className="skeleton h-10 w-full max-w-sm" />
      <div className="skeleton min-h-80 w-full flex-1" />
    </div>
  );
}

// A link opens one tenant's dialog: ?remove=ID from Parking Spaces "Remove tenant", ?view=ID, ?renew=ID and ?payment=ID
// from the notification bell. Reading the URL needs a Suspense boundary around this list (cacheComponents), see page.tsx.
const LINK_PARAMS: [string, TenantAction][] = [
  ["remove", "delete"],
  ["view", "view"],
  ["renew", "renew"],
  ["payment", "payment"],
];

function linkFrom(params: URLSearchParams) {
  for (const [param, kind] of LINK_PARAMS) {
    const value = params.get(param);
    if (value && /^\d{1,9}$/.test(value)) return { kind, id: Number(value), key: `${param}:${value}` };
  }
  return null;
}

export function TenantsList() {
  const router = useRouter();
  const link = linkFrom(useSearchParams());
  const { tenants, today, flash, setFlash } = useTenants();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<RenewalStatus | null>(null);
  const [vehicle, setVehicle] = useState<VehicleType | null>(null);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);
  // The link that was already handled. Next keeps this page alive while you visit others, so it is forgotten
  // once the URL has no link, letting a later link for the same tenant open the dialog again.
  const [handledKey, setHandledKey] = useState<string | null>(null);
  if (!link && handledKey !== null) setHandledKey(null);
  const linkOpen = link !== null && link.key !== handledKey;
  const linked = linkOpen && tenants ? tenants.find((t) => t.id === link.id) : undefined;
  const shownDialog: DialogState = dialog ?? (linked && link ? { kind: link.kind, tenant: linked } : null);

  // Any dialog change ends the link, and the link is dropped from the URL so Back or a reload doesn't reopen it.
  function changeDialog(next: DialogState) {
    if (linkOpen) {
      setHandledKey(link.key);
      router.replace("/tenants", { scroll: false });
    }
    setDialog(next);
  }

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

  function openFromMenu(event: MouseEvent<HTMLButtonElement>, kind: TenantAction, tenant: Tenant) {
    event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
    setDialog({ kind, tenant });
  }

  if (!tenants || !today) return <TenantsListSkeleton />;

  const results = filterTenants(tenants, { query, status, vehicle }, today);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const firstShown = results.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;

  return (
    <div className="flex flex-1 flex-col md:min-h-0">
      {/* Small screens: search and Add tenant share the first row, filters go below. xl: one row, Add tenant last. */}
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <label className="input order-1 min-w-0 flex-1 xl:max-w-sm">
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

        <button type="button" onClick={() => setDialog({ kind: "add" })} className="btn btn-primary order-2 xl:order-4 xl:btn-sm">
          Add tenant
        </button>

        <div className="order-3 flex w-full flex-wrap items-end gap-4 xl:ml-auto xl:w-auto">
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
        </div>
      </div>

      {/* Small screens: the box grows with its rows so the page scrolls once. md+: fills the screen and scrolls inside, header pinned. */}
      <div className="mt-4 min-h-64 flex-1 rounded-box border border-base-300 bg-base-100 md:overflow-auto">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            {tenants.length === 0 ? (
              <>
                <p className="font-semibold">No tenants yet</p>
                <p className="text-sm text-base-content/70">Add a tenant to assign them a parking space.</p>
                <button type="button" onClick={() => setDialog({ kind: "add" })} className="btn btn-primary btn-sm">
                  Add tenant
                </button>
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
          <>
            {/* Small screens: one stacked block per tenant; tap anywhere on it to view details. */}
            <ul className="divide-y divide-base-300 md:hidden">
              {rows.map((t) => (
                <li key={t.id} className="relative flex items-start gap-2 py-3 pr-2 pl-4 first:rounded-t-box last:rounded-b-box hover:bg-base-200">
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <button type="button" onClick={() => setDialog({ kind: "view", tenant: t })} className="min-w-0 truncate text-left text-base font-semibold after:absolute after:inset-0">
                        {fullName(t)}
                      </button>
                      <span className="shrink-0 text-base-content/70">{PLAN_LABELS[t.plan]}</span>
                    </div>
                    <p>
                      <span className="font-medium">{t.plate}</span>
                      <span className="ml-3">{t.contact}</span>
                    </p>
                    <p className="truncate text-base-content/70">{t.address}</p>
                    <div className="mt-2">
                      <RenewalCell tenant={t} today={today} />
                    </div>
                  </div>
                  <div className="relative">
                    <RowMenu id={`tenant-menu-sm-${t.id}`} tenant={t} onOpen={openFromMenu} />
                  </div>
                </li>
              ))}
            </ul>
            {/* The wrapper hides the table on small screens: daisyUI's `table` class sets display and would win over `hidden`. */}
            <div className="hidden md:block">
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
                  {rows.map((t) => (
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
                          <RowMenu id={`tenant-menu-${t.id}`} tenant={t} onOpen={openFromMenu} />
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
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

      <TenantDialog state={shownDialog} onChange={changeDialog} />

      {flash && (
        <div className="toast toast-center sm:toast-end" role="status">
          <div className="alert border-base-300 bg-base-100">{flash}</div>
        </div>
      )}
    </div>
  );
}

// The ⋮ button and its popover menu. The id must be unique on the page (the table and the small-screen list each pass their own).
function RowMenu({ id, tenant, onOpen }: { id: string; tenant: Tenant; onOpen: (event: MouseEvent<HTMLButtonElement>, kind: TenantAction, tenant: Tenant) => void }) {
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        style={{ anchorName: `--${id}` } as CSSProperties}
        aria-label={`Actions for ${fullName(tenant)}`}
        className="btn btn-sm btn-square"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      <ul popover="auto" id={id} style={{ positionAnchor: `--${id}` } as CSSProperties} className="dropdown dropdown-end menu w-44 rounded-box border border-base-300 bg-base-100 p-2">
        <li>
          <button type="button" onClick={(e) => onOpen(e, "view", tenant)}>
            View details
          </button>
        </li>
        <li>
          <button type="button" onClick={(e) => onOpen(e, "edit", tenant)}>
            Edit
          </button>
        </li>
        <li>
          <button type="button" onClick={(e) => onOpen(e, "renew", tenant)}>
            Renew
          </button>
        </li>
        <li>
          <button type="button" onClick={(e) => onOpen(e, "payment", tenant)}>
            Payment
          </button>
        </li>
        {CAN_DELETE && (
          <li>
            <button type="button" onClick={(e) => onOpen(e, "delete", tenant)} className="text-error">
              Remove
            </button>
          </li>
        )}
      </ul>
    </>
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
