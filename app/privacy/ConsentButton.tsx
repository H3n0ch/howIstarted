"use client";

import { resetAnalyticsConsent } from "../components/Analytics";

export function ConsentButton() {
  return (
    <button type="button" onClick={resetAnalyticsConsent} className="font-semibold underline">
      Change your cookie choice
    </button>
  );
}
