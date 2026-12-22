import type { verbatim } from "@r_masseater/plover";
import { Heading, Stack, Text } from "@r_masseater/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const Section = <Msg>({
  html,
  id,
  title,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  id: string;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Stack(html.section, { gap: "md" }).children(
    Heading(html, { level: 2, size: "md" }).id(id).children(title),
    ...children,
  );

/** @stability experimental */
export const Figure = <Msg>({
  html,
  title,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["figure"]["attr"]> =>
  Stack(html.figure, { gap: "sm" }).children(
    Text(html.figcaption, { size: "sm", bold: true }).children(title),
    ...children,
  );
