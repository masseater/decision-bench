import { enableCompileCache } from "node:module";

enableCompileCache();

const { runBuildJnli } = await import("#/run-bench/index.ts");

runBuildJnli();
