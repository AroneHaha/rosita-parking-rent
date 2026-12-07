import type { Metadata } from "next";
import Link from "next/link";
import { NewTenantForm } from "./new-tenant-form";

export const metadata: Metadata = {
  title: "Add tenant",
};

export default function NewTenantPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Link href="/tenants" className="link link-hover text-sm text-base-content/70">
        Back to tenants
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Add tenant</h1>
      <p className="mt-1 text-sm text-base-content/70">The rental fee and expiration date fill in from the vehicle type and plan.</p>
      <NewTenantForm />
    </main>
  );
}
