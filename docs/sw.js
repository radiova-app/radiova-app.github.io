// Radiova service worker.
//
// The build (scripts/sw-build-version.mjs, run from astro.config.mjs) replaces the two
// quoted markers below in dist/sw.js: the cache version is a hash of the built output and the
// asset list names every built script and style. Because the file differs on every build with
// changed assets, browsers install the new worker, which pre-caches one consistent set of
// pages and assets and removes the caches of older deployments.
const BUILD_VERSION = '91e85be618';
const PRECACHE_ASSETS = '/_astro/AnalyticsPage.astro_astro_type_script_index_0_lang.BaVbPF5H.js,/_astro/AppShell.SdZBwhJU.css,/_astro/AppShell.astro_astro_type_script_index_0_lang.rz6PN0bl.js,/_astro/AppShell.astro_astro_type_script_index_1_lang.BJBGmNf8.js,/_astro/AppShell.astro_astro_type_script_index_3_lang.CY-0QLpW.js,/_astro/AppShell.astro_astro_type_script_index_4_lang.CE-WgcGb.js,/_astro/ClientRouter.astro_astro_type_script_index_0_lang.CARLn6B5.js,/_astro/DownloadsPage.astro_astro_type_script_index_0_lang.D4NNcTQ8.js,/_astro/PlaylistsPage.astro_astro_type_script_index_0_lang.BRxsxF3Q.js,/_astro/SettingsPage.astro_astro_type_script_index_0_lang.YgVLCegK.js,/_astro/analytics.BgBm3WfW.js,/_astro/audio.BELZlHIt.js,/_astro/auth-bridge-run.Dkh5Ffb8.js,/_astro/auth-init.Dxt5q5q4.js,/_astro/client.C5tmiID1.js,/_astro/consent.DRpYfVcM.js,/_astro/constants.B3ygDZHg.js,/_astro/dashboard.Br5Pz5Pl.js,/_astro/db.Cev5LfWd.js,/_astro/document-ready.Dpi2vX3g.js,/_astro/dom.Bqadde5Z.js,/_astro/format.rzu20cJ8.js,/_astro/i18n-dict-de.Cf8kxey3.js,/_astro/i18n-dict-uk.DAXlqJPl.js,/_astro/i18n.QKEffYyK.js,/_astro/index.astro_astro_type_script_index_0_lang.6N27oWz1.js,/_astro/index.astro_astro_type_script_index_0_lang.EFnLJQ87.js,/_astro/index.astro_astro_type_script_index_0_lang.dbCd8NwX.js,/_astro/index.astro_astro_type_script_index_0_lang.kbqmraJq.js,/_astro/player.68xFOPbz.js,/_astro/playlist.CF6m11Td.js,/_astro/preload-helper.DygEbaNj.js,/_astro/privacy.astro_astro_type_script_index_0_lang.BK5SRC2S.js,/_astro/privacy.astro_astro_type_script_index_0_lang.CRYtY8kq.js,/_astro/privacy.astro_astro_type_script_index_0_lang.CTA0ziGL.js,/_astro/pwa.D4tsLoVo.js,/_astro/refresh-on-sync.CpaXftnU.js,/_astro/release-info.ByBS71ma.js,/_astro/release-info.D45Cfzhc.js,/_astro/reset-data.C9s2YoGH.js,/_astro/rolldown-runtime.DK3Fl9T5.js,/_astro/settings.D5jmscic.js,/_astro/site.meamUlOg.js,/_astro/src.CuxETUnq.js,/_astro/src.fEcfiCxo.js,/_astro/station-prefs.BN4mpKEx.js,/_astro/telemetry.BTMy_f83.js,/_astro/telemetry.DNiHrmwd.js,/_astro/unavailable-stations.CKJGAeJF.js';

const CACHE_PREFIX = 'radiova-';
const CACHE = cacheNameFor(BUILD_VERSION);

