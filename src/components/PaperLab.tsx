import { useLayoutEffect, useRef } from "react";
import { lessons } from "../data/lessons";
import { paperCases } from "../data/paperCases";
import { paperPairs } from "../data/paperPairs";
import { paperLinks } from "../data/paperLinks";
import { exampleLessonReturn } from "../lib/routing";
import { paperSketch } from "./paperSketch";
import { mountPaperLab, roundTrip } from "./paperDesk";
import "./paper-lab.css";

export default function PaperLab({ query }: { query: string }) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const params = new URLSearchParams(query);
    const trip = roundTrip("ai", params);
    const current =
      paperCases.find((c) => c.id === params.get("case")) || paperCases[0];
    const source = paperLinks.find((p) => p.lesson === params.get("from"));
    const title = lessons.find((l) => l.id === source?.lesson)?.title;
    const tabs = paperCases.map(({ id }) => {
      const next = new URLSearchParams({ case: id });
      if (trip) next.set("pass", trip);
      if (source) {
        next.set("from", source.lesson);
        next.set("reading", params.get("reading") || "");
      }
      return "#/papers?" + next;
    });
    return mountPaperLab(root.current!, {
      cases: paperCases,
      pairs: paperPairs,
      current,
      sketch: paperSketch,
      tabs,
      site: "ai",
      resume: params.get("part") === "resume",
      trip,
      inputValue:
        current.id === "boundary"
          ? Number(params.get("cut"))
          : Number(params.get("similarity")) / 100,
      compare: params.get("part") === "compare",
      back: source
        ? "#/lesson/" +
          source.lesson +
          "?" +
          exampleLessonReturn(params, "paper")
        : "#/",
      backText: title ? "← 返回课程 · " + title : "← 学习首页",
      lesson: (entry) =>
        "#/lesson/" + ("lesson" in entry ? entry.lesson : entry.ai),
      related:
        current.id === "boundary"
          ? {
              label: "Bio/CS · 看 G 计数转移 ↗",
              url: "https://haoyunli.github.io/intro-to-bio-for-computational-biology/paper-lab.html?case=boundary",
            }
          : current.id === "omiclip"
            ? {
                label: "Bio/CS · 看独立验证误差 ↗",
                url: "https://haoyunli.github.io/intro-to-bio-for-computational-biology/paper-lab.html?case=omiclip",
              }
            : current.bio
              ? {
                  label: "Bio/CS · 跨模态证据链 ↗",
                  url:
                    "https://haoyunli.github.io/intro-to-bio-for-computational-biology/textbook.html#" +
                    current.bio,
                }
              : {
                  label: "Bio/CS · 空间分型实验 ↗",
                  url: "https://haoyunli.github.io/intro-to-bio-for-computational-biology/paper-lab.html?case=sthd",
                },
    });
  }, [query]);
  return <main ref={root} className="paper-lab" />;
}
