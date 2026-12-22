import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, SITE_TITLE, messages } from "./src/config/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: {
      name: SITE_TITLE,
      description: messages.text("description"),
      face: "sans",
    },
  }),
  defineConfig({
    msch: {
      devDependencies: {
        "Browsers are auto-instrumented only by the official OpenTelemetry Browser SDK, which plover lists as peers":
          {
            use: ["instrumentation"],
          },
        "alchemy bundles Workers without Vite, so workerStarts runs each bundle in Miniflare to catch a Worker that throws while loading before it is deployed":
          { dependencies: ["miniflare"] },
      },
    },
    run: {
      tasks: {
        "build:jnli": { command: "node bin/bench.ts build-jnli", cache: false },
        "build:rules": { command: "node bin/bench.ts build-rules", cache: false },
        bench: { command: "node bin/bench.ts run", cache: false },
      },
    },
    test: { isolate: false },
  }),
);
