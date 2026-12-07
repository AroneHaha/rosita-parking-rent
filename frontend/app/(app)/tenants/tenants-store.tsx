"use client";

import { createContext, use, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { sampleTenants, todayISO, type Tenant } from "@/lib/tenants";

// shortcut: tenants live in memory (sample data, lost on reload) until the tenants API exists;
// then this provider goes away and the pages fetch from the backend instead.

type TenantsStore = {
  today: string | null; // null while rendering on the server, so dates never mismatch on hydration
  tenants: Tenant[] | null;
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
  const [changed, setChanged] = useState<Tenant[] | null>(null);
  const [flash, setFlash] = useState("");
  const tenants = changed ?? seed;

  const store: TenantsStore = {
    today,
    tenants,
    add: (tenant) =>
      setChanged((prev) => {
        const list = prev ?? seed ?? [];
        return [...list, { ...tenant, id: Math.max(0, ...list.map((t) => t.id)) + 1 }];
      }),
    update: (tenant) => setChanged((prev) => (prev ?? seed ?? []).map((t) => (t.id === tenant.id ? tenant : t))),
    remove: (id) => setChanged((prev) => (prev ?? seed ?? []).filter((t) => t.id !== id)),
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
