"use client";

import Link from "next/link";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { daysLeft, formatDate, formatDays, formatPeso, fullName, lotAlert, overdueAmount, overdueDays, renewalStatus, SPACE_COUNT, spaceLabel, type Tenant } from "@/lib/tenants";
import { ClockIcon, WarningIcon } from "./tenants/renewal-icons";
import { useTenants } from "./tenants/tenants-store";

// Alerts are worked out from the tenant records each render, so one disappears as soon as its problem is fixed
// (paid, renewed, removed, a space freed). Nothing is stored, so there is no read/unread state.
// shortcut: built from the in-memory tenant store; once the tenants API exists, fetch the alerts from one endpoint instead of all tenants.

type Item = { key: string; href: string; icon: ReactNode; title: string; detail: string };
type Group = { label: string; items: Item[] };

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0 text-base-content/70">
      {children}
    </svg>
  );
}

const PesoIcon = () => (
  <Glyph>
    <path d="M8 20V4h5a4 4 0 0 1 0 8H8M5 8h14M5 11h14" />
  </Glyph>
);
const LotIcon = () => (
  <Glyph>
    <path d="M5 17V11l2-5h10l2 5v6zM5 11h14M7 17v2M17 17v2M8 14h.01M16 14h.01" />
  </Glyph>
);

function buildGroups(tenants: Tenant[], today: string): Group[] {
  const lot = lotAlert(tenants);
  const withDays = tenants.map((t) => ({ t, days: daysLeft(t.expirationDate, today) }));
  const overdue = tenants
    .map((t) => ({ t, days: overdueDays(t, today), amount: overdueAmount(t, today) }))
    .filter((o) => o.days.length > 0)
    .sort((a, b) => b.amount - a.amount);

  return [
    {
      label: "Parking lot",
      items: lot
        ? [
            {
              key: "lot",
              href: "/parking-spaces",
              icon: <LotIcon />,
              title: lot === "full" ? "Lot is full" : "No room left for a car",
              detail: lot === "full" ? `All ${SPACE_COUNT} spaces are full.` : "Every space has a vehicle. Only motorcycles and tricycles still fit.",
            },
          ]
        : [],
    },
    {
      label: "Overdue payments",
      items: overdue.map(({ t, days, amount }) => ({
        key: `overdue-${t.id}`,
        href: `/tenants?payment=${t.id}`,
        icon: <PesoIcon />,
        title: fullName(t),
        detail: `${spaceLabel(t.space)}. ${formatPeso(amount)} overdue for ${formatDays(days)}.`,
      })),
    },
    {
      label: "For renewal",
      items: withDays
        .filter(({ days }) => renewalStatus(days) === "expired")
        .sort((a, b) => a.days - b.days)
        .map(({ t, days }) => ({
          key: `expired-${t.id}`,
          href: `/tenants?view=${t.id}`,
          icon: <WarningIcon />,
          title: fullName(t),
          detail: `${spaceLabel(t.space)}. Rental expired ${plural(-days, "day")} ago.`,
        })),
    },
    {
      label: "Expiring within 7 days",
      items: withDays
        .filter(({ days }) => renewalStatus(days) === "soon")
        .sort((a, b) => a.days - b.days)
        .map(({ t, days }) => ({
          key: `soon-${t.id}`,
          href: `/tenants?renew=${t.id}`,
          icon: <ClockIcon />,
          title: fullName(t),
          detail: `${spaceLabel(t.space)}. ${days === 0 ? "Expires today" : `Expires in ${plural(days, "day")} (${formatDate(t.expirationDate)})`}.`,
        })),
    },
  ].filter((g) => g.items.length > 0);
}

export function NotificationBell() {
  const { tenants, today } = useTenants();
  const groups = tenants && today ? buildGroups(tenants, today) : null;
  const count = groups?.reduce((n, g) => n + g.items.length, 0) ?? 0;

  // The panel is a popover, so following a link inside it has to close it.
  const close = (e: MouseEvent<HTMLElement>) => e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();

  return (
    <>
      <button
        type="button"
        popoverTarget="notifications"
        style={{ anchorName: "--notifications" } as CSSProperties}
        aria-label={count ? `Notifications, ${plural(count, "item")} need attention` : "Notifications"}
        className="btn btn-square indicator border-base-300 bg-base-100"
      >
        {count > 0 && (
          <span className="indicator-item badge badge-sm badge-neutral rounded-md px-1.5 tabular-nums" aria-hidden="true">
            {count > 99 ? "99+" : count}
          </span>
        )}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      </button>

      <div
        popover="auto"
        id="notifications"
        style={{ positionAnchor: "--notifications" } as CSSProperties}
        className="dropdown dropdown-end mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-box border border-base-300 bg-base-100"
      >
        <h2 className="border-b border-base-300 px-4 py-3 text-sm font-bold">
          Notifications{count > 0 && <span className="font-normal text-base-content/70">, {count} to do</span>}
        </h2>
        <div className="max-h-[min(28rem,70vh)] overflow-y-auto pb-2">
          {!groups ? (
            <div className="flex flex-col gap-2 p-4" aria-busy="true" aria-label="Loading notifications">
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ) : groups.length === 0 ? (
            <p className="px-4 py-6 text-sm text-base-content/70">Nothing needs attention. Rentals, payments and spaces are all in order.</p>
          ) : (
            groups.map((g) => (
              <section key={g.label} aria-label={g.label}>
                <h3 className="px-4 pt-3 pb-1 text-xs font-semibold text-base-content/70">{g.label}</h3>
                <ul className="menu w-full p-0 px-2">
                  {g.items.map((item) => (
                    <li key={item.key}>
                      <Link href={item.href} onClick={close} className="items-start gap-2.5 py-2">
                        {item.icon}
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{item.title}</span>
                          <span className="block text-xs text-base-content/70">{item.detail}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </>
  );
}
