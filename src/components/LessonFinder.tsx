import { paperLinks, paperHref } from "../data/paperLinks";
import { coverageTerms, instanceTerms, normalizeSearch } from "../lib/search";
import { resumeReading } from "../lib/readingPosition";
import { useMemo, useState } from "react";
import { handCalculationLessonIds } from "../data/animationCatalog";
import { linkedLabForLesson } from "../data/linkedLabs";
import { bioExperimentHref } from "../lib/routing";
import { lessons } from "../data/lessons";
import { lessonSearchRank, matchesLesson } from "../lib/search";

function lastExperiment() {
  try {
    const id = window.sessionStorage.getItem("ai:active-paper");
    const paper = paperLinks.find((p) => p.id === id && !p.pair);
    if (!paper) return;
    const topics = new Map([
      ["donor", "donor MAE"],
      ["pairing", "RNA 错配"],
      ["threshold", "边界阈值"],
      ["compare", "对照"],
      ["check", "检验题"],
    ]);
    let topic;
    try {
      const work = JSON.parse(
        window.sessionStorage.getItem("ai:paper-lab-v1:" + id) || "null",
      );
      if (typeof work?.resumeAt === "string")
        topic = topics.get(work.resumeAt.split(":")[0]);
    } catch {
      // A damaged sub-exercise record should not hide the last known paper.
    }
    const name = paper.id === "distillation" ? "蒸馏" : paper.name;
    return { id: paper.id, name, topic };
  } catch {
    return undefined;
  }
}

// Link directly to the matching Bio/CS case, without passing the learner's query.
const biologyCases: Record<string, [string, string]> = {
  enact: ["ENACT", "enact"],
  bin2cell: ["Bin2cell", "enact&part=compare"],
  sthd: ["STHD", "sthd"],
  cellpose: ["Cellpose", "sthd&part=compare"],
  scdesign3: ["scDesign3", "scdesign3"],
  cellphonedb: ["CellPhoneDB", "scdesign3&part=compare"],
  csgo: ["CSGO", "boundary"],
  mesmer: ["Mesmer", "boundary&part=compare"],
  tissuenet: ["TissueNet", "boundary&part=compare"],
};

// Offer one concrete next action alongside the best course match. Keep
// the course as the first link and carry its search context into the lab.
function quickExperiment(id: string, search: string) {
  const reading = new URLSearchParams({ atlas: search }).toString();
  const example = new URLSearchParams({ from: id, reading });
  if (id === "agent-evaluation")
    return ["算概率", "#/lesson/" + id + "?section=trials&" + reading];
  const term = normalizeSearch(new URLSearchParams(search).get("q") || "");
  if (
    id === "segmentation-task-metrics" &&
    instanceTerms.some((t) => normalizeSearch(t) === term)
  )
    return ["切边界", "#/lesson/" + id + "?section=instances&" + reading];
  if (
    id === "conformal-selective-prediction" &&
    coverageTerms.some((t) => normalizeSearch(t) === term)
  )
    return ["调阈值", "#/lesson/" + id + "?section=coverage&" + reading];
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
          paper.part === "donor"
            ? "比较误差"
            : paper.part === "pairing"
              ? "交换 RNA"
              : "论文实验",
          paperHref(paper, new URLSearchParams({ atlas: search }).toString()),
        ]
      : matches.length && quickExperiment(matches[0].lesson.id, search);
  const last = lessons.find((l) => l.id === lastId);
  const active = lastExperiment();
  const term = normalizeSearch(query);
  const other = Object.hasOwn(biologyCases, term) ? biologyCases[term] : null;
  return (
    <div className="lesson-finder">
      <a
        className={last ? "finder-resume" : "finder-start"}
        href={last ? resumeReading(last.id) : "#/lesson/neural-networks"}
      >
        {last ? "接着读 · " + last.title : "第 1 课 · 模型怎样做预测？"}
        <span aria-hidden="true">→</span>
      </a>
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
          placeholder="搜 EM、梯度爆炸或课号…"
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
              : other
                ? "这篇论文有对应的 Bio/CS 实验。"
                : "没有匹配的课程，试试更短的词。"}
          </p>
          {other && (
            <a
              className="finder-bio"
              href={
                "https://haoyunli.github.io/intro-to-bio-for-computational-biology/paper-lab.html?case=" +
                other[1]
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Bio/CS · {other[0]} 论文实验 ↗
            </a>
          )}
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
          <a href="#/landscape">探索 AI 全景 →</a>
          <a href="#/bio-algorithms?lab=em">Spatial 实验 →</a>
          <a
            href={
              active
                ? "#/papers?case=" + active.id + "&part=resume"
                : "#/papers"
            }
          >
            {active ? (
              <span>
                接着算 · {active.name}{" "}
                {active.topic ? (
                  <span className="finder-part">{active.topic} →</span>
                ) : (
                  " →"
                )}
              </span>
            ) : (
              "论文实验 →"
            )}
          </a>
          <a href="#/review">复习错题 →</a>
        </div>
      )}
    </div>
  );
}
