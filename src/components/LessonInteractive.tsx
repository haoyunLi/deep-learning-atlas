import { normalizeSearch } from "../lib/search";
import { atlasQuery, resultLink, exampleLessonReturn } from "../lib/routing";
import { rememberReading } from "../lib/readingPosition";
import { paperLinks, paperHref } from "../data/paperLinks";
import { alignLessonAnchor } from "../lib/lessonAnchor";
import { useLayoutEffect, useRef } from "react";
import { mountCoverage } from "./coveragePractice";
import "./coverage-practice.css";
import { mountInstances } from "./instancePractice";
import "./instance-practice.css";
import TrialPractice from "./TrialPractice";
import type { Lesson } from "../data/lessons";
import AnimatedExplainer from "./AnimatedExplainer";
import HandCalculationSandbox from "./HandCalculationSandbox";
import LessonExercises from "./LessonExercises";
import FoundationContrasts from "./FoundationContrasts";
import CompleteLessonLab from "./CompleteLessonLab";
import { completeLabCatalog } from "../data/completeLabCatalog";
import {
  biologyConnections,
  biologyChapterUrl,
  biologyLabUrl,
} from "../data/biologyConnections";

function InstancePractice({ reading }: { reading: string }) {
  const host = useRef<HTMLElement>(null);
  useLayoutEffect(
    () =>
      mountInstances(host.current!, "ai", (section) => {
        rememberReading("segmentation-task-metrics", reading, section);
        const params = new URLSearchParams(reading);
        params.set("section", section);
        try {
          history.replaceState(
            history.state,
            "",
            "#/lesson/segmentation-task-metrics?" + params,
          );
        } catch {
          /* The tab bookmark still works. */
        }
      }),
    [reading],
  );
  return (
    <section
      className="pq-lab"
      id="instances"
      aria-labelledby="instances-title"
      tabIndex={-1}
      ref={host}
      onFocus={(event) => {
        const part =
          event.target.closest("[id^=instances-][tabindex]")?.id || "instances";
        rememberReading("segmentation-task-metrics", reading, part);
      }}
    />
  );
}

function CoveragePractice({ reading }: { reading: string }) {
  const host = useRef<HTMLElement>(null);
  useLayoutEffect(() => mountCoverage(host.current!, "ai"), []);
  return (
    <section
      className="rc-lab"
      id="coverage"
      aria-labelledby="rc-title"
      tabIndex={-1}
      ref={host}
      onFocus={() =>
        rememberReading("conformal-selective-prediction", reading, "coverage")
      }
    />
  );
}

