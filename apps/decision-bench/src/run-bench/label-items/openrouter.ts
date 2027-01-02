import {
  Array as Arr,
  Clock,
  Config,
  Number as Num,
  Effect,
  Option,
  pipe,
  Predicate,
  Record as Rec,
  Redacted,
  Result,
  Schedule,
  Schema,
  Order,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import type { HttpClientError } from "effect/http";

import { isSplitChoice } from "#/bench-summary/index.ts";
import type { ChoiceVia } from "#/bench-summary/index.ts";
import { DecisionSchema, NOUL_CRITERIA, OutcomeSchema } from "#/run-bench/item/index.ts";
import type { ChoiceItem, Decision, Item, Outcome } from "#/run-bench/item/index.ts";
import { makeCache, modelSlug } from "#/run-bench/store.ts";

import { toRequest } from "./label.ts";

/** @hime5 decision-bench.run-bench.openrouter.decision-adapter */
export interface DecisionAdapter {
  readonly model: string;
  readonly decide: (item: Readonly<Item>) => Effect.Effect<Outcome>;
}

/** @hime5 decision-bench.run-bench.openrouter.question-id */
const QUESTION_ID = "q";

/** @hime5 decision-bench.run-bench.openrouter.no-cost */
const NO_COST = 0;

/** @hime5 decision-bench.run-bench.openrouter.min-total */
const MIN_TOTAL = Number.EPSILON;

/** @hime5 decision-bench.run-bench.openrouter.readout */
const READOUT = "probabilities";

/** @hime5 decision-bench.run-bench.openrouter.attribution */
const ATTRIBUTION = {
  "HTTP-Referer": "https://github.com/masseater/decision-bench",
  "X-OpenRouter-Title": "masseater.dev decision-bench",
  "X-OpenRouter-App-Visibility": "hidden",
} as const;

/** @hime5 decision-bench.run-bench.openrouter.through-gateway */
const THROUGH_GATEWAY = {
  "cf-aig-metadata": '{"tool":"decision-bench","repo":"masseater/decision-bench"}',
  "cf-aig-skip-cache": "true",
} as const;

/** @hime5 decision-bench.run-bench.openrouter.first-server-error */
const FIRST_SERVER_ERROR = 500;

/** @hime5 decision-bench.run-bench.openrouter.retry */
const RETRY = { times: 5, schedule: Schedule.exponential("500 millis") };

/** @hime5 decision-bench.run-bench.openrouter.response */
const Response = Schema.Struct({
  answers: Schema.Record(Schema.String, Schema.Unknown),
  usage: Schema.Struct({ cost: Schema.optionalKey(Schema.Finite) }),
});

type Answers = (typeof Response.Type)["answers"];

/** @hime5 decision-bench.run-bench.openrouter.questions */
type Questions = Readonly<Record<string, Question>>;

/** @hime5 decision-bench.run-bench.openrouter.question */
interface Question {
  readonly type: Item["type"];
  readonly instructions: string;
  readonly criteria: Item["options"];
}

const decodeAnswer = Schema.decodeUnknownOption(DecisionSchema);

const noulOf = (answer: unknown): Option.Option<number> =>
  Option.flatMap(decodeAnswer(answer), (decision) => {
    if (decision.type !== "noul") {
      return Option.none();
    }
    return Option.some(decision.noul);
  });

const isAnswered = (outcome: Outcome): boolean => outcome.status === "answered";

const failed = (reason: string, latencyMs: number): Outcome => ({
  status: "failed",
  reason,
  latencyMs,
});

const toQuestions = ({ type, criteria, options }: Readonly<Item>): Questions => ({
  [QUESTION_ID]: { type, instructions: criteria, criteria: options },
});

const toSplitQuestions = (item: Readonly<ChoiceItem>): Questions =>
  Rec.fromEntries(
    pipe(
      Rec.toEntries(item.options),
      Arr.map(([key, option]) => [
        key,
        {
          type: "noul" as const,
          instructions: `${item.criteria}\n次の答えは正しいですか: ${option}`,
          criteria: NOUL_CRITERIA,
        },
      ]),
    ),
  );

const byNoulDescending = Order.mapInput(
  Order.flip(Num.Order),
  ({ noul }: Readonly<{ noul: number }>) => noul,
);

const decodeSplit = (item: Readonly<ChoiceItem>, answers: Answers): Option.Option<Decision> =>
  Option.gen(function* split() {
    const record = yield* Option.all(pipe(answers, Rec.map(noulOf)));
    const scored = yield* Option.all(
      pipe(
        Rec.keys(item.options),
        Arr.map((key) => Option.map(Option.fromNullishOr(record[key]), (noul) => ({ key, noul }))),
      ),
    );
    const best = yield* pipe(scored, Arr.sortBy(byNoulDescending), Arr.head);
    const nouls = pipe(
      scored,
      Arr.map(({ noul }) => noul),
    );
    const total = Math.max(MIN_TOTAL, Num.sumAll(nouls));
    const probabilities = Rec.fromEntries(
      pipe(
        scored,
        Arr.map(({ key, noul }) => [key, noul / total]),
      ),
    );
    return { type: "choice" as const, choice: best.key, probabilities };
  });

const decodeDecision = (
  item: Readonly<Item>,
  via: ChoiceVia,
  answers: Answers,
): Option.Option<Decision> => {
  if (item.type === "choice" && isSplitChoice({ format: item.type, choiceVia: via })) {
    return decodeSplit(item, answers);
  }
  return Option.filter(
    decodeAnswer(answers[QUESTION_ID]),
    (decision) => decision.type === item.type,
  );
};

/** @hime5 decision-bench.run-bench.openrouter.reply */
interface Reply {
  readonly answers: Answers;
  readonly costUsd: number;
  readonly latencyMs: number;
}

const toOutcome = (
  item: Readonly<Item>,
  via: ChoiceVia,
  { answers, costUsd, latencyMs }: Reply,
): Outcome =>
  Option.match(decodeDecision(item, via, answers), {
    onNone: () => failed("answer type mismatch", latencyMs),
    onSome: (decision) => ({ status: "answered", decision, latencyMs, costUsd }),
  });

const isWorthAnotherTry = ({ response }: HttpClientError.HttpClientError): boolean =>
  Predicate.isUndefined(response) || response.status >= FIRST_SERVER_ERROR;

type Sent = Effect.Effect<
  typeof Response.Type,
  HttpClientError.HttpClientError | Schema.SchemaError
>;

const callSystemOne = Effect.fn(function* callSystemOne(
  send: Sent,
  item: Readonly<Item>,
  via: ChoiceVia,
) {
  const started = yield* Clock.currentTimeMillis;
  const response = yield* Effect.result(send);
  const latencyMs = (yield* Clock.currentTimeMillis) - started;
  if (Result.isFailure(response)) {
    return failed(String(response.failure), latencyMs);
  }
  const { answers, usage } = response.success;
  return toOutcome(item, via, { answers, costUsd: usage.cost ?? NO_COST, latencyMs });
});

const questionsOf = (item: Readonly<Item>, via: ChoiceVia): Questions => {
  if (item.type === "choice" && isSplitChoice({ format: item.type, choiceVia: via })) {
    return toSplitQuestions(item);
  }
  return toQuestions(item);
};

/** @hime5 decision-bench.run-bench.label-items.openrouter.cache-key */
type CacheKey = Readonly<{
  model: string;
  request: ReturnType<typeof toRequest>;
  via?: ChoiceVia;
  readout?: typeof READOUT;
}>;

const cacheKey = (model: string, item: Readonly<Item>, via: ChoiceVia): CacheKey => {
  if (item.type === "choice" && isSplitChoice({ format: item.type, choiceVia: via })) {
    return { model, request: toRequest(item), via, readout: READOUT };
  }
  if (item.type === "choice") {
    return { model, request: toRequest(item), readout: READOUT };
  }
  return { model, request: toRequest(item) };
};

/** @hime5 decision-bench.run-bench.openrouter.settings */
const settings = Config.all({
  account: Config.NonEmptyString("CLOUDFLARE_ACCOUNT_ID"),
  gateway: Config.NonEmptyString("CLOUDFLARE_AI_GATEWAY_ID").pipe(Config.withDefault("default")),
  gatewayToken: Config.Redacted("CLOUDFLARE_API_TOKEN"),
  apiKey: Config.Redacted("OPENROUTER_API_KEY"),
});

/** @hime5 decision-bench.run-bench.openrouter.make-client */
const makeClient = Effect.gen(function* makeClient() {
  const { account, gateway, gatewayToken, apiKey } = yield* settings;
  const url = `https://gateway.ai.cloudflare.com/v1/${account}/${gateway}/openrouter/v1/systemone`;
  const request = HttpClientRequest.post(url).pipe(
    HttpClientRequest.setHeaders({ ...ATTRIBUTION, ...THROUGH_GATEWAY }),
    HttpClientRequest.setHeader("cf-aig-authorization", `Bearer ${Redacted.value(gatewayToken)}`),
    HttpClientRequest.bearerToken(apiKey),
  );
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.filterStatusOk,
    HttpClient.retry({ ...RETRY, while: isWorthAnotherTry }),
  );
  return (body: unknown): Sent =>
    client
      .execute(request.pipe(HttpClientRequest.bodyJsonUnsafe(body)))
      .pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(Response)));
});

/** @internal */
export const makeOpenRouterAdapter = Effect.fn(function* makeOpenRouterAdapter(
  model: string,
  via: ChoiceVia,
) {
  const send = yield* makeClient;
  const cached = yield* makeCache(`openrouter-${modelSlug(model)}`, OutcomeSchema, isAnswered);
  const ask = (item: Readonly<Item>): Effect.Effect<Outcome> => {
    const sent = send({ model, state: item.text, questions: questionsOf(item, via) });
    return callSystemOne(sent, item, via);
  };
  const adapter: DecisionAdapter = {
    model,
    decide: (item) => cached(cacheKey(model, item, via), ask(item)),
  };
  return adapter;
});
