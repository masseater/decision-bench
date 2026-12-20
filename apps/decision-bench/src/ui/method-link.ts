import { Icon, Link, Text, Tone } from "@r_masseater/plover/ui";
import type { HtmlElement } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";
import { BookOpen } from "lucide";

import { messages } from "#/config/index.ts";

/** @hime5 decision-bench.method-link.method-url */
const METHOD_URL = "https://masseater.dev/slog/mst-ja-decision-bench#採点";

/** @stability experimental */
export const MethodLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  Text(Link(html, { href: METHOD_URL, tone: Tone.primary }), { size: "sm" }).children(
    Icon(html, { node: BookOpen }),
    messages.text("methodLink"),
  );
