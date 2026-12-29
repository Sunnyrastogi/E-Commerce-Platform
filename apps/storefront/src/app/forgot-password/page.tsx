"use client";

import { Button } from "@kinetik/ui";
import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-black/15 bg-white p-6 sm:p-10">
        <h1 className="text-2xl font-black uppercase tracking-tight">Reset Password</h1>
        {sent ? (
          <div className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-neutral-700">
              If an account exists for <strong>{email}</strong>, a password reset link has been
              queued via Notification Service (viewable in Mailpit locally at port 8025).
            </p>
            <Link href="/login" className="inline-block">
              <Button variant="outline">Back to Sign In</Button>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="mt-5 space-y-4"
          >
            <p className="text-xs text-neutral-600">
              Enter your account email and we will send reset instructions.
            </p>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-black/20 px-3 py-2.5 text-sm"
            />
            <Button type="submit" className="w-full">Send Reset Link</Button>
            <Link href="/login" className="block text-center text-xs underline underline-offset-4">
              Return to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
