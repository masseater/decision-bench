import { it } from "@effect/vitest";
import { deepStrictEqual } from "@effect/vitest/utils";
import { Array as Arr, ConfigProvider, Effect, Fiber, Ref } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";

import type { Item } from "#/run-bench/item/index.ts";
import { BenchStore } from "#/run-bench/store.ts";

import { makeOpenRouterAdapter } from "./openrouter.ts";

/** @hime5 decision-bench.run-bench.openrouter.test.question */
const QUESTION: Item = {
  id: "rules-1",
  type: "noul",
  text: "社員が上限を超える額を申請した。",
  criteria: "規程に従っていますか。",
  options: { true: "はい", false: "いいえ" },
  gold: false,
  gold_source: "llm",
  source: "rules",
  license: "MIT",
  split: "test",
};

/** @hime5 decision-bench.run-bench.openrouter.test.question-id */
const QUESTION_ID = "q";

/** @hime5 decision-bench.run-bench.openrouter.test.attempt */
const ATTEMPT = 1;

/** @hime5 decision-bench.run-bench.openrouter.test.twice */
const TWICE = 2;

/** @hime5 decision-bench.run-bench.openrouter.test.at-once-ms */
const AT_ONCE_MS = 0;

/** @hime5 decision-bench.run-bench.openrouter.test.first-wait-ms */
const FIRST_WAIT_MS = 500;

/** @hime5 decision-bench.run-bench.openrouter.test.env */
const ENV = {
  CLOUDFLARE_ACCOUNT_ID: "account-id",
  CLOUDFLARE_API_TOKEN: "gateway-token",
  OPENROUTER_API_KEY: "openrouter-key",
};

/** @hime5 decision-bench.run-bench.openrouter.test.answered */
const ANSWERED = {
  status: 200,
  body: {
    model: "acme/decider",
    answers: { [QUESTION_ID]: { type: "noul", noul: 0.2 } },
    usage: { cost: 1 },
  },
};

/** @hime5 decision-bench.run-bench.openrouter.test.broken */
const BROKEN = { status: 503, body: {} };

/** @hime5 decision-bench.run-bench.openrouter.test.over-budget */
const OVER_BUDGET = { status: 429, body: {} };

/** @hime5 decision-bench.run-bench.openrouter.test.reply */
interface Reply {
  readonly status: number;
  readonly body: object;
}

/** @hime5 decision-bench.run-bench.openrouter.test.uncached */
const UNCACHED = BenchStore.of({
  benchPath: () => "",
  exists: () => Effect.succeed(false),
  readText: () => Effect.succeed(""),
  writeText: () => Effect.void,
  sha256Hex: () => Effect.succeed(""),
  cache: () => Effect.succeed((_key, compute) => compute),
});

const askOnce = Effect.fn(function* askOnce(replies: readonly Reply[]) {
  const left = yield* Ref.make(replies);
  const sent = yield* Ref.make<readonly unknown[]>([]);
  const client = HttpClient.make((request) =>
    Effect.gen(function* reply() {
      const { url, headers } = request;
      yield* Ref.update(
        sent,
        Arr.append({
          url,
          gateway: headers["cf-aig-authorization"],
          openRouter: headers["authorization"],
          skipsCache: headers["cf-aig-skip-cache"],
        }),
      );
      const [next = OVER_BUDGET] = yield* Ref.getAndUpdate(left, Arr.drop(ATTEMPT));
      return HttpClientResponse.fromWeb(request, Response.json(next.body, { status: next.status }));
    }),
  );
  const outcome = yield* makeOpenRouterAdapter("acme/decider", "choice").pipe(
    Effect.flatMap(({ decide }) => decide(QUESTION)),
    Effect.provideService(HttpClient.HttpClient, client),
    Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env: ENV })),
    Effect.provideService(BenchStore, UNCACHED),
  );
  return { outcome, requests: yield* Ref.get(sent) };
}, Effect.scoped);

const answered = (latencyMs: number): object => ({
  status: "answered",
  decision: { type: "noul", noul: 0.2 },
  latencyMs,
  costUsd: 1,
});

const goesThroughTheGateway = Effect.fn(function* test() {
  const { outcome, requests } = yield* askOnce([ANSWERED]);
  deepStrictEqual(outcome, answered(AT_ONCE_MS));
  deepStrictEqual(requests, [
    {
      url: "https://gateway.ai.cloudflare.com/v1/account-id/default/openrouter/v1/systemone",
      gateway: "Bearer gateway-token",
      openRouter: "Bearer openrouter-key",
      skipsCache: "true",
    },
  ]);
});

const asksAgain = Effect.fn(function* test() {
  const asking = yield* Effect.forkChild(askOnce([BROKEN, ANSWERED]));
  yield* TestClock.adjust("1 second");
  const { outcome, requests } = yield* Fiber.join(asking);
  deepStrictEqual([outcome, requests.length], [answered(FIRST_WAIT_MS), TWICE]);
});

const stopsAtTheLimit = Effect.fn(function* test() {
  const { outcome, requests } = yield* askOnce([OVER_BUDGET, ANSWERED]);
  deepStrictEqual([outcome.status, requests.length], ["failed", ATTEMPT]);
});

it.effect("a question goes to OpenRouter through the gateway", goesThroughTheGateway);

it.effect("a server error is asked again", asksAgain);

it.effect("a spent budget of the gateway fails the question at once", stopsAtTheLimit);
