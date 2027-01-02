import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, SITE_TITLE, messages } from "./src/config/index.ts";
import { theme } from "./src/theme.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    name: SITE_TITLE,
    indexed: true,
    routes: ["/", "/tasks/:task"],
    theme,
    card: {
      description: messages.text("description"),
      face: "sans",
    },
  }),
  defineConfig({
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
