"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }

    // By default browsers bypass the HTTP cache and request sw.js again on every page load.
    // With `updateViaCache: "all"` they respect its max-age instead, which is one day, see next.config.mjs.
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "all" }).catch((error) => {
      console.error("failed to register the service worker", error);
    });
  }, []);

  return null;
}
