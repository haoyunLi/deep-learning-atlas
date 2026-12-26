import { paperLinks, paperHref } from "../data/paperLinks";
import { normalizeSearch } from "../lib/search";
import { resumeReading } from "../lib/readingPosition";
import { useMemo, useState } from "react";
import { handCalculationLessonIds } from "../data/animationCatalog";
import { linkedLabForLesson } from "../data/linkedLabs";
import { bioExperimentHref } from "../lib/routing";
import { lessons } from "../data/lessons";
import { lessonSearchRank, matchesLesson } from "../lib/search";

// Offer one concrete next action alongside the best course match. Keep
// the course as the first link and carry its search context into the lab.
function quickExperiment(id: string, search: string) {
  const reading = new URLSearchParams({ atlas: search }).toString();
  const example = new URLSearchParams({ from: id, reading });
  if (id === "spatial-assignment" || id === "structured-assignment-inference")
    return ["算归属", "#/assignment-risk?" + example];
  if (id === "domain-shift") return ["做对照", "#/mix?" + example];
  const lab = linkedLabForLesson(id);
  if (lab?.id.startsWith("bio-"))
    return [
      "调参数",
      bioExperimentHref(lab.id.slice("bio-".length), id, reading),
    ];
  const hand = handCalculationLessonIds.includes(id);
  return [
    hand ? "手算" : "看演示",
    "#/lesson/" + id + "?" + (hand ? "sandbox" : "animation") + "=1&" + reading,
  ];
}

export default function LessonFinder({ lastId }: { lastId?: string }) {
  const [draft, setDraft] = useState<string>(() => {
    const value =
      typeof window !== "undefined" && window.history.state?.homeQuery;
    return typeof value === "string" ? value : "";
  });
  function edit(value: string) {
    setDraft(value);
    try {
      window.history.replaceState(
        { ...window.history.state, homeQuery: value },
        "",
      );
    } catch {
      /* Some browsers limit rapid history writes. */
    }
  }
  const query = draft.trim();
  const matches = useMemo(
    () =>
      query
        ? lessons
            .filter((l) => matchesLesson(l, query))
            .map((lesson) => ({
              lesson,
              rank: lessonSearchRank(lesson, query),
            }))
            .sort((a, b) => b.rank - a.rank)
        : [],
    [query],
  );
  const search = query ? new URLSearchParams({ q: query }).toString() : "";
  const dest = "#/atlas" + (search ? "?" + search : "");
  const paper = paperLinks.find((p) =>
    p.terms.some((t) => normalizeSearch(t) === normalizeSearch(query)),
  );
  const action =
    paper && paper.lesson === matches[0]?.lesson.id
      ? [
          "论文实验",
          paperHref(paper, new URLSearchParams({ atlas: search }).toString()),
        ]
      : matches.length && quickExperiment(matches[0].lesson.id, search);
  const last = lessons.find((l) => l.id === lastId);
  return (
    <div className="lesson-finder">
      <form
        role="search"
        aria-label="首页找课"
        onSubmit={(e) => {
          e.preventDefault();
          if (location.hash !== dest) location.hash = dest;
          document
            .getElementById("atlas")
            ?.scrollIntoView({ behavior: "instant" });
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
        }}
      >
        <input
          type="search"
          aria-label="快速找课"
          placeholder="搜 EM、图卷积…"
          value={draft}
          onChange={(e) => edit(e.target.value)}
          autoComplete="off"
          enterKeyHint="search"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.nativeEvent.isComposing) edit("");
          }}
        />
        <button type="submit">{query ? "看结果" : "全部课程"}</button>
      </form>
      {query ? (
        <div className="lesson-hits">
          <p role="status">
            {matches.length
              ? "找到 " + matches.length + " 节课"
              : "没有匹配的课程，试试更短的词。"}
          </p>
          {matches.slice(0, 3).map(({ lesson }, i) => (
            <div className="finder-match" key={lesson.id}>
              <a
                href={
                  "#/lesson/" +
                  lesson.id +
                  "?" +
                  new URLSearchParams({ atlas: search })
                }
              >
                {lesson.title}
                {i !== 0 && <span aria-hidden="true">→</span>}
              </a>
              {i === 0 && action && (
                <a
                  className="finder-try"
                  href={action[1]}
                  aria-label={action[0] + " · " + lesson.title}
                >
                  {action[0]} →
                </a>
              )}
            </div>
          ))}
          {matches.length > 3 ? (
            <a href={dest}>展开全部结果与筛选 →</a>
          ) : (
            !matches.length && (
              <a href={"#/glossary?" + search}>去术语表查找 →</a>
            )
          )}
        </div>
      ) : (
        <div className="finder-routes">
          {last && (
            <a className="finder-resume" href={resumeReading(last.id)}>
              接着读 · {last.title} →
            </a>
          )}
          <a href="#/landscape">探索 AI 全景 →</a>
          <a href="#/bio-algorithms?lab=em">Spatial 实验 →</a>
          <a href="#/papers">论文实验 →</a>
          <a href="#/review">复习错题 →</a>
        </div>
      )}
    </div>
  );
}
