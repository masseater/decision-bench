import type { verbatim } from "@r_masseater/plover";
import { Cluster, Icon, List, Text } from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";

type LocalizedText = ReturnType<typeof verbatim>;

/**
 * @hime5 decision-bench.note-list.note
 * @stability experimental
 */
export type Note = Readonly<{ icon: IconNode; text: LocalizedText }>;

/** @stability experimental */
export const NoteList = <Msg>({
  html,
  notes,
}: Readonly<{ html: Html.H<Msg>; notes: readonly Note[] }>): ReturnType<
  Html.H<Msg>["ul"]["attr"]
> =>
  Text(List(html.ul, { gap: "xs" }), { size: "sm", quiet: true }).children(
    pipe(
      notes,
      Arr.map(({ icon, text }) =>
        Cluster(html.li, { gap: "sm", align: "start", nowrap: true })
          .key(text)
          .children(Icon(html, { node: icon }), html.span.children(text)),
      ),
    ),
  );
