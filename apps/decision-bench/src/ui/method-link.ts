import { Icon, Link, Text, tones } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";
import { BookOpen } from "lucide";

import { messages } from "#/config/index.ts";

/** @hime5 decision-bench.method-link.method-url */
const METHOD_URL = "https://masseater.dev/slog/mst-ja-decision-bench#採点";

/** @stability experimental */
export const MethodLink = <Msg>(html: Html.H<Msg>): ReturnType<Html.H<Msg>["a"]["attr"]> =>
  Text(Link(html, { href: METHOD_URL, external: true, tone: tones().primary }), {
    size: "sm",
  }).children(Icon(html, { node: BookOpen }), messages.text("methodLink"));
