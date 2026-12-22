import withSerwistInit from "@serwist/next";
import webpack from "webpack";

const DAY_IN_SECONDS = 24 * 60 * 60;

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // do not precache anything, each precached file is one CDN request per new visitor
  globPublicPatterns: [],
  exclude: [() => true],
  // registered by app/components/service-worker-register.tsx
  register: false,
  // reloading the whole page each time a phone gets its network back is a waste of requests
  reloadOnOnline: false,
});

const browserCache = (source, seconds) => ({
  source,
  headers: [{ key: "Cache-Control", value: `public, max-age=${seconds}` }],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  // All images are small, static and content hashed. The optimizer would only add URL variants, thus more requests.
  images: { unoptimized: true },
  // Vercel serves these files with `max-age=0` by default, so browsers would request them again on every page load.
  async headers() {
    return [
      browserCache("/sw.js", DAY_IN_SECONDS),
      browserCache("/manifest.json", 7 * DAY_IN_SECONDS),
      browserCache("/icon.png", 30 * DAY_IN_SECONDS),
      browserCache("/favicon.ico", 30 * DAY_IN_SECONDS),
      browserCache("/:dir(android|ios|maskable|shortcut-icons)/:file*", 30 * DAY_IN_SECONDS),
    ];
  },
  async rewrites() {
    // a redirect would cost one more request per visit
    return [{ source: "/", destination: "/route" }];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.plugins.push(
        new webpack.optimize.LimitChunkCountPlugin({
          maxChunks: 1,
        })
      );
    }
    return config;
  },
};

export default withSerwist(nextConfig);

// const withBundleAnalyzer = require("@next/bundle-analyzer")({
//   enabled: "true",
// });
// module.exports = withBundleAnalyzer(nextConfig);