// Pages are pre-cached under their canonical URL WITH the trailing slash (the site is built as
// directories and the host redirects `/privacy` to `/privacy/`). Pre-caching `/privacy` would store
// a redirected response under a key that no link uses and that a navigation cannot be given.
const STATIC_URLS = [
  '/',
  '/playlists/',
  '/settings/',
  '/analytics/',
  '/profile/',
  '/downloads/',
  '/about/',
  '/help/',
  '/privacy/',
  '/terms/',
  '/uk/',
  '/uk/playlists/',
  '/uk/settings/',
  '/uk/analytics/',
  '/uk/profile/',
  '/uk/downloads/',
  '/uk/about/',
  '/uk/help/',
  '/uk/privacy/',
  '/uk/terms/',
  '/de/',
  '/de/playlists/',
  '/de/settings/',
  '/de/analytics/',
  '/de/profile/',
  '/de/downloads/',
  '/de/about/',
  '/de/help/',
  '/de/privacy/',
  '/de/terms/',
  '/manifest.webmanifest',
  '/icons/favicon-32.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-192-maskable.png',
  '/icons/icon-512-maskable.png',
];

const PAGE_PATHS = [
  '/', '/uk', '/de',
  '/playlists', '/settings', '/analytics', '/profile', '/downloads', '/about', '/help', '/privacy', '/terms', '/support',
  '/uk/playlists', '/uk/settings', '/uk/analytics', '/uk/profile', '/uk/downloads', '/uk/about', '/uk/help', '/uk/privacy', '/uk/terms', '/uk/support',
  '/de/playlists', '/de/settings', '/de/analytics', '/de/profile', '/de/downloads', '/de/about', '/de/help', '/de/privacy', '/de/terms', '/de/support',
];

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(selectStaleCaches(keys, CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const strategy = decideStrategy(event.request, self.location.origin);
  if (strategy === 'bypass') return;

  if (strategy === 'asset' || strategy === 'static') {
    event.respondWith(cacheFirst(event.request));
  } else if (strategy === 'page' || strategy === 'catalog') {
    event.respondWith(networkFirst(event.request, true));
  } else {
    event.respondWith(networkFirst(event.request, false));
  }
});

/**
 * Cache name for a build version. Falls back to a development name when the build
 * did not stamp a valid version (for example `astro dev`).
 * @param {unknown} version - The version string substituted at build time.
 * @returns {string} The cache name.
 */
function cacheNameFor(version) {
  return typeof version === 'string' && /^[0-9a-f]{8,64}$/.test(version)
    ? CACHE_PREFIX + version
    : CACHE_PREFIX + 'dev';
}

/**
 * Pick the caches of older deployments. Caches without the worker prefix are never selected.
 * @param {string[]} keys - All cache names.
 * @param {string} current - The cache name of this worker.
 * @returns {string[]} Cache names to delete.
 */
function selectStaleCaches(keys, current) {
  return keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== current);
}

/**
 * Whether a same-origin URL belongs to sign-in: `/__/` is the reserved namespace of the sign-in
 * helper pages of the identity provider and `/auth/extension` is the sign-in relay page of the
 * browser extension. They are never answered from, or put into, a cache.
 * @param {URL} url - The request URL.
 * @param {string} origin - The origin of the site.
 * @returns {boolean} True when the worker must not touch the request.
 */
function isAuthTraffic(url, origin) {
  if (url.origin !== origin) return false;
  return url.pathname.startsWith('/__/') || url.pathname.startsWith('/auth/extension');
}

/**
 * Choose how a request is handled.
 * @param {{ url: string, method: string, headers: Headers }} request - The request.
 * @param {string} origin - The origin of the site.
 * @returns {'bypass' | 'page' | 'asset' | 'static' | 'catalog' | 'network'} The strategy. `network`
 *   is for same-origin requests that are neither pages nor assets.
 */
