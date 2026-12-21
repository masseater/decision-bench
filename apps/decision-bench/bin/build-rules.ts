import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBuildRules } = await import("#/run-bench/index.ts");

runBuildRules();
