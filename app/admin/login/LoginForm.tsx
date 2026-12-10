"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="mt-6 flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Password</span>
        <input name="password" type="password" required autoFocus autoComplete="current-password" className="field" />
      </label>
      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
