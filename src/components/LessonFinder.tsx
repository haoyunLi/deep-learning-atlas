import { resumeReading } from "../lib/readingPosition";
import { useMemo, useState } from "react";
import { lessons } from "../data/lessons";
import { lessonSearchRank, matchesLesson } from "../lib/search";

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
          {matches.slice(0, 3).map(({ lesson }) => (
            <a
              key={lesson.id}
              href={
                "#/lesson/" +
                lesson.id +
                "?" +
                new URLSearchParams({ atlas: search })
              }
            >
              {lesson.title}
              <span aria-hidden="true">→</span>
            </a>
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
          <a href="#/review">复习错题 →</a>
        </div>
      )}
    </div>
  );
}
