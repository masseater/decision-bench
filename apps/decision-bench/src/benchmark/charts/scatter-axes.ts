import { Number as Num } from "effect";

import { messages } from "#/config/index.ts";

import type { Axis } from "./score-scatter-model.ts";

/** @hime5 decision-bench.scatter-axes.headroom */
const HEADROOM = 1.3;

/** @hime5 decision-bench.scatter-axes.latency-step */
const LATENCY_STEP = 100;

/** @hime5 decision-bench.scatter-axes.min-cost-usd */
const MIN_COST_USD = 0.1;

/** @hime5 decision-bench.scatter-axes.cost-digits */
const COST_DIGITS = 3;

/** @hime5 decision-bench.scatter-axes.cost-step */
const COST_STEP = 10;

/**
 * @hime5 decision-bench.scatter-axes.latency-axis
 * @stability experimental
 */
export const LATENCY_AXIS: Axis = {
  name: "p50 ms",
  title: () => messages.text("skillByLatency"),
  upper: (max) => Math.ceil((max * HEADROOM) / LATENCY_STEP) * LATENCY_STEP,
  format: String,
};

/**
 * @hime5 decision-bench.scatter-axes.cost-axis
 * @stability experimental
 */
export const COST_AXIS: Axis = {
  name: "USD",
  title: () => messages.text("skillByCost"),
  upper: (max) => Math.max(Math.ceil(max * HEADROOM * COST_STEP) / COST_STEP, MIN_COST_USD),
  format: (value) => `$${Num.round(value, COST_DIGITS)}`,
};
