"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Chromium's install prompt event (not in the standard DOM types). */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Captured as early as possible and shared by every button on the page.
let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of the browser's mini bar
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", l);
  return () => {
    listeners.delete(l);
    mq.removeEventListener("change", l);
  };
};
/** Already running as an installed app, or just installed: nothing to offer. */
const isInstalled = () =>
  installed ||
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const canPrompt = () => deferred !== null;

type Platform = "ios" | "android" | "mac-safari" | "other";
function platform(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return "mac-safari";
  return "other";
}

const STEPS: Record<Platform, React.ReactNode> = {
  ios: (
    <>
      Tap <ShareIcon /> <b>Share</b> in Safari&apos;s toolbar, then <b>Add to Home Screen</b>.
    </>
  ),
  android: (
    <>
      Open your browser&apos;s <b>⋮ menu</b> and choose <b>Add to Home screen</b> or <b>Install app</b>.
    </>
  ),
  "mac-safari": (
    <>
      In the menu bar choose <b>File</b>, then <b>Add to Dock</b>.
    </>
  ),
  other: (
    <>
      Open your browser&apos;s menu and choose <b>Install Pocketbox</b> or <b>Add to Home screen</b>. Chrome and
      Edge show it in the address bar too.
    </>
  ),
};

/** "Add to home screen": installs Pocketbox as an app, or explains how where the browser can't prompt. */
export default function InstallButton({
  className = "",
  label = "Add to home screen",
  align = "start",
}: {
  className?: string;
  label?: string;
  /** which edge of the button the help card lines up with */
  align?: "start" | "end";
}) {
  const hidden = useSyncExternalStore(subscribe, isInstalled, () => false);
  const prompt = useSyncExternalStore(subscribe, canPrompt, () => false);
  const [help, setHelp] = useState<Platform | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!help) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !wrap.current?.contains(e.target as Node)) setHelp(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [help]);

  if (hidden) return null;

  const onClick = async () => {
    if (prompt && deferred) {
      const ev = deferred;
      deferred = null; // a prompt can only be used once
      notify();
      await ev.prompt();
      await ev.userChoice;
      return;
    }
    setHelp((h) => (h ? null : platform()));
  };

  return (
    <span className={`install install--${align}`} ref={wrap} data-no-sound>
      <button type="button" className={className} onClick={onClick} aria-expanded={help ? true : undefined}>
        <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <rect x="4" y="1.5" width="8" height="13" rx="2" />
          <path d="M8 5.5v5M5.5 8h5" />
        </svg>
        {label}
      </button>
      {help && (
        <span className="install__help" role="dialog" aria-label="How to add Pocketbox to your home screen">
          <Image src="/icon-192.png" alt="" width={40} height={40} />
          <span>
            <b className="install__title">Get Pocketbox on your home screen</b>
            <span className="install__steps">{STEPS[help]}</span>
            <span className="install__note">It opens straight into the kit, full screen, and works offline.</span>
          </span>
        </span>
      )}
    </span>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ verticalAlign: "-2px" }} aria-hidden>
      <path d="M8 1.5v8.5M5 4.5l3-3 3 3M4 7H3v7.5h10V7h-1" />
    </svg>
  );
}