export default function LessonInteractive({
  lesson,
  part,
  jump,
  reading = "",
  retry,
}: {
  lesson: Lesson;
  part: "visual" | "quiz";
  jump?: string;
  reading?: string;
  retry?: string | null;
}) {
  useLayoutEffect(() => {
    if (
      jump &&
      ((part === "quiz" && jump === "exercises") ||
        (part === "visual" && jump !== "exercises"))
    ) {
      const fromCheck = jump === "trials" && history.state?.fromTrialCheck;
      const target =
        (fromCheck && document.getElementById("trials-check")) ||
        (part === "quiz" &&
          retry &&
          document.getElementById("question-" + lesson.id + "-" + retry)) ||
        document.getElementById(jump);
      if (!target) return;
      if (fromCheck) {
        try {
          history.replaceState({ ...history.state, fromTrialCheck: false }, "");
        } catch {
          /* No change needed to the visible URL. */
        }
      }
      if (
        (part === "quiz" && retry) ||
        jump === "coverage" ||
        jump === "trials" ||
        jump.startsWith("instances") ||
        jump === "mix-opener" ||
        jump === "risk-opener" ||
        jump === "paper-opener"
      )
        target.focus({ preventScroll: true });
      return alignLessonAnchor(target);
    }
  }, [lesson.id, part, jump, retry]);
  const params = new URLSearchParams(reading);
  const origin = resultLink(params);
  const savedSearch = new URLSearchParams(
    atlasQuery(new URLSearchParams(params.get("atlas") || "")),
  );
  const term = normalizeSearch(savedSearch.get("q") || "");
  const paper =
    paperLinks.find(
      (p) =>
        p.lesson === lesson.id &&
        p.part &&
        p.terms.some((t) => normalizeSearch(t) === term),
    ) || paperLinks.find((p) => p.lesson === lesson.id);
  savedSearch.set("at", lesson.id);
  const search =
    origin?.href || (params.has("atlas") ? "#/atlas?" + savedSearch : "");
  const back =
    origin && params.has("compare") && jump === "animation" ? (
      <a className="lesson-context-back" href={origin.href}>
        ← {origin.label}
      </a>
    ) : null;
  return part === "quiz" ? (
    <LessonExercises
      key={lesson.id + (retry || "")}
      lessonId={lesson.id}
      retry={retry}
    />
  ) : (
    <>
      {paper && (
        <p className="training-lesson-link">
          <a
            id="paper-opener"
            href={paperHref(paper, reading)}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              const params = exampleLessonReturn(
                new URLSearchParams({ reading }),
                "paper",
              );
              rememberReading(lesson.id, params.toString());
              try {
                window.history.replaceState(
                  { ...window.history.state, resumeExperiment: false },
                  "",
                  "#/lesson/" + lesson.id + "?" + params,
                );
              } catch {
                /* The explicit link back still carries the lesson. */
              }
            }}
          >
            论文实验 · {paper.name}{" "}
            {paper.pair ? "切换条件，看结果差在哪" : "改参数，逐步算一遍"} →
          </a>
          {search && (
            <a className="paper-continue" href={search}>
              {origin?.label || "继续找课"} →
            </a>
          )}
        </p>
      )}
      {biologyConnections[lesson.id] && (
        <p className="training-lesson-link">
          <strong>先连接生物对象：</strong>{" "}
          <a href={biologyChapterUrl(biologyConnections[lesson.id].chapter)}>
            {biologyConnections[lesson.id].label} ↗
          </a>{" "}
          ·{" "}
          <a href={biologyLabUrl(biologyConnections[lesson.id].lab)}>
            Bio/CS 机制实验 ↗
          </a>
        </p>
      )}
      {[
        "model-evaluation",
        "domain-shift",
        "cohort-design",
        "agent-evaluation",
        "segmentation-task-metrics",
      ].includes(lesson.id) && (
        <p className="training-lesson-link">
          <a
            id="mix-opener"
            href={"#/mix?" + new URLSearchParams({ from: lesson.id, reading })}
          >
            分组实验 · 每个子组都更好，总体为什么反而更差？ →
          </a>
        </p>
      )}
      {[
        "spatial-assignment",
        "structured-assignment-inference",
        "count-mixture-background",
        "calibration-uncertainty",
      ].includes(lesson.id) && (
        <p className="training-lesson-link">
          <a
            id="risk-opener"
            href={
              "#/assignment-risk?" +
              new URLSearchParams({ from: lesson.id, reading })
            }
          >
            Bin-to-cell 实验 · 同样的平均计数，越过阈值的概率相同吗？ →
          </a>
        </p>
      )}
      {lesson.id === "backpropagation" && (
        <p className="training-lesson-link">
          <a href="#/studio/training">
            进一步：把 Forward、两层 chain rule 与同时 SGD 串成一轮可调计算 →
          </a>
        </p>
      )}
      {completeLabCatalog[lesson.id] ? (
        <CompleteLessonLab key={lesson.id} lesson={lesson}>
          {back}
        </CompleteLessonLab>
      ) : (
        <AnimatedExplainer key={lesson.id} lesson={lesson}>
          {back}
        </AnimatedExplainer>
      )}
      {lesson.id === "segmentation-task-metrics" && (
        <InstancePractice reading={reading} />
      )}
      {lesson.id === "agent-evaluation" && (
        <TrialPractice reading={reading} search={search} />
      )}
      {lesson.id === "conformal-selective-prediction" && (
        <CoveragePractice reading={reading} />
      )}
      <FoundationContrasts key={`contrast-${lesson.id}`} lessonId={lesson.id} />
      <HandCalculationSandbox
        key={`sandbox-${lesson.id}`}
        lessonId={lesson.id}
      />
    </>
  );
}
