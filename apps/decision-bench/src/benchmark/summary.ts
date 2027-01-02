import { Option, Schema } from "effect";

import { SummarySchema, TaskFormatSchema } from "#/bench-summary/index.ts";
import type { Summary } from "#/bench-summary/index.ts";
import summaryJson from "#/bench-summary/summary.json";

export type ModelResult = Summary["models"][number];
export type TaskResult = ModelResult["tasks"][number];
export type LabelStats = Summary["labeling"][number];

/** @hime5 decision-bench.summary.not-loaded */
const NOT_LOADED: Summary = { generatedAt: "", models: [], labeling: [] };

/** @hime5 decision-bench.summary.summary */
export const summary = Option.getOrElse(
  Schema.decodeUnknownOption(SummarySchema)(summaryJson),
  (): Summary => NOT_LOADED,
);

export const isChoice = ({ format }: Readonly<Pick<TaskResult, "format">>): boolean =>
  format === TaskFormatSchema.enums.choice;
