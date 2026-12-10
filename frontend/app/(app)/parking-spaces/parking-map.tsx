"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent, type ReactNode } from "react";
import {
  daysLeft,
  formatDate,
  fullName,
  moveTenant,
  PLAN_LABELS,
  RENEWAL_LABELS,
  renewalStatus,
  SPACE_CAPACITY,
  SPACE_COUNT,
  SPACE_NAMES,
  SPACE_STATUS_LABELS,
  sortPlacements,
  stayText,
  spaceLabel,
  spaceStatus,
  UNITS,
  unitsText,
  usedUnits,
  VEHICLE_LABELS,
  filterPlacements,
  type HistoryFilters,
  type Placement,
  type RenewalStatus,
  type SpaceStatus,
  type Tenant,
} from "@/lib/tenants";
import { ClockIcon, WarningIcon } from "../tenants/renewal-icons";
import { useTenants } from "../tenants/tenants-store";
import Link from "next/link";
import { DatePicker } from "@/components/date-picker";
import { VehicleIcon } from "./vehicle-icon";

// The lot from parking-space-layout-reference.png in plan units. Every space is 10 × 15; the C spaces are turned sideways.
// A spaces open down onto the driveway, B spaces open up, C spaces open to the right.
const LOT = { w: 82, h: 54 };
type Row = "A" | "B" | "C";
type Stall = { space: number; row: Row; x: number; y: number };
const STALLS: Stall[] = [
  ...Array.from({ length: 5 }, (_, i) => ({ space: 1 + i, row: "A" as const, x: 72 - i * 11, y: 0 })),
  ...Array.from({ length: 6 }, (_, i) => ({ space: 6 + i, row: "B" as const, x: 72 - i * 11, y: 39 })),
  ...Array.from({ length: 5 }, (_, i) => ({ space: 12 + i, row: "C" as const, x: 0, y: i * 11 })),
];

// Painted lines on three sides (the open side faces the driveway) and where the space name sits.
const ROW_STYLE: Record<Row, { stall: string; label: string }> = {
  A: { stall: "flex-col border-x-2 border-t-2", label: "items-baseline justify-between px-1.5 pt-1" },
  B: { stall: "flex-col-reverse border-x-2 border-b-2", label: "items-baseline justify-between px-1.5 pb-1" },
  C: { stall: "flex-row border-y-2 border-l-2", label: "w-10 flex-col justify-center px-1.5" },
};

// Status colours (asked for by the user): painted lines on the lot and the dots in the panel. Theme colours in globals.css.
const STATUS_COLOR: Record<SpaceStatus, { line: string; dot: string }> = {
  available: { line: "border-lot-available", dot: "bg-lot-available" },
  partial: { line: "border-lot-partial", dot: "bg-lot-partial" },
  full: { line: "border-lot-full", dot: "bg-lot-full" },
};

function stallBox({ row, x, y }: Stall): CSSProperties {
  const [w, h] = row === "C" ? [15, 10] : [10, 15];
  return { left: `${(x / LOT.w) * 100}%`, top: `${(y / LOT.h) * 100}%`, width: `${(w / LOT.w) * 100}%`, height: `${(h / LOT.h) * 100}%` };
}

// A space is four quarters: a car takes all four, a tricycle the front or back half, a motorcycle one quarter.
type Slot = { tenant: Tenant; quarter: number; size: number };

function placeVehicles(occupants: Tenant[]): Slot[] {
  const free = [true, true, true, true];
  const slots: Slot[] = [];
  for (const tenant of [...occupants].sort((a, b) => UNITS[b.vehicleType] - UNITS[a.vehicleType] || a.id - b.id)) {
    const size = UNITS[tenant.vehicleType];
    const quarter = [0, 1, 2, 3].find((q) => q % size === 0 && free.slice(q, q + size).every(Boolean));
    if (quarter === undefined) continue; // only with over-capacity data, which moveTenant never allows; the panel list still shows them
    free.fill(false, quarter, quarter + size);
    slots.push({ tenant, quarter, size });
  }
  return slots;
}

