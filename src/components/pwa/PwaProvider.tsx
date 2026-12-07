"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Download, RefreshCw, Share, WifiOff, X } from "lucide-react";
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

const BANNER =
  "pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-brand-200 bg-white px-4 py-3 text-sm text-neutral-800 shadow-lg";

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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {offline && (
        <div role="status" className={BANNER}>
          <WifiOff className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
          <span className="flex-1">You&apos;re offline. Recently viewed pages and your cart still work.</span>
        </div>
      )}

      {waitingWorker && (
        <div role="status" className={BANNER}>
          <RefreshCw className="size-4 shrink-0 text-brand-500" aria-hidden="true" />
          <span className="flex-1">A new version of Maya is ready.</span>
          <button
            type="button"
            onClick={() => waitingWorker.postMessage({ type: "SKIP_WAITING" })}
            className="rounded-full bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
          >
            Refresh
          </button>
        </div>
      )}

      {showInstall && !waitingWorker && (
        <div role="dialog" aria-label="Install Maya" className={BANNER}>
          <Image src="/icons/icon-192.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Install Maya</p>
            {installEvent ? (
              <p className="text-xs text-neutral-500">Open it from your home screen like an app.</p>
            ) : (
              <p className="text-xs text-neutral-500">
                Tap <Share className="inline size-3.5 align-text-bottom" aria-label="Share" /> then
                &ldquo;Add to Home Screen&rdquo;.
              </p>
            )}
          </div>
          {installEvent && (
            <button
              type="button"
              onClick={() => void install()}
              className="flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Install
            </button>
          )}
          <button
            type="button"
            onClick={dismissInstall}
            aria-label="Dismiss"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-neutral-500 hover:bg-brand-50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
