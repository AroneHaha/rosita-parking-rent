"use client";

import { Suspense, type CSSProperties } from "react";
import { DayPicker } from "react-day-picker";
import { formatDate, toISODate } from "@/lib/tenants";

type DatePickerProps = {
  id: string;
  value: string | null; // YYYY-MM-DD
  onChange: (value: string) => void;
  error?: string;
};

function fromISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// daisyUI Calendar (react-day-picker) opened from a field-styled button, as a popover dropdown.
export function DatePicker({ id, value, onChange, error }: DatePickerProps) {
  const popoverId = `${id}-calendar`;
  const selected = value ? fromISO(value) : undefined;

  return (
    <>
      <button
        type="button"
        id={id}
        popoverTarget={popoverId}
        style={{ anchorName: `--${popoverId}` } as CSSProperties}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`input w-full cursor-pointer justify-between ${error ? "input-error" : ""}`}
      >
        <span>{value ? formatDate(value) : "Pick a date"}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="opacity-70">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      </button>
      <div
        popover="auto"
        id={popoverId}
        style={{ positionAnchor: `--${popoverId}` } as CSSProperties}
        className="dropdown rounded-box border border-base-300 bg-base-100"
      >
        {/* DayPicker reads the current date, so it renders on the client only (Next.js prerender rule). */}
        <Suspense fallback={null}>
          <DayPicker
            className="react-day-picker"
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              if (!date) return;
              onChange(toISODate(date));
              document.getElementById(popoverId)?.hidePopover();
            }}
          />
        </Suspense>
      </div>
    </>
  );
}
