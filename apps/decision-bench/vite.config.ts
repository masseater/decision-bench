import { pathSiteConfig } from "@r_masseater/cloudflare-site/run-tasks";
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
  defineConfig({ test: { isolate: false } }),
);
