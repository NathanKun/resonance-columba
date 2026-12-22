import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig, SerwistPlugin } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkFirst, Serwist } from "serwist";

// This declares the value of `injectionPoint` to TypeScript.
// `injectionPoint` is the string that will be replaced by the
// actual precache manifest. By default, this string is set to
// `"self.__SW_MANIFEST"`.
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const DAY_IN_SECONDS = 24 * 60 * 60;

const CACHE_NAMES = {
  assets: "columba-assets-v1",
  pages: "columba-pages-v1",
  prices: "columba-prices-v1",
};

// Vercel's Skew Protection appends `?dpl=<deployment id>` to every asset. The file names already contain a content
// hash, so ignore the query, otherwise each deployment would make every client download all the assets again.
const ignoreSearchPlugin: SerwistPlugin = {
  cacheKeyWillBeUsed: async ({ request }) => {
    const { origin, pathname } = new URL(request.url);
    return origin + pathname;
  },
};

// Every request which is not matched here goes straight to the browser's HTTP cache, see `headers` in next.config.mjs.
const runtimeCaching: RuntimeCaching[] = [
  {
    matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
    handler: new CacheFirst({
      cacheName: CACHE_NAMES.assets,
      plugins: [
        ignoreSearchPlugin,
        new ExpirationPlugin({ maxEntries: 48, maxAgeSeconds: 30 * DAY_IN_SECONDS, maxAgeFrom: "last-used" }),
      ],
    }),
  },
  // the two routes below only serve from the cache when offline
  {
    matcher: ({ request, sameOrigin }) => sameOrigin && request.mode === "navigate",
    handler: new NetworkFirst({
      cacheName: CACHE_NAMES.pages,
      plugins: [ignoreSearchPlugin, new ExpirationPlugin({ maxEntries: 16, maxAgeSeconds: 30 * DAY_IN_SECONDS })],
    }),
  },
  {
    matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname === "/api/get-prices",
    handler: new NetworkFirst({ cacheName: CACHE_NAMES.prices }),
  },
];

// remove the caches left by the previous versions of this service worker
self.addEventListener("activate", (event) => {
  const currentCaches = Object.values(CACHE_NAMES);
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => !currentCaches.includes(name)).map((name) => caches.delete(name))),
      ),
  );
});

const serwist = new Serwist({
  // Always empty, see `exclude` in next.config.mjs. Precaching costs one CDN request per file and per new visitor.
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: process.env.NODE_ENV === "production" ? runtimeCaching : [],
});

serwist.addEventListeners();
