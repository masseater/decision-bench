import { Schema } from "effect";

/** @hime5 decision-bench.run-bench.item.common */
const common = {
  id: Schema.String,
  text: Schema.String,
  criteria: Schema.String,
  gold_source: Schema.Literals(["human", "llm"]),
  agreement: Schema.optionalKey(Schema.Finite),
  source: Schema.String,
  license: Schema.String,
  split: Schema.Literals(["test", "hard"]),
};

/** @hime5 decision-bench.run-bench.item.noul-criteria */
export const NOUL_CRITERIA = { true: "はい", false: "いいえ" };

/** @hime5 decision-bench.run-bench.item.noul-threshold */
export const NOUL_THRESHOLD = 0.5;

/** @hime5 decision-bench.run-bench.item.choice-item-schema */
const ChoiceItemSchema = Schema.Struct({
  ...common,
  type: Schema.Literal("choice"),
  options: Schema.Record(Schema.String, Schema.String),
  gold: Schema.String,
});

/** @hime5 decision-bench.run-bench.item.noul-item-schema */
const NoulItemSchema = Schema.Struct({
  ...common,
  type: Schema.Literal("noul"),
  options: Schema.Struct({ true: Schema.String, false: Schema.String }),
  gold: Schema.Boolean,
});

/** @hime5 decision-bench.run-bench.item.score-item-schema */
const ScoreItemSchema = Schema.Struct({
  ...common,
  type: Schema.Literal("score"),
  options: Schema.Array(Schema.String),
  gold: Schema.Finite,
});

/** @hime5 decision-bench.run-bench.item.item-schema */
export const ItemSchema = Schema.Union([ChoiceItemSchema, NoulItemSchema, ScoreItemSchema]);

export type Item = typeof ItemSchema.Type;
/** @hime5 decision-bench.run-bench.item.question */
export type Question = Item extends infer Each
  ? Each extends Item
    ? Pick<Each, "type" | "text" | "criteria" | "options">
    : never
  : never;
export type ChoiceItem = typeof ChoiceItemSchema.Type;
export type NoulItem = typeof NoulItemSchema.Type;
export type ScoreItem = typeof ScoreItemSchema.Type;

/** @hime5 decision-bench.run-bench.item.probabilities */
const Probabilities = Schema.optionalKey(Schema.Record(Schema.String, Schema.Finite));

/** @hime5 decision-bench.run-bench.item.decision-schema */
export const DecisionSchema = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("choice"),
    choice: Schema.String,
    probabilities: Probabilities,
  }),
  Schema.Struct({ type: Schema.Literal("noul"), noul: Schema.Finite }),
  Schema.Struct({
    type: Schema.Literal("score"),
    score: Schema.Finite,
    probabilities: Probabilities,
  }),
]);

export type Decision = typeof DecisionSchema.Type;

/** @hime5 decision-bench.run-bench.item.outcome-schema */
export const OutcomeSchema = Schema.Union([
  Schema.Struct({
    status: Schema.Literal("answered"),
    decision: DecisionSchema,
    latencyMs: Schema.Finite,
    costUsd: Schema.Finite,
  }),
  Schema.Struct({
    status: Schema.Literal("failed"),
    reason: Schema.String,
    latencyMs: Schema.Finite,
  }),
]);

export type Outcome = typeof OutcomeSchema.Type;

/** @hime5 decision-bench.run-bench.item.scored */
export interface Scored {
  readonly item: Item;
  readonly outcome: Outcome;
}
