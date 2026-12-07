import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <main className="w-full flex-1 px-4 py-8 lg:px-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-1 text-sm text-base-content/70">
        Parking, renewals and today&apos;s payments will show here once the backend is ready.
      </p>
    </main>
  );
}
