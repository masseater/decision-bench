import { enableCompileCache } from "node:module";

enableCompileCache();

const { runRun } = await import("#/run-bench/index.ts");

runRun();
