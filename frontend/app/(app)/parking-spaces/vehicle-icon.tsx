import type { ReactNode } from "react";
import type { VehicleType } from "@/lib/tenants";

// shortcut: simple top-down placeholders drawn here; swap for the provided vehicle icons once they arrive (parking-space-layout.md §3).
// Each is drawn facing up; `horizontal` turns it 90° for the sideways C spaces.
// "lot" = light vehicle on the dark lot, "page" = dark vehicle on a white surface (the side panel).
const TONES = {
  lot: "[--vi-body:var(--color-base-200)] [--vi-part:var(--color-base-300)] [--vi-glass:var(--color-neutral)]",
  page: "[--vi-body:var(--color-neutral)] [--vi-part:color-mix(in_oklab,var(--color-neutral)_55%,white)] [--vi-glass:var(--color-base-300)]",
};
const ICONS: Record<VehicleType, { w: number; h: number; body: ReactNode }> = {
  // Car: hood, windshield, roof, rear window, mirrors.
  "4": {
    w: 40,
    h: 72,
    body: (
      <>
        <rect x="0" y="22" width="4" height="6" rx="1.5" className="fill-(--vi-part)" />
        <rect x="36" y="22" width="4" height="6" rx="1.5" className="fill-(--vi-part)" />
        <rect x="3" y="2" width="34" height="68" rx="9" className="fill-(--vi-body)" />
        <path d="M8 20q12-5 24 0l-2 11H10z" className="fill-(--vi-glass)" />
        <rect x="10" y="33" width="20" height="20" rx="3" className="fill-(--vi-part)" />
        <path d="M10 55h20l2 8q-12 4-24 0z" className="fill-(--vi-glass)" />
      </>
    ),
  },
  // Tricycle: motorcycle on the left with its front wheel sticking out, sidecar under one roof.
  "3": {
    w: 40,
    h: 60,
    body: (
      <>
        <rect x="8" y="1" width="5" height="11" rx="2" className="fill-(--vi-part)" />
        <rect x="2" y="9" width="17" height="3" rx="1.5" className="fill-(--vi-body)" />
        <rect x="2" y="12" width="36" height="46" rx="5" className="fill-(--vi-body)" />
        <path d="M5 16h30v5H5z" className="fill-(--vi-glass)" />
        <rect x="21" y="25" width="13" height="28" rx="2" className="fill-(--vi-part)" />
      </>
    ),
  },
  // Motorcycle: front wheel, handlebar, tank and seat, rear wheel.
  "2": {
    w: 20,
    h: 48,
    body: (
      <>
        <rect x="8" y="1" width="4" height="10" rx="2" className="fill-(--vi-part)" />
        <rect x="1" y="10" width="18" height="3" rx="1.5" className="fill-(--vi-body)" />
        <rect x="5" y="13" width="10" height="25" rx="5" className="fill-(--vi-body)" />
        <rect x="8" y="37" width="4" height="10" rx="2" className="fill-(--vi-part)" />
      </>
    ),
  },
};

export function VehicleIcon({ type, horizontal = false, tone = "lot" }: { type: VehicleType; horizontal?: boolean; tone?: keyof typeof TONES }) {
  const { w, h, body } = ICONS[type];
  return (
    <svg viewBox={horizontal ? `0 0 ${h} ${w}` : `0 0 ${w} ${h}`} className={`h-full w-full ${TONES[tone]}`} aria-hidden="true">
      {/* translate + rotate maps the upright drawing onto the sideways box: (x, y) → (h − y, x). */}
      <g transform={horizontal ? `translate(${h} 0) rotate(90)` : undefined}>{body}</g>
    </svg>
  );
}
