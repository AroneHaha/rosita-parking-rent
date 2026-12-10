import { AppShell } from "@/components/app-shell";
import { NotificationBell } from "./notification-bell";
import { TenantsProvider } from "./tenants/tenants-store";

// Tenants and Parking Spaces share one tenant store, so a vehicle moved on the map shows its new space in the tenants list.
// It wraps the shell too, because the notification bell in the shell reads it.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <TenantsProvider>
      <AppShell bell={<NotificationBell />}>{children}</AppShell>
    </TenantsProvider>
  );
}
