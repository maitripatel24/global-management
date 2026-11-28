"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestResetCode, resetPasswordWithCode, verifyResetCode } from "@/app/actions/passwordReset";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/PasswordInput";

const fieldClass =
  "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none";
const buttonClass =
  "w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50";

export default function ForgotPasswordPage() {
  const [codeState, requestAction, requesting] = useActionState(requestResetCode, undefined);
  const [verifyState, verifyAction, verifying] = useActionState(verifyResetCode, undefined);
  const [resetState, resetAction, resetting] = useActionState(resetPasswordWithCode, undefined);
  // Controlled so a wrong code doesn't clear what was typed
  const [code, setCode] = useState("");

  const email = codeState?.email;
  const verifiedCode = verifyState?.code;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Logo className="h-8 w-8 rounded-lg" />
          <h1 className="text-xl font-semibold text-slate-900">Office Manager</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">Forgot your password?</p>

        {resetState?.success ? (
          <p className="mt-6 rounded-md border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
            Your password has been changed. You can sign in with the new one now.
          </p>
        ) : !email ? (
          <form action={requestAction} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">Enter your email and we will send you a 6-digit code.</p>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input id="email" name="email" type="email" required autoComplete="email" className={fieldClass} />
            </div>
            {codeState?.error && <p className="text-sm text-red-600">{codeState.error}</p>}
            <button type="submit" disabled={requesting} className={buttonClass}>
              {requesting ? "Sending..." : "Send code"}
            </button>
          </form>
        ) : !verifiedCode ? (
          <>
            <form action={verifyAction} className="mt-6 space-y-4">
              <p className="text-sm text-slate-600">
                If <span className="font-medium text-slate-900">{email}</span> has an account, a code is on its way.
                Check your inbox and spam folder. It works for 10 minutes.
              </p>
              <input type="hidden" name="email" value={email} />
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-slate-700">
                  6-digit code
                </label>
                <input
                  id="code"
                  name="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={7}
                  required
                  className={`${fieldClass} tracking-widest`}
                />
              </div>
              {verifyState?.error && <p className="text-sm text-red-600">{verifyState.error}</p>}
              <button type="submit" disabled={verifying} className={buttonClass}>
                {verifying ? "Checking..." : "Verify code"}
              </button>
            </form>
            <form action={requestAction} className="mt-3 text-center">
              <input type="hidden" name="email" value={email} />
              <button type="submit" disabled={requesting} className="text-sm text-slate-600 underline">
                {requesting ? "Sending..." : "Send the code again (wait 1 minute)"}
              </button>
            </form>
          </>
        ) : (
          <form action={resetAction} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">Code confirmed. Choose your new password.</p>
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="code" value={verifiedCode} />
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">
                New password <span className="font-normal text-slate-400">(at least 8 characters)</span>
              </label>
              <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" minLength={8} />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                Confirm new password
              </label>
              <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" minLength={8} />
            </div>
            {resetState?.error && <p className="text-sm text-red-600">{resetState.error}</p>}
            <button type="submit" disabled={resetting} className={buttonClass}>
              {resetting ? "Saving..." : "Change password"}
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
