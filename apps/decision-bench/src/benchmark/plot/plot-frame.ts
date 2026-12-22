import type { verbatim } from "@r_masseater/plover";
import { Plot, PlotArea, Text } from "@r_masseater/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

type PlotInset = Parameters<typeof PlotArea>[1]["inset"];

/**
 * @hime5 decision-bench.plot-frame.inset
 * @stability experimental
 */
export type Inset = PlotInset;

/** @hime5 decision-bench.plot-frame.plot-size */
export type PlotSize = Readonly<{ kind: "video" } | { kind: "rows"; height: number }>;

const heightOf = (size: PlotSize): Readonly<{ height?: number }> => {
  if (size.kind === "video") {
    return {};
  }
  return { height: size.height };
};

/** @stability experimental */
export const PlotFrame = <Msg>({
  html,
  inset,
  size,
  label,
  marks,
  overlay,
}: Readonly<{
  html: Html.H<Msg>;
  inset: Inset;
  size: PlotSize;
  label: LocalizedText;
  marks: View.Children<Msg, never>;
  overlay: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Plot(html.div, heightOf(size)).children(
    Text(PlotArea(html.svg, { inset }), { quiet: true })
      .attrs({ role: "img", "aria-label": label, width: "100%", height: "100%" })
      .children(...marks),
    PlotArea(html.div, { inset, overlay: true }).children(...overlay),
  );
