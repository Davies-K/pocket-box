"use client";

import { useEffect } from "react";

/** Registers the offline service worker in production. In development it would serve stale code. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(async () => {
        // The scripts and styles of this first visit loaded before the worker was running, so the
        // worker never saw them. Cache them now, so the kit also works the first time it's opened offline.
        const urls = performance
          .getEntriesByType("resource")
          .map((e) => e.name)
          .filter((u) => u.startsWith(`${location.origin}/_next/static/`));
        const cache = await caches.open("pocketbox-v1");
        await Promise.all(urls.map((u) => cache.match(u).then((hit) => (hit ? undefined : cache.add(u)))));
      })
      .catch(() => {});
  }, []);
  return null;
}
