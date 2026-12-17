"use client";

import { useLayoutEffect } from "react";

// Back and forward keep the reader's old place; only a new visit starts at the top.
let wentBack = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    wentBack = true;
  });
}

/** Opens a story at its top, so reading starts with the title. Links to a section (#heading) still jump there. */
export function StartAtTop() {
  useLayoutEffect(() => {
    if (wentBack) {
      wentBack = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  return null;
}
