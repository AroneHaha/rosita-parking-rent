import Link from "next/link";
import { LogoMark } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-base-200 px-4 py-10 text-center">
      <span className="text-primary">
        <LogoMark size={40} />
      </span>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-sm text-base-content/70">This page doesn&apos;t exist yet, or the link is wrong.</p>
      <Link href="/dashboard" className="btn btn-primary">
        Go to dashboard
      </Link>
    </main>
  );
}
