"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/logo";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

// Routes from the module docs in docs/business/modules. Only /dashboard exists so far.
// shortcut: Account Management (Super Admin only) is left out until there is a logged-in user with a role.
const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />,
  },
  {
    href: "/tenants",
    label: "Tenants",
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
        <circle cx="9" cy="7" r="4" />
      </>
    ),
  },
  {
    href: "/parking-spaces",
    label: "Parking Spaces",
    icon: <path d="M5 17V11l2-5h10l2 5v6zM5 11h14M7 17v2M17 17v2M8 14h.01M16 14h.01" />,
  },
  {
    href: "/revenue",
    label: "Revenue",
    icon: <path d="M3 21h18M6 17v-6M11 17V5M16 17v-9M21 17v-4" />,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (
      <>
        <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
        <circle cx="15" cy="6" r="2" />
        <circle cx="9" cy="12" r="2" />
        <circle cx="17" cy="18" r="2" />
      </>
    ),
  },
];

// `bell` is the notification bell; it is passed in because it reads the tenant store, which lives in app/(app).
export function AppShell({ children, bell }: { children: ReactNode; bell?: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const logoutDialog = useRef<HTMLDialogElement>(null);
  const close = () => setOpen(false);

  function logOut() {
    logoutDialog.current?.close();
    close();
    // shortcut: no session yet, so logging out only returns to the login page; call the logout endpoint once auth exists.
    router.replace("/login");
  }

  return (
    <div className="drawer h-dvh grid-rows-1 lg:drawer-open">
      <input id="app-drawer" type="checkbox" className="drawer-toggle" checked={open} onChange={(e) => setOpen(e.target.checked)} />

      {/* min-w-0: a grid item otherwise grows to fit wide content (like a table) and pushes the page past the screen edge. */}
      <div className="drawer-content relative flex min-h-0 min-w-0 flex-col overflow-y-auto bg-base-200">
        {/* Top bar only on small screens, where the sidebar is hidden. */}
        <header className="navbar gap-2 border-b border-base-300 bg-base-100 px-4 lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="btn btn-square" aria-label="Open menu" aria-controls="app-sidebar" aria-expanded={open}>
            <Icon>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </Icon>
          </button>
          <Link href="/dashboard" className="flex items-center gap-2 text-primary">
            <LogoMark size={28} />
            <span className="text-lg font-bold">Rosita Parking</span>
          </Link>
        </header>

        {/* One bell for every size: phones, at the right end of the top bar; lg, floating in the page's top-right corner (scrolls with the page). */}
        <div className="absolute top-3 right-4 z-10 lg:top-5 lg:right-8">{bell}</div>

        {children}
      </div>

      <div className="drawer-side z-20">
        <label htmlFor="app-drawer" aria-label="Close menu" className="drawer-overlay" />
        <aside id="app-sidebar" className="flex min-h-full w-64 flex-col border-r border-base-300 bg-base-100">
          <Link href="/dashboard" onClick={close} className="flex items-center gap-2 px-5 py-5 text-primary">
            <LogoMark size={32} />
            <span className="text-lg font-bold">Rosita Parking</span>
          </Link>

          <nav aria-label="Main" className="grow">
            <ul className="menu w-full gap-1 px-3">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={`gap-3 py-2.5 ${active ? "bg-primary font-semibold text-primary-content" : ""}`}
                    >
                      <Icon>{item.icon}</Icon>
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-base-300 p-4">
            <button type="button" onClick={() => logoutDialog.current?.showModal()} className="btn btn-block">
              Log out
            </button>
          </div>
        </aside>
      </div>

      <dialog ref={logoutDialog} className="modal" aria-labelledby="logout-title">
        <div className="modal-box max-w-sm">
          <h2 id="logout-title" className="text-lg font-bold">
            Log out?
          </h2>
          <p className="py-3 text-sm text-base-content/70">You&apos;ll need your email and password to log back in.</p>
          <div className="modal-action">
            <form method="dialog">
              <button className="btn">Cancel</button>
            </form>
            <button type="button" onClick={logOut} className="btn btn-primary">
              Log out
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Cancel">Cancel</button>
        </form>
      </dialog>
    </div>
  );
}