function decideStrategy(request, origin) {
  if (request.method !== 'GET') return 'bypass';
  const url = new URL(request.url);

  // Never cache or serve source TypeScript/JS files
  if (url.pathname.startsWith('/src/')) return 'bypass';

  // Sign-in helper pages are never cached or answered from the cache (see isAuthTraffic).
  if (isAuthTraffic(url, origin)) return 'bypass';

  // Bypass caching for audio/media streams
  const accept = request.headers.get('Accept') || '';
  const isAudio = accept.includes('audio/')
    || /\.(mp3|aac|ogg|wav|flac|opus|m3u8|m3u|pls|asx)$/i.test(url.pathname);
  if (isAudio || url.port === '8443' || url.port === '8000' || url.port === '8080') return 'bypass';

  if (url.origin === origin) {
    if (url.pathname.startsWith('/_astro/')) return 'asset';
    if (url.pathname.startsWith('/icons/') || url.pathname.startsWith('/assets/')) return 'static';
    // The app manifest is pre-cached with the build: offline, the browser re-reads it without error.
    if (url.pathname === '/manifest.webmanifest') return 'static';
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (PAGE_PATHS.includes(path)) return 'page';
  }

  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.includes('radiova-stations')) {
    return 'catalog';
  }

  // Everything else on another origin is left to the browser: the scripts, helper pages and
  // endpoints of the sign-in and account services, station logos and the like. The worker neither
  // stores nor answers them, so no token, session or account response can ever sit in a cache,
  // and these requests behave exactly as they would without a worker (a failure is the browser's
  // own network error).
  if (url.origin !== origin) return 'bypass';

  return 'network';
}

/**
 * Parse the build-time list of built assets. An unstamped marker yields an empty list.
 * @param {string} raw - Comma-separated URL paths.
 * @returns {string[]} The `/_astro/` paths.
 */
function parseAssetList(raw) {
  return raw.split(',').filter((path) => path.startsWith('/_astro/'));
}

/**
 * Pre-cache pages, icons and built assets of this build, bypassing the HTTP cache so that
 * the HTML and its assets come from the same deployment. One failing file fails the install,
 * so the previous worker and its cache stay active.
 * @returns {Promise<void>} Resolves when all files are cached.
 */
async function precache() {
  const cache = await caches.open(CACHE);
  const urls = STATIC_URLS.concat(parseAssetList(PRECACHE_ASSETS));
  await cache.addAll(
    urls.map((path) => new Request(new URL(path, self.location.origin).href, { cache: 'reload' }))
  );
}

/**
 * Answer from the current cache first, then from the network, caching successful responses.
 * @param {Request} request - The request.
 * @returns {Promise<Response>} The response.
 */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(request, res.clone());
    return res;
  } catch {
    return offlineResponse();
  }
}

/**
 * The same page with the trailing slash added or removed, so that a page opened without the slash
 * (typed address, old link) is still found offline under its canonical `/page/` copy.
 * @param {string} href - Request URL.
 * @returns {string} The other form of the URL (the URL itself for the site root).
 */
function alternateUrl(href) {
  const url = new URL(href);
  if (url.pathname === '/') return url.href;
  url.pathname = url.pathname.endsWith('/') ? url.pathname.replace(/\/+$/, '') : url.pathname + '/';
  return url.href;
}

/**
 * Answer from the network first and fall back to the cache when the network fails.
 * @param {Request} request - The request.
 * @param {boolean} store - Whether successful responses refresh the cache.
 * @returns {Promise<Response>} The response.
 */
async function networkFirst(request, store) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    // A redirected response is never stored: a navigation cannot be answered with one.
    if (store && res.ok && !res.redirected) {
      try {
        await cache.put(request, res.clone());
      } catch {
        // A full or unavailable cache must not break a successful response.
      }
    }
    return res;
  } catch {
    const cached = (await cache.match(request)) ?? (await cache.match(alternateUrl(request.url)));
    return cached ?? offlineResponse();
  }
}

/**
 * Response used when neither the network nor the cache can answer.
 * @returns {Response} A 503 response.
 */
function offlineResponse() {
  return new Response('Offline', { status: 503 });
}
