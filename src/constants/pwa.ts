/** PWA settings shared by the manifest, the root layout and the install prompt. */

/** Coral red app color (same as `--brand-500` in the coral palette). Used for the app icon, splash and status bar. */
export const PWA_THEME_COLOR = "#f23f3f";
export const PWA_BACKGROUND_COLOR = "#ffffff";

export const PWA_NAME = "Maya — A tool to see";
export const PWA_SHORT_NAME = "Maya";

/** Path of the service worker in `public/`. It controls the whole site (scope "/"). */
export const SERVICE_WORKER_URL = "/sw.js";

/** localStorage key that remembers when the shopper dismissed the install banner. */
export const INSTALL_DISMISSED_KEY = "maya-install-dismissed";
/** Show the install banner again this long after it was dismissed. */
export const INSTALL_DISMISS_MS = 14 * 24 * 60 * 60 * 1000;
