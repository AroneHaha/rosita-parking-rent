import { AppShell } from "@/components/app-shell";
import { TenantsProvider } from "./tenants/tenants-store";

// Tenants and Parking Spaces share one tenant store, so a vehicle moved on the map shows its new space in the tenants list.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell>
      <TenantsProvider>{children}</TenantsProvider>
    </AppShell>
  );
}
