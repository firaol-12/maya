"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw, Share, WifiOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { INSTALL_DISMISSED_KEY, INSTALL_DISMISS_MS, SERVICE_WORKER_URL } from "@/constants/pwa";

/** Chrome/Edge/Android event that lets the page show its own "Install" button. Not in the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, but has touch.
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(window.localStorage.getItem(INSTALL_DISMISSED_KEY));
    return Number.isFinite(at) && Date.now() - at < INSTALL_DISMISS_MS;
  } catch {
    return false;
  }
}

/** Small floating pill: glassy white, slides up from the bottom. */
const PILL =
  "pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-white/60 bg-white/85 px-3 py-2 text-xs font-medium text-neutral-800 shadow-[0_8px_30px_rgb(0_0_0/0.12)] ring-1 ring-black/5 backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 duration-300";

/**
 * PWA features for the whole app: registers the service worker, offers an "Install Maya" banner
 * (with Add to Home Screen steps on iPhone and iPad), shows when a new version is ready, and tells
 * the shopper when they go offline.
 */
export function PwaProvider(): React.JSX.Element | null {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [offline, setOffline] = useState(false);

  // Service worker. Skipped in development, where it would fight with hot reload.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let reloading = false;

    const watch = (registration: ServiceWorkerRegistration): void => {
      if (registration.waiting && navigator.serviceWorker.controller) setWaitingWorker(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          // A new version is installed and an old one still controls the page: offer a refresh.
          if (worker.state === "installed" && navigator.serviceWorker.controller) setWaitingWorker(worker);
        });
      });
    };

    const onControllerChange = (): void => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };

    navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .then(watch)
      .catch((error: unknown) => console.error("[Maya] Service worker registration failed:", error));
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, []);

  // Install banner.
  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    const onBeforeInstall = (e: Event): void => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = (): void => {
      setInstallEvent(null);
      setShowIosHint(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    // Safari on iOS has no install event, so explain the Share menu instead (after a short delay).
    const iosTimer = isIos() ? window.setTimeout(() => setShowIosHint(true), 4000) : undefined;

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(iosTimer);
    };
  }, []);

  // Offline notice.
  useEffect(() => {
    const update = (): void => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const dismissInstall = (): void => {
    setInstallEvent(null);
    setShowIosHint(false);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    } catch {
      // Storage blocked: the banner may show again next visit.
    }
  };

  const install = async (): Promise<void> => {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "dismissed") dismissInstall();
    else setInstallEvent(null);
  };

  const showInstall = Boolean(installEvent) || showIosHint;
  if (!showInstall && !waitingWorker && !offline) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-end sm:p-5">
      {offline && (
        <div role="status" className={PILL}>
          <WifiOff className="size-3.5 shrink-0 text-brand-500" aria-hidden="true" />
          <span>You&apos;re offline</span>
        </div>
      )}

      {waitingWorker && (
        <div role="status" className={PILL}>
          <RefreshCw className="size-3.5 shrink-0 text-brand-500" aria-hidden="true" />
          <span>New version ready</span>
          <button
            type="button"
            onClick={() => waitingWorker.postMessage({ type: "SKIP_WAITING" })}
            className="ml-1 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
          >
            Refresh
          </button>
        </div>
      )}

      {showInstall && !waitingWorker && (
        <div role="dialog" aria-label="Install the Maya app" className={cn(PILL, "py-1.5 pl-1.5 pr-1.5")}>
          <Image src="/icons/icon-192.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-full" />
          <p className="min-w-0 leading-tight">
            <span className="block text-xs font-semibold text-neutral-900">Get the Maya app</span>
            <span className="block text-[11px] text-neutral-500">
              {installEvent ? (
                "Faster try-ons, works offline"
              ) : (
                <>
                  Tap <Share className="inline size-3 align-[-2px]" aria-label="Share" /> then &ldquo;Add to Home Screen&rdquo;
                </>
              )}
            </span>
          </p>
          {installEvent && (
            <button
              type="button"
              onClick={() => void install()}
              className="ml-1 flex shrink-0 items-center gap-1 rounded-full bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Install
            </button>
          )}
          <button
            type="button"
            onClick={dismissInstall}
            aria-label="Not now"
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
