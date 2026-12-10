"use client";

import { createContext, use, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { closePlacement, fullName, openPlacement, samplePlacements, sampleTenants, todayISO, type Placement, type Tenant } from "@/lib/tenants";

// shortcut: tenants live in memory (sample data, lost on reload) until the tenants API exists;
// then this provider goes away and the pages fetch from the backend instead.

type TenantsStore = {
  today: string | null; // null while rendering on the server, so dates never mismatch on hydration
  tenants: Tenant[] | null;
  placements: Placement[] | null; // every stay in a space, kept after a move or a removal
  add: (tenant: Omit<Tenant, "id">) => void;
  update: (tenant: Tenant) => void;
  remove: (id: number) => void;
  flash: string;
  setFlash: (message: string) => void;
};

const TenantsContext = createContext<TenantsStore | null>(null);

const noopSubscribe = () => () => {};

export function useToday() {
  return useSyncExternalStore(noopSubscribe, todayISO, () => null);
}

export function TenantsProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const seed = useMemo(() => (today ? sampleTenants(today) : null), [today]);
  const placementSeed = useMemo(() => (today && seed ? samplePlacements(seed, today) : null), [today, seed]);
  const [changed, setChanged] = useState<Tenant[] | null>(null);
  const [changedPlacements, setChangedPlacements] = useState<Placement[] | null>(null);
  const [flash, setFlash] = useState("");
  const tenants = changed ?? seed;
  const placements = changedPlacements ?? placementSeed;
  const day = () => today ?? todayISO(); // handlers only run in the browser, after today is known

  // The history follows the tenant changes: a new tenant starts a stay, a space change ends one and starts the next, a removal ends it.
  const changeHistory = (fn: (list: Placement[]) => Placement[]) => setChangedPlacements((prev) => fn(prev ?? placementSeed ?? []));

  const store: TenantsStore = {
    today,
    tenants,
    placements,
    add: (tenant) => {
      const list = tenants ?? [];
      const created = { ...tenant, id: Math.max(0, ...list.map((t) => t.id)) + 1 };
      setChanged([...list, created]);
      changeHistory((h) => openPlacement(h, created, created.startDate < day() ? created.startDate : day()));
    },
    update: (tenant) => {
      const before = tenants?.find((t) => t.id === tenant.id);
      setChanged((prev) => (prev ?? seed ?? []).map((t) => (t.id === tenant.id ? tenant : t)));
      if (before && before.space !== tenant.space) changeHistory((h) => openPlacement(closePlacement(h, tenant.id, day(), tenant.space), tenant, day()));
      // An edited name or plate shows on the current stay; past stays keep what was true then.
      else if (before && (fullName(before) !== fullName(tenant) || before.plate !== tenant.plate))
        changeHistory((h) => h.map((p) => (p.tenantId === tenant.id && !p.to ? { ...p, name: fullName(tenant), plate: tenant.plate } : p)));
    },
    remove: (id) => {
      setChanged((prev) => (prev ?? seed ?? []).filter((t) => t.id !== id));
      changeHistory((h) => closePlacement(h, id, day()));
    },
    flash,
    setFlash,
  };

  return <TenantsContext value={store}>{children}</TenantsContext>;
}

export function useTenants() {
  const store = use(TenantsContext);
  if (!store) throw new Error("useTenants must be used inside TenantsProvider");
  return store;
}
