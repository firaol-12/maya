/* Maya service worker.
 *
 * What it caches:
 *  - /_next/static/*            cache first (file names change on every build, so they never go stale)
 *  - icons, brand, images, 3D models, MediaPipe files
 *                               stale-while-revalidate (fast, refreshed in the background)
 *  - shop pages (/, /products/*, /cart)
 *                               network first, cached copy when offline
 *  - anything else that is a page: network only, with an offline page when there is no connection
 *
 * What it never caches: API routes (including ad events and auth), POST requests, the seller
 * dashboard, sign-in/sign-up, checkout, and seller uploads. Webcam frames never pass through here:
 * face tracking runs entirely in the browser.
 *
 * Bump VERSION to drop every old cache on the next deploy.
 */
const VERSION = "v1";
const STATIC_CACHE = `maya-static-${VERSION}`;
const ASSET_CACHE = `maya-assets-${VERSION}`;
const PAGE_CACHE = `maya-pages-${VERSION}`;
const KEEP = [STATIC_CACHE, ASSET_CACHE, PAGE_CACHE];

const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/icons/favicon-32.png",
];

/** Limits so the caches can't grow without bound. */
const MAX_PAGES = 40;
const MAX_ASSETS = 150;

/** Shop pages that are safe to keep offline (no seller or account data). */
const CACHEABLE_PAGE = /^\/(?:products\/[^/]+|cart)?$/;
/** Never touched by the service worker, not even for the offline fallback. */
const NEVER = /^\/(?:api|uploads)(?:\/|$)/;
/** Cross-origin files that are public and safe to cache: MediaPipe runtime and models, Draco decoder. */
const CACHEABLE_CROSS_ORIGIN = [
  "https://cdn.jsdelivr.net/npm/@mediapipe/",
  "https://storage.googleapis.com/mediapipe-models/",
  "https://www.gstatic.com/draco/",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("maya-") && !KEEP.includes(n)).map((n) => caches.delete(n)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// The page asks the waiting worker to take over when the shopper clicks "Refresh" on the update banner.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    if (CACHEABLE_CROSS_ORIGIN.some((prefix) => request.url.startsWith(prefix))) {
      event.respondWith(staleWhileRevalidate(request, ASSET_CACHE, MAX_ASSETS));
    }
    return;
  }

  if (NEVER.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event, url));
    return;
  }

  // React Server Component payloads for client-side navigation: always fresh, never cached.
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  if (/^\/(?:icons|brand|images|models)\//.test(url.pathname) || url.pathname.startsWith("/_next/image")) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE, MAX_ASSETS));
  }
});

async function handleNavigation(event, url) {
  const cacheable = CACHEABLE_PAGE.test(url.pathname);
  try {
    const response = (await event.preloadResponse) || (await fetch(event.request));
    if (cacheable && response.ok && response.type === "basic") {
      const copy = response.clone();
      event.waitUntil(putAndTrim(PAGE_CACHE, event.request, copy, MAX_PAGES));
    }
    return response;
  } catch {
    if (cacheable) {
      const cached = await caches.match(event.request, { cacheName: PAGE_CACHE, ignoreSearch: true });
      if (cached) return cached;
    }
    const offline = await caches.match(OFFLINE_URL, { cacheName: STATIC_CACHE });
    return offline || new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request, { cacheName });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, max) {
  const cached = await caches.match(request, { cacheName });
  const network = fetch(request)
    .then(async (response) => {
      // Opaque cross-origin responses (status 0) are skipped: their real status is unknown.
      if (response.ok) await putAndTrim(cacheName, request, response.clone(), max);
      return response;
    })
    .catch(() => undefined);
  return cached || (await network) || new Response("", { status: 504 });
}

async function putAndTrim(cacheName, request, response, max) {
  const cache = await caches.open(cacheName);
  await cache.put(request, response);
  const keys = await cache.keys();
  // Oldest entries come first; drop them once the cache is over its limit.
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}
