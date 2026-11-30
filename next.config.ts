import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ScopePilot is a fully authenticated, data-fresh SaaS. We intentionally run
  // without Cache Components so every dashboard request reads the current
  // session and database state. Re-enable with Suspense boundaries later if
  // partial prerendering becomes useful.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
