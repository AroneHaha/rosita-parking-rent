import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-base-200 px-4 py-10">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <div className="card card-border w-full border-base-300 bg-base-100">
          <div className="card-body gap-6 p-6 sm:p-8">
            <Logo />
            <div className="text-center">
              <h1 className="text-2xl font-bold">Log in</h1>
              <p className="mt-1 text-sm text-base-content/70">
                Enter your email and password to continue.
              </p>
            </div>
            <LoginForm />
          </div>
        </div>

        <p className="text-center text-sm text-base-content/70">
          No account? Ask the owner to set one up for you.
        </p>
      </div>
    </main>
  );
}