// Upright spaces: halves are rows (front, back), quarters split a row in two. Sideways spaces swap rows and columns.
function slotStyle({ quarter, size }: Slot, sideways: boolean): CSSProperties {
  const along = size === 4 ? "1 / span 2" : String(Math.floor(quarter / 2) + 1);
  const across = size === 1 ? String((quarter % 2) + 1) : "1 / span 2";
  return sideways ? { gridColumn: along, gridRow: across } : { gridRow: along, gridColumn: across };
}

function spaceAt(x: number, y: number) {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-space]");
  return el ? Number(el.dataset.space) : null;
}

const SPACES = Array.from({ length: SPACE_COUNT }, (_, i) => i + 1);

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;

// Same rule as the Tenants list: expired = "For renewal", 0–7 days left = renews soon.
const renewalOf = (t: Tenant, today: string) => renewalStatus(daysLeft(t.expirationDate, today));
function renewalNote(t: Tenant, today: string) {
  const days = daysLeft(t.expirationDate, today);
  if (days < 0) return `for renewal, expired ${plural(-days, "day")} ago`;
  if (days === 0) return "expires today";
  return days <= 7 ? `renews in ${plural(days, "day")}` : null;
}

// Marker on a vehicle: red "!" = for renewal (expired), amber clock = expires within 7 days. A solid disc, because the
// outline icons used on Tenants don't show up on the dark lot. `className` places it and sets the ring that separates it from the vehicle.
function RenewalMark({ status, className = "" }: { status: RenewalStatus; className?: string }) {
  if (status === "active") return null;
  const expired = status === "expired";
  return (
    <span className={`flex size-4 shrink-0 items-center justify-center rounded-full ${expired ? "bg-error text-error-content" : "bg-warning text-warning-content"} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d={expired ? "M12 5v9M12 19h.01" : "M12 6v6l4 2.5"} />
      </svg>
    </span>
  );
}

type Selection = { kind: "space"; space: number } | { kind: "vehicle"; id: number } | null;
type Drag = { id: number; x: number; y: number; over: number | null };

export function ParkingMap() {
  const { tenants, placements, today, update } = useTenants();
  const [selection, setSelection] = useState<Selection>(null);
  const [tab, setTab] = useState<"spaces" | "history">("spaces");
  // Kept here, not in the History tab, so the filters survive switching tabs.
  const [historyFilters, setHistoryFilters] = useState<HistoryFilters>(NO_HISTORY_FILTERS);
  const setHistorySpace = (space: number | null) => setHistoryFilters((f) => ({ ...f, space }));
  // Leaving for History drops the open space or tenant, so coming back to Spaces starts at the grouped list.
  const showHistory = () => {
    setSelection(null);
    setTab("history");
  };
  const [drag, setDrag] = useState<Drag | null>(null);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  // A dragged vehicle waiting for "Move" in the confirmation modal; it stays in its old space until then.
  const [pendingMove, setPendingMove] = useState<{ id: number; to: number } | null>(null);
  // Refs, not state, so pointerup always sees the latest drag even before React re-renders.
  const dragRef = useRef<Drag | null>(null);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const justDragged = useRef(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!tenants || !today) {
    return (
      <div className="mt-6 flex flex-col gap-3" aria-busy="true" aria-label="Loading parking spaces">
        <div className="skeleton h-16 w-full" />
        <div className="skeleton aspect-82/54 w-full max-w-5xl" />
      </div>
    );
  }

  // Every count comes from the tenant records, never from the drawing.
  const bySpace: Tenant[][] = Array.from({ length: SPACE_COUNT + 1 }, () => []);
  for (const t of tenants) bySpace[t.space]?.push(t);
  const used = bySpace.map((list) => list.reduce((sum, t) => sum + UNITS[t.vehicleType], 0));
  const count = (status: SpaceStatus) => SPACES.filter((s) => spaceStatus(used[s]) === status).length;

  const dragging = drag ? tenants.find((t) => t.id === drag.id) : undefined;
  const fits = (space: number, tenant: Tenant) => usedUnits(space, tenants, tenant.id) + UNITS[tenant.vehicleType] <= SPACE_CAPACITY;
  const pendingTenant = pendingMove ? tenants.find((t) => t.id === pendingMove.id) : undefined;
  const selectedTenant = selection?.kind === "vehicle" ? tenants.find((t) => t.id === selection.id) : undefined;

  function move(id: number, to: number) {
    const before = tenants?.find((t) => t.id === id);
    const result = moveTenant(tenants ?? [], id, to);
    if (typeof result === "string" || !before) return setToast({ message: typeof result === "string" ? result : "This tenant no longer exists.", error: true });
    // shortcut: saved in memory only. Once the placement API exists, send the move and keep the vehicle where it is until it succeeds;
    // the backend rechecks capacity in a transaction with the space's tenants locked, and writes the audit log.
    update(result);
    setToast({ message: `${fullName(result)} (${result.plate}) moved from ${spaceLabel(before.space)} to ${spaceLabel(to)}.`, error: false });
  }

  function setDragBoth(next: Drag | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function pointerHandlers(tenant: Tenant) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = { id: tenant.id, x: e.clientX, y: e.clientY };
        justDragged.current = false;
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        const start = press.current;
        if (!start) return;
        // A small wobble is still a click; past 6px it's a drag.
        if (!dragRef.current && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
        setDragBoth({ id: start.id, x: e.clientX, y: e.clientY, over: spaceAt(e.clientX, e.clientY) });
      },
      onPointerUp: () => {
        const done = dragRef.current;
        press.current = null;
        if (!done) return;
        justDragged.current = true;
        setDragBoth(null);
        if (!done.over || done.over === tenant.space) return;
        // A drop with room asks first; a drop without room shows why straight away (move() rejects it).
        if (fits(done.over, tenant)) setPendingMove({ id: done.id, to: done.over });
        else move(done.id, done.over);
      },
      onPointerCancel: () => {
        press.current = null;
        setDragBoth(null);
      },
      onClick: () => {
        if (justDragged.current) {
          justDragged.current = false;
          return;
        }
        setSelection({ kind: "vehicle", id: tenant.id });
        setTab("spaces");
      },
    };
  }

  return (
    <>
      <dl className="mt-5 grid grid-cols-2 divide-base-300 rounded-box border border-base-300 bg-base-100 sm:grid-cols-5 sm:divide-x">
        {[
          ["Parking spaces", SPACE_COUNT],
          ["Available", count("available")],
          ["Partially occupied", count("partial")],
          ["Full", count("full")],
          ["Tenants parked", tenants.length],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse px-4 py-3">
            <dt className="text-xs text-base-content/70">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Wide screens: the lot and the panel fill the rest of the screen height (at least 32rem, then the page scrolls). */}
      <div className="mt-4 flex flex-col gap-4 xl:min-h-128 xl:flex-1 xl:flex-row">
        {/* Phones scroll the lot sideways rather than shrink the spaces below a usable size; the Move to picker in the panel works without dragging. */}
        {/* xl: the box is a size container and the lot takes the largest 82:54 size that fits both its width and height. */}
        <div className="min-w-0 flex-1 overflow-x-auto rounded-box bg-neutral p-3 sm:p-5 xl:flex xl:items-center xl:justify-center xl:overflow-hidden xl:@container-size">
          <div className="relative mx-auto aspect-82/54 w-full min-w-176 shrink-0 text-neutral-content select-none xl:w-[min(100cqw,calc(100cqh*82/54))]">
            <div className="absolute right-0 border-t-2 border-dashed border-neutral-content/40" style={{ left: `${(17 / LOT.w) * 100}%`, top: "50%" }} aria-hidden="true" />

            {STALLS.map((stall) => {
              const { space, row } = stall;
              const status = spaceStatus(used[space]);
              const over = drag?.over === space && dragging && dragging.space !== space;
              const canDrop = over && fits(space, dragging);
              const selected = tab === "history" ? historyFilters.space === space : selection?.kind === "space" && selection.space === space;
              // While dragging, the space under the vehicle fills green (fits) or red (no room), on top of its status lines.
              const paint = over ? (canDrop ? "border-base-100 bg-primary" : "border-base-100 bg-error") : STATUS_COLOR[status].line;
              return (
                <div
                  key={space}
                  data-space={space}
                  className={`absolute flex ${ROW_STYLE[row].stall} ${paint} ${selected ? "outline-2 outline-offset-2 outline-base-100 outline-dashed" : ""}`}
                  style={stallBox(stall)}
                >
                  <button
                    type="button"
                    onClick={() => (tab === "history" ? setHistorySpace(space) : setSelection({ kind: "space", space }))}
                    className={`flex shrink-0 cursor-pointer gap-x-1 text-left focus-visible:outline-2 focus-visible:outline-base-100 ${ROW_STYLE[row].label}`}
                    aria-label={`${spaceLabel(space)}, ${SPACE_STATUS_LABELS[status]}, ${unitsText(used[space])}`}
                  >
                    <span className="text-sm font-bold">{SPACE_NAMES[space - 1]}</span>
                    <span className="text-xs tabular-nums">{over ? (canDrop ? "Fits" : "No room") : `${used[space]}/${SPACE_CAPACITY}`}</span>
                  </button>
                  <div className="grid min-h-0 min-w-0 flex-1 grid-cols-2 grid-rows-2 gap-1 p-1">
                    {placeVehicles(bySpace[space]).map((slot) => {
                      const t = slot.tenant;
                      const isSelected = selectedTenant?.id === t.id;
                      const note = renewalNote(t, today);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          {...pointerHandlers(t)}
                          style={slotStyle(slot, row === "C")}
                          title={`${fullName(t)}, ${t.plate}${note ? `, ${note}` : ""}`}
                          aria-label={`${fullName(t)}, ${VEHICLE_LABELS[t.vehicleType]} ${t.plate}${note ? `, ${note}` : ""}`}
                          aria-pressed={isSelected}
                          className={`relative flex min-h-0 min-w-0 cursor-grab touch-none items-center justify-center rounded-sm p-0.5 focus-visible:outline-2 focus-visible:outline-base-100 active:cursor-grabbing ${
                            isSelected ? "outline-2 outline-offset-1 outline-base-100" : ""
                          } ${drag?.id === t.id ? "opacity-30" : ""}`}
                        >
                          <VehicleIcon type={t.vehicleType} horizontal={row === "C"} />
                          <RenewalMark status={renewalOf(t, today)} className="absolute -top-1 -right-1 ring-2 ring-neutral" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="w-full shrink-0 rounded-box border border-base-300 bg-base-100 xl:flex xl:w-80 xl:flex-col">
          <div role="tablist" aria-label="Panel" className="tabs tabs-border border-b border-base-300 px-2">
            {(["spaces", "history"] as const).map((name) => (
              <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => (name === "history" ? showHistory() : setTab(name))} className={`tab ${tab === name ? "tab-active font-semibold" : ""}`}>
                {name === "spaces" ? "Spaces" : "History"}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="p-4 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-y-auto" aria-live={tab === "spaces" ? "polite" : undefined}>
            {tab === "history" ? (
              <History
                placements={placements ?? []}
                tenants={tenants}
                today={today}
                filters={historyFilters}
                onChange={setHistoryFilters}
                onSelectTenant={(id) => {
                  setSelection({ kind: "vehicle", id });
                  setTab("spaces");
                }}
              />
            ) : selectedTenant ? (
              <VehicleDetails
                tenant={selectedTenant}
                tenants={tenants}
                today={today}
                onBack={() => setSelection({ kind: "space", space: selectedTenant.space })}
                onAllSpaces={() => setSelection(null)}
                onMove={move}
              />
            ) : selection?.kind === "space" ? (
              <SpaceDetails
                space={selection.space}
                occupants={bySpace[selection.space]}
                used={used[selection.space]}
                today={today}
                past={(placements ?? []).filter((p) => p.space === selection.space && p.to)}
                onBack={() => setSelection(null)}
                onSelect={(id) => setSelection({ kind: "vehicle", id })}
                onHistory={() => {
                  setHistorySpace(selection.space);
                  showHistory();
                }}
              />
            ) : (
              <SpaceList used={used} onSelect={(space) => setSelection({ kind: "space", space })} />
            )}
          </div>
        </aside>
      </div>

      {drag && dragging && (
        <div className="pointer-events-none fixed z-30 h-16 w-12 -translate-x-1/2 -translate-y-1/2 drop-shadow-md" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <VehicleIcon type={dragging.vehicleType} />
        </div>
      )}

      <ConfirmMove
        tenant={pendingTenant}
        to={pendingMove?.to ?? null}
        usedAfter={pendingMove && pendingTenant ? used[pendingMove.to] + UNITS[pendingTenant.vehicleType] : 0}
        onCancel={() => setPendingMove(null)}
        onConfirm={() => {
          if (pendingMove) move(pendingMove.id, pendingMove.to); // move() checks the rules again, in case the space filled meanwhile
          setPendingMove(null);
        }}
      />

      {toast && (
        <div className="toast toast-center z-40 sm:toast-end" role="status">
          <div className={`alert max-w-sm whitespace-normal ${toast.error ? "alert-error" : "border-base-300 bg-base-100"}`}>{toast.message}</div>
        </div>
      )}
    </>
  );
}

const GROUPS: { status: SpaceStatus; note: string }[] = [
  { status: "available", note: "room for any vehicle" },
  { status: "partial", note: "some room left" },
  { status: "full", note: "no room" },
];

// Spaces sorted into Available, Partially occupied and Full; each space is one button.
// daisyUI modal shown after a drag, before the move is saved. Esc, Cancel or clicking outside keeps the vehicle where it was.
function ConfirmMove({
  tenant,
  to,
  usedAfter,
  onCancel,
  onConfirm,
}: {
  tenant: Tenant | undefined;
  to: number | null;
  usedAfter: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = Boolean(tenant && to);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onCancel} className="modal modal-bottom sm:modal-middle" aria-labelledby="confirm-move-title">
      {tenant && to && (
        <div className="modal-box max-w-sm">
          <h2 id="confirm-move-title" className="text-lg font-bold">
            Move to {spaceLabel(to)}?
          </h2>
          <p className="pt-3 text-sm">
            <span className="font-semibold">{fullName(tenant)}</span> ({VEHICLE_LABELS[tenant.vehicleType]}, {tenant.plate}) moves from {spaceLabel(tenant.space)} to {spaceLabel(to)}.
          </p>
          <p className="pt-2 text-sm text-base-content/70">
            {spaceLabel(to)} after the move: {unitsText(usedAfter)}.
          </p>
          <div className="modal-action">
            <button type="button" onClick={onCancel} className="btn">
              Cancel
            </button>
            <button type="button" onClick={onConfirm} className="btn btn-primary">
              Move
            </button>
          </div>
        </div>
      )}
      <form method="dialog" className="modal-backdrop">
        <button aria-label="Cancel">Cancel</button>
      </form>
    </dialog>
  );
}

function SpaceList({ used, onSelect }: { used: number[]; onSelect: (space: number) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="text-xs text-base-content/70">
        <p>Select a space or a vehicle to see who is parked there.</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5">
            <RenewalMark status="expired" />
            For renewal
          </span>
          <span className="flex items-center gap-1.5">
            <RenewalMark status="soon" />
            Expires within 7 days
          </span>
        </p>
      </div>
      {GROUPS.map(({ status, note }) => {
        const list = SPACES.filter((s) => spaceStatus(used[s]) === status);
        return (
          <section key={status} aria-labelledby={`group-${status}`}>
            <h3 id={`group-${status}`} className="flex items-center gap-2 text-sm font-bold">
              <span className={`status status-lg ${STATUS_COLOR[status].dot}`} aria-hidden="true" />
              {SPACE_STATUS_LABELS[status]}
            </h3>
            <p className="text-xs text-base-content/70">{list.length ? `${plural(list.length, "space")}, ${note}` : "None right now"}</p>
            {list.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {list.map((space) => (
                  <li key={space}>
                    <button
                      type="button"
                      onClick={() => onSelect(space)}
                      aria-label={`${spaceLabel(space)}, ${unitsText(used[space])}`}
                      className={`btn btn-sm border-base-300 bg-base-100 ${status === "partial" ? "h-auto min-h-8 py-1" : "w-12"}`}
                    >
                      {SPACE_NAMES[space - 1]}
                      {status === "partial" && <span className="font-normal text-base-content/70">{plural(SPACE_CAPACITY - used[space], "unit")} left</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function stayEnd(p: Placement) {
  if (!p.to) return "Parked here now";
  return p.movedTo ? `Moved to ${spaceLabel(p.movedTo)}` : "No longer renting";
}

const HISTORY_PAGE = 6;
const NO_HISTORY_FILTERS: HistoryFilters = { space: null, query: "", from: null, to: null };

// "Parked on Dec 1, 2026" / "Parked between Dec 1, 2026 and Dec 5, 2026"
function dateText({ from, to }: HistoryFilters) {
  if (!from) return "";
  return to && to !== from ? ` parked between ${formatDate(from)} and ${formatDate(to)}` : ` parked on ${formatDate(from)}`;
}

// Everyone who has parked in a space, current stays first. Shows 6, then 6 more each time the end of the list scrolls into view.
// shortcut: filtered and paged in memory; with the backend, each batch becomes one request for the next 6 (cursor pagination, filters sent along, search debounced).
function History({
  placements,
  tenants,
  today,
  filters,
  onChange,
  onSelectTenant,
}: {
  placements: Placement[];
  tenants: Tenant[];
  today: string;
  filters: HistoryFilters;
  onChange: (filters: HistoryFilters) => void;
  onSelectTenant: (id: number) => void;
}) {
  const list = filterPlacements(placements, filters, today);
  const key = JSON.stringify(filters);
  const [page, setPage] = useState({ key, shown: HISTORY_PAGE });
  const shown = page.key === key ? page.shown : HISTORY_PAGE; // new filters start again from the first 6
  const hasMore = shown < list.length;
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const filtered = Boolean(filters.space || filters.query.trim() || filters.from);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [key]);

  // Re-observing after each batch loads another one if the end is still in view (the list doesn't fill the box yet).
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setPage({ key, shown: shown + HISTORY_PAGE });
      },
      { root: scroller.current, rootMargin: "0px 0px 80px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [key, shown, hasMore]);

  return (
    <>
      <div className="flex flex-col gap-3">
        <label className="input w-full">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="opacity-60">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={filters.query}
            maxLength={100}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Search name or plate"
            aria-label="Search history by name or plate"
          />
        </label>

        <select
          value={filters.space ?? ""}
          onChange={(e) => onChange({ ...filters, space: e.target.value ? Number(e.target.value) : null })}
          className="select w-full"
          aria-label="Space"
        >
          <option value="">All spaces</option>
          {SPACES.map((s) => (
            <option key={s} value={s}>
              {spaceLabel(s)}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="history-from" className="text-xs font-semibold">
              Parked on
            </label>
            {/* A later "on" date than the "until" date would be an empty range, so the until date is cleared. */}
            <DatePicker
              id="history-from"
              value={filters.from}
              placeholder="Any date"
              onChange={(from) => onChange({ ...filters, from, to: filters.to && filters.to < from ? null : filters.to })}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="history-to" className="text-xs font-semibold">
              Until <span className="font-normal text-base-content/70">(optional)</span>
            </label>
            <DatePicker
              id="history-to"
              value={filters.to}
              min={filters.from ?? undefined}
              disabled={!filters.from}
              alignEnd
              placeholder={filters.from ? "Same day" : "Pick first"}
              onChange={(to) => onChange({ ...filters, to })}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-base-content/70" aria-live="polite">
            {plural(list.length, "stay")}
            {dateText(filters)}
          </p>
          {filtered && (
            <button type="button" onClick={() => onChange(NO_HISTORY_FILTERS)} className="btn btn-xs">
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div ref={scroller} tabIndex={0} aria-label="History results" className="-mx-4 mt-2 max-h-112 overflow-y-auto xl:max-h-none xl:min-h-0 xl:flex-1 border-t border-base-300 px-4 focus-visible:outline-2 focus-visible:outline-primary">
        {list.length === 0 ? (
          <p className="py-4 text-sm text-base-content/70">
            {filtered ? "No stays match. Try another name, space or date, or clear the filters." : "No one has parked here yet."}
          </p>
        ) : (
          <ul className="divide-y divide-base-300">
            {list.slice(0, shown).map((p) => {
              const current = p.to === null ? tenants.find((t) => t.id === p.tenantId) : undefined;
              return (
                <li key={p.id} className="py-3 text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    {current ? (
                      <button type="button" onClick={() => onSelectTenant(current.id)} className="link link-hover text-left font-semibold">
                        {p.name}
                      </button>
                    ) : (
                      <span className="font-semibold">{p.name}</span>
                    )}
                    {!filters.space && <span className="shrink-0 text-xs">{spaceLabel(p.space)}</span>}
                  </div>
                  <p className="text-xs text-base-content/70">
                    {VEHICLE_LABELS[p.vehicleType]}, {p.plate}
                  </p>
                  <p className="mt-1 text-xs">{stayText(p)}</p>
                  <p className="text-xs text-base-content/70">{stayEnd(p)}</p>
                </li>
              );
            })}
          </ul>
        )}
        {hasMore ? (
          <div ref={sentinel} className="flex justify-center py-3">
            <span className="loading loading-dots loading-sm" aria-label="Loading more" />
          </div>
        ) : (
          list.length > HISTORY_PAGE && <p className="py-3 text-center text-xs text-base-content/70">End of history</p>
        )}
      </div>
    </>
  );
}

// Where you are in the panel: All spaces › Space A2 › tenant. Earlier steps are links back.
function Trail({ steps }: { steps: { label: string; onClick?: () => void }[] }) {
  return (
    <nav aria-label="Panel" className="breadcrumbs -mt-1 py-0 text-xs">
      <ul>
        {steps.map(({ label, onClick }) => (
          <li key={label}>
            {onClick ? (
              <button type="button" onClick={onClick} className="link link-hover">
                {label}
              </button>
            ) : (
              <span aria-current="page" className="text-base-content/70">
                {label}
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 opacity-60">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function SpaceDetails({
  space,
  occupants,
  used,
  today,
  past,
  onBack,
  onSelect,
  onHistory,
}: {
  space: number;
  occupants: Tenant[];
  used: number;
  today: string;
  past: Placement[];
  onBack: () => void;
  onSelect: (id: number) => void;
  onHistory: () => void;
}) {
  const status = spaceStatus(used);
  const recent = sortPlacements(past).slice(0, 3);
  return (
    <>
      <Trail steps={[{ label: "All spaces", onClick: onBack }, { label: spaceLabel(space) }]} />

      <h2 className="mt-2 text-lg font-bold">{spaceLabel(space)}</h2>
      <p className="flex items-center gap-2 text-sm">
        <span className={`status ${STATUS_COLOR[status].dot}`} aria-hidden="true" />
        {SPACE_STATUS_LABELS[status]}
      </p>
      {/* One block per capacity unit, filled for each unit in use. */}
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {Array.from({ length: SPACE_CAPACITY }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < used ? STATUS_COLOR[status].dot : "bg-base-300"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-base-content/70">{unitsText(used)}</p>

      <section className="mt-5">
        <h3 className="text-sm font-bold">Parked here now</h3>
        {occupants.length ? (
          <ul className="mt-2 divide-y divide-base-300 rounded-box border border-base-300">
            {occupants.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onSelect(t.id)} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-primary">
                  <span className="relative h-9 w-6 shrink-0">
                    <VehicleIcon type={t.vehicleType} tone="page" />
                    <RenewalMark status={renewalOf(t, today)} className="absolute -top-1 -right-1.5 ring-2 ring-base-100" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{fullName(t)}</span>
                    <span className="block text-xs text-base-content/70">
                      {VEHICLE_LABELS[t.vehicleType]}, {t.plate}
                      {renewalNote(t, today) && `, ${renewalNote(t, today)}`}
                    </span>
                  </span>
                  <Chevron />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-base-content/70">No vehicles here. Drag one in from another space, or add a tenant to this space from Tenants.</p>
        )}
      </section>

      <section className="mt-5 border-t border-base-300 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold">Earlier in this space</h3>
          <button type="button" onClick={onHistory} className="link link-hover text-xs font-semibold">
            See all
          </button>
        </div>
        {recent.length ? (
          <ul className="mt-2 flex flex-col gap-3">
            {recent.map((p) => (
              <li key={p.id} className="text-sm">
                <span className="font-semibold">{p.name}</span>
                <span className="block text-xs text-base-content/70">
                  {VEHICLE_LABELS[p.vehicleType]}, {p.plate}
                </span>
                <span className="block text-xs">{stayText(p)}</span>
                <span className="block text-xs text-base-content/70">{stayEnd(p)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-base-content/70">No one before the current tenants.</p>
        )}
      </section>
    </>
  );
}

function VehicleDetails({
  tenant,
  tenants,
  today,
  onBack,
  onAllSpaces,
  onMove,
}: {
  tenant: Tenant;
  tenants: Tenant[];
  today: string;
  onBack: () => void;
  onAllSpaces: () => void;
  onMove: (id: number, to: number) => void;
}) {
  const days = daysLeft(tenant.expirationDate, today);
  const status = renewalStatus(days);
  const rows: [string, ReactNode][] = [
    [
      "Contact",
      <a key="c" href={`tel:${tenant.contact.replace(/[^\d+]/g, "")}`} className="link link-hover">
        {tenant.contact}
      </a>,
    ],
    ["Vehicle", VEHICLE_LABELS[tenant.vehicleType]],
    ["Plate", tenant.plate],
    ["Parking space", spaceLabel(tenant.space)],
    ["Rental plan", PLAN_LABELS[tenant.plan]],
    ["Expires", formatDate(tenant.expirationDate)],
    [
      "Renewal",
      <span key="r" className="flex items-start gap-1.5">
        {status === "expired" ? <WarningIcon /> : status === "soon" ? <ClockIcon /> : null}
        {RENEWAL_LABELS[status]}
      </span>,
    ],
  ];

  return (
    <>
      <Trail steps={[{ label: "All spaces", onClick: onAllSpaces }, { label: spaceLabel(tenant.space), onClick: onBack }, { label: fullName(tenant) }]} />
      <h2 className="mt-2 text-lg font-bold">{fullName(tenant)}</h2>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-base-content/70">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <MoveForm key={`${tenant.id}-${tenant.space}`} tenant={tenant} tenants={tenants} onMove={onMove} />
      {/* Only for expired rentals; the confirmation itself is the Tenants page's Remove modal.
          shortcut: shown to everyone until there are roles; then Super Admin only, like Remove in Tenants (tenants-list.md §4.6). */}
      {status === "expired" && (
        <section className="mt-4 border-t border-base-300 pt-3">
          <p className="text-sm">
            Rental expired {plural(Math.abs(days), "day")} ago. Remove the tenant to free up the space; you&apos;ll confirm on the Tenants page.
          </p>
          <Link href={`/tenants?remove=${tenant.id}`} className="btn btn-sm btn-error mt-2">
            Remove tenant
          </Link>
        </section>
      )}
    </>
  );
}

// The same move as dragging, for keyboards and small screens.
function MoveForm({ tenant, tenants, onMove }: { tenant: Tenant; tenants: Tenant[]; onMove: (id: number, to: number) => void }) {
  const [to, setTo] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (to) onMove(tenant.id, Number(to));
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-base-300 pt-3">
      <fieldset className="fieldset">
        <legend className="fieldset-legend">Move to</legend>
        <div className="flex gap-2">
          <select value={to} onChange={(e) => setTo(e.target.value)} className="select select-sm flex-1" aria-label="Move to space">
            <option value="" disabled>
              Choose a space
            </option>
            {SPACES
              .filter((s) => s !== tenant.space)
              .map((s) => {
                const left = SPACE_CAPACITY - usedUnits(s, tenants, tenant.id);
                const room = left >= UNITS[tenant.vehicleType];
                return (
                  <option key={s} value={s} disabled={!room}>
                    {spaceLabel(s)} ({room ? `${plural(left, "unit")} left` : "no room"})
                  </option>
                );
              })}
          </select>
          <button type="submit" disabled={!to} className="btn btn-sm btn-primary">
            Move
          </button>
        </div>
      </fieldset>
    </form>
  );
}
