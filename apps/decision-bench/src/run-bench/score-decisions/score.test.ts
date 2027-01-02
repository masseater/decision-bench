import { describe, expect, it } from "vite-plus/test";

import type { Item, Outcome } from "#/run-bench/item/index.ts";

import { metric, usage } from "./score.ts";

/** @hime5 decision-bench.run-bench.score.test.lowest */
const LOWEST = 0;

/** @hime5 decision-bench.run-bench.score.test.highest */
const HIGHEST = 1;

/** @hime5 decision-bench.run-bench.score.test.option-count */
const OPTION_COUNT = 3;

/** @hime5 decision-bench.run-bench.score.test.chance */
const CHANCE = HIGHEST / OPTION_COUNT;

/** @hime5 decision-bench.run-bench.score.test.answered */
const ANSWERED = 2;

/** @hime5 decision-bench.run-bench.score.test.two-thirds */
const TWO_THIRDS = ANSWERED / OPTION_COUNT;

/** @hime5 decision-bench.run-bench.score.test.macro-f1 */
const MACRO_F1 = TWO_THIRDS / OPTION_COUNT;

/** @hime5 decision-bench.run-bench.score.test.brier */
const BRIER = 0.02;

/** @hime5 decision-bench.run-bench.score.test.raw-accuracy */
const RAW_ACCURACY = 0.5;

/** @hime5 decision-bench.run-bench.score.test.high */
const HIGH = 0.9;

/** @hime5 decision-bench.run-bench.score.test.higher */
const HIGHER = 0.8;

/** @hime5 decision-bench.run-bench.score.test.mid-high */
const MID_HIGH = 0.7;

/** @hime5 decision-bench.run-bench.score.test.mid */
const MID = 0.6;

/** @hime5 decision-bench.run-bench.score.test.low */
const LOW = 0.1;

/** @hime5 decision-bench.run-bench.score.test.fast-ms */
const FAST_MS = 100;

/** @hime5 decision-bench.run-bench.score.test.answered-cost */
const ANSWERED_COST = 0.001;

/** @hime5 decision-bench.run-bench.score.test.base */
const base = {
  text: "state",
  criteria: "question",
  gold_source: "llm",
  agreement: HIGHEST,
  source: "test",
  license: "CC BY-SA 4.0",
  split: "test",
} as const;

const choice = (id: string, gold: string): Item => ({
  ...base,
  id,
  type: "choice",
  options: { yes: "yes", no: "no", maybe: "maybe" },
  gold,
});

const noul = (id: string, gold: boolean): Item => ({
  ...base,
  id,
  type: "noul",
  options: { true: "はい", false: "いいえ" },
  gold,
});

const picked = (pick: string): Outcome => ({
  status: "answered",
  decision: { type: "choice", choice: pick },
  latencyMs: 100,
  costUsd: 0.001,
});

const probability = (value: number): Outcome => ({
  status: "answered",
  decision: { type: "noul", noul: value },
  latencyMs: 200,
  costUsd: 0,
});

/** @hime5 decision-bench.run-bench.score.test.failure */
const failure: Outcome = { status: "failed", reason: "unsupported", latencyMs: FAST_MS };

describe("metric", () => {
  it("scores choice by macro-F1 and counts failures as wrong", () => {
    const result = metric([
      { item: choice("a", "yes"), outcome: picked("yes") },
      { item: choice("b", "no"), outcome: picked("yes") },
      { item: choice("c", "maybe"), outcome: failure },
    ]);

    expect(result.raw).toBeCloseTo(MACRO_F1);
    expect(result.accuracy).toBeCloseTo(CHANCE);
    expect(result.chance).toBeCloseTo(CHANCE);
    expect(result.skill).toBe(LOWEST);
    expect(result.failed).toBe(OPTION_COUNT - ANSWERED);
    expect(result.coverage).toBeCloseTo(TWO_THIRDS);
  });

  it("measures calibration from noul probabilities", () => {
    const result = metric([
      { item: noul("a", true), outcome: probability(HIGH) },
      { item: noul("b", false), outcome: probability(LOW) },
    ]);
    if (result.calibration.status !== "measured") {
      throw new Error("calibration should be measured");
    }

    expect(result.calibration.ece).toBeCloseTo(LOW);
    expect(result.calibration.brier).toBeCloseTo(BRIER);
    expect(result.calibration.forecasts).toBe(ANSWERED);
  });
});

describe("metric, continued", () => {
  it("uses balanced accuracy for noul", () => {
    const result = metric([
      { item: noul("a", true), outcome: probability(HIGH) },
      { item: noul("b", true), outcome: probability(HIGHER) },
      { item: noul("c", true), outcome: probability(MID_HIGH) },
      { item: noul("d", false), outcome: probability(MID) },
    ]);

    expect(result.raw).toBeCloseTo(RAW_ACCURACY);
    expect(result.skill).toBe(LOWEST);
  });

  it("gives full skill to a perfect noul model", () => {
    const result = metric([
      { item: noul("a", true), outcome: probability(HIGH) },
      { item: noul("b", false), outcome: probability(LOW) },
    ]);

    expect(result.skill).toBe(HIGHEST);
  });
});

describe("usage", () => {
  it("reports latency percentiles and the cost of the whole task", () => {
    const result = usage([
      { item: choice("a", "yes"), outcome: picked("yes") },
      { item: choice("b", "no"), outcome: picked("no") },
      { item: choice("c", "maybe"), outcome: failure },
    ]);

    expect(result.p50Ms).toBe(FAST_MS);
    expect(result.p95Ms).toBe(FAST_MS);
    expect(result.p95IntervalMs).toStrictEqual({ lower: FAST_MS, upper: FAST_MS });
    expect(result.costUsd).toBeCloseTo(ANSWERED_COST + ANSWERED_COST);
  });
});

describe("pair accuracy", () => {
  it("counts a pair as solved only when both of its cases are right", () => {
    const result = metric([
      { item: noul("rules-0-0a", true), outcome: probability(HIGH) },
      { item: noul("rules-0-0b", false), outcome: probability(LOW) },
      { item: noul("rules-0-1a", true), outcome: probability(HIGH) },
      { item: noul("rules-0-1b", false), outcome: probability(HIGH) },
    ]);

    expect(result.pairs).toMatchObject({
      status: "measured",
      accuracy: RAW_ACCURACY,
      count: ANSWERED,
    });
  });

  it("brackets the skill with a bootstrap interval", () => {
    const result = metric([
      { item: noul("rules-0-0a", true), outcome: probability(HIGH) },
      { item: noul("rules-0-0b", false), outcome: probability(LOW) },
      { item: noul("rules-0-1a", true), outcome: probability(HIGH) },
      { item: noul("rules-0-1b", false), outcome: probability(HIGH) },
    ]);

    expect(result.skillInterval.lower).toBeLessThanOrEqual(result.skill);
    expect(result.skillInterval.upper).toBeGreaterThanOrEqual(result.skill);
  });

  it("leaves pair accuracy unavailable without paired ids", () => {
    const result = metric([{ item: choice("a", "yes"), outcome: picked("yes") }]);

    expect(result.pairs).toStrictEqual({ status: "unavailable" });
  });
});
