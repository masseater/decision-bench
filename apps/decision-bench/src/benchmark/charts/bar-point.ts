import { Array as Arr, Option, pipe } from "effect";

import type { ModelSeries } from "#/benchmark/model-color.ts";
import type { Detail } from "#/benchmark/plot/index.ts";

import type { ChartRow } from "./chart-row.ts";
import { toPercentPoints } from "./percent-points.ts";

/** @hime5 decision-bench.bar-point.interval */
type Interval = Readonly<{ lower: number; upper: number }>;

/**
 * @hime5 decision-bench.bar-point.bar-point
 * @stability experimental
 */
export type BarPoint = Readonly<{
  key: string;
  label: string;
  tint: ModelSeries;
  value: number;
  detail: Detail;
  interval: Option.Option<Interval>;
}>;

const toPoint = (row: ChartRow): readonly BarPoint[] => {
  if (row.status === "unsupported") {
    return [];
  }
  const base = {
    key: row.key,
    label: row.label,
    tint: row.tint,
    value: toPercentPoints(row.ratio),
    detail: row.detail,
  };
  if (row.status === "point") {
    return [{ ...base, interval: Option.none() }];
  }
  return [
    {
      ...base,
      interval: Option.some({
        lower: toPercentPoints(row.interval.lower),
        upper: toPercentPoints(row.interval.upper),
      }),
    },
  ];
};

/** @stability experimental */
export const toPoints = (rows: readonly ChartRow[]): readonly BarPoint[] =>
  pipe(
    rows,
    Arr.flatMap((row) => toPoint(row)),
  );
