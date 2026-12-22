/**
 * Every deploy replaces the hashed files in `/assets`. A tab opened before it still runs the old
 * bundle, and the first page it has not opened yet asks for a chunk that is gone (404):
 * «Failed to fetch dynamically imported module». Only the new `index.html` cures that, so the page
 * reloads itself — once in a while, so a deploy that is really broken cannot loop.
 */
const RELOADED_AT = 'uz-stale-build-reload';
const LOOP_WINDOW_MS = 30_000;

/** Messages of a failed dynamic import or chunk preload, in Chrome, Firefox and Safari. */
const STALE_BUILD =
  /dynamically imported module|importing a module script failed|unable to preload css|loading (css )?chunk .* failed/i;

export function isStaleBuildError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return STALE_BUILD.test(message);
}

/** Pause between checks while the server is restarting. */
const SERVER_POLL_MS = 1_500;

/**
 * Resolves once the server gives out the page again. While a deploy swaps the container the proxy
 * answers 502 for a few seconds: a reload at that moment would leave the user on its bare error page.
 */
async function serverReady(): Promise<void> {
  for (;;) {
    try {
      const page = await fetch(window.location.href, { method: 'HEAD', cache: 'no-store' });
      if (page.ok) return;
    } catch {
      // offline or the connection was refused: ask again
    }
    await new Promise((resolve) => window.setTimeout(resolve, SERVER_POLL_MS));
  }
}

let reloading = false;

/**
 * Loads the current build as soon as the server is up; false when the page already did so moments
 * ago (a broken deploy).
 */
export function reloadForNewBuild(): boolean {
  if (reloading) return true;
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) < LOOP_WINDOW_MS) return false;
  } catch {
    // storage blocked: one reload per page life is still safe
  }
  reloading = true;
  void serverReady().then(() => {
    try {
      sessionStorage.setItem(RELOADED_AT, String(Date.now()));
    } catch {
      // see above
    }
    window.location.reload();
  });
  return true;
}

/**
 * A failed route import lets the router move to the page that was clicked and show `ErrorScreen`,
 * which reloads there — on the new address. This delay only catches imports no route screen reports.
 */
const FALLBACK_DELAY_MS = 1_000;

/**
 * Call once at start-up. Vite dispatches `vite:preloadError` for any failed `import()`: routes,
 * dictionaries, maps. The error still reaches the screen that asked, which says the app is updating.
 */
export function installStaleBuildReload() {
  window.addEventListener('vite:preloadError', () => {
    window.setTimeout(reloadForNewBuild, FALLBACK_DELAY_MS);
  });
}
