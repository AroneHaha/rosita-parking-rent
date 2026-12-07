import type { Metadata } from "next";
import { TenantsList } from "./tenants-list";

export const metadata: Metadata = {
  title: "Tenants",
};

export default function TenantsPage() {
  return (
    <main className="flex w-full flex-1 flex-col px-4 py-6 md:min-h-0 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold">Tenants</h1>
        <p className="mt-1 text-sm text-base-content/70">Everyone renting a parking space, and when they need to renew.</p>
      </div>
      <TenantsList />
    </main>
  );
}
