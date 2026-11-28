"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import { Logo } from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Logo className="h-8 w-8 rounded-lg" />
          <h1 className="text-xl font-semibold text-slate-900">Office Manager</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">Forgot your password?</p>

        {state?.success ? (
          <p className="mt-6 rounded-md border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
            Request sent. If that account exists, your admin has been told and will give you a new password. You can
            change it after signing in by clicking your name.
          </p>
        ) : (
          <form action={formAction} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">
              Enter your email or phone number and your admin will set a new password for you.
            </p>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <div>
              <label htmlFor="identifier" className="block text-sm font-medium text-slate-700">
                Email or Phone
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                required
                autoComplete="username"
                placeholder="you@example.com or 9876543210"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>
            {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {pending ? "Sending..." : "Ask my admin to reset it"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-500">
          <Link href="/login" className="font-medium text-slate-900 underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
