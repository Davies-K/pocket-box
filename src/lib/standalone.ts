import { useSyncExternalStore } from "react";

/** True when Pocketbox is running as an installed app (opened from the home screen or dock). */
export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function subscribe(onChange: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function useStandalone() {
  return useSyncExternalStore(subscribe, isStandalone, () => false);
}
