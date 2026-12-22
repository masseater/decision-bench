import { Command } from "effect/cli";

import { buildJnli } from "./build-jnli-command.ts";
import { buildRules } from "./build-rules-command.ts";
import { runBench } from "./run-command.ts";

/**
 * @hime5 decision-bench.run-bench.command
 * @internal
 */
export const command = Command.make("bench").pipe(
  Command.withSubcommands([buildJnli, buildRules, runBench]),
);
