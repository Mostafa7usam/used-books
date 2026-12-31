import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  // Every page reads the visitor's session, so pages render per request and
  // no incremental cache (R2/KV) is needed yet.
  ...defineCloudflareConfig({}),
  // `npm run build` runs OpenNext, so OpenNext must call Next.js directly.
  buildCommand: "npx next build",
};
