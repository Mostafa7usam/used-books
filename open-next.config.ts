import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page reads the visitor's session, so pages render per request and
// no incremental cache (R2/KV) is needed yet.
export default defineCloudflareConfig({});
