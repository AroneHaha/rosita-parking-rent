import { TenantsProvider } from "./tenants-store";

export default function TenantsLayout({ children }: LayoutProps<"/tenants">) {
  return <TenantsProvider>{children}</TenantsProvider>;
}
