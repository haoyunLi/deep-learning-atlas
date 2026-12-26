import { useLayoutEffect, useState } from "react";
import { resumeReading, tabLesson } from "../lib/readingPosition";
import { lessons } from "../data/lessons";
import { useStudyState } from "../lib/studyState";
import {
  readReviewFilter,
  retryHref,
  reviewQueue,
  saveReviewFilter,
  type ReviewFilter,
} from "../lib/reviewPractice";
import "../study.css";
import "./reviewPractice.css";

const filters = [
  ["all", "全部"],
  ["mechanism", "机制"],
  ["decision", "选型 / 排错"],
] as const;

export default function StudyReview() {
  const state = useStudyState();
  const [filter, setFilter] = useState(readReviewFilter);
  const { answered, wrong } = reviewQueue(state.attempts);
  const matches = (kind: ReviewFilter) =>
    kind === "all"
      ? wrong
      : wrong.filter(({ exercise }) => exercise.kind === kind);
  const visible = matches(filter);
  const bookmark = tabLesson();
  const last =
    lessons.find((lesson) => lesson.id === bookmark) ??
    lessons.find((lesson) => lesson.id === state.lastLesson);
  useLayoutEffect(() => {
    const from = new URLSearchParams(window.location.hash.split("?")[1]).get(
      "at",
    );
    if (!from) return;
    const anchor =
      document.getElementById("review-" + from) ??
      document.getElementById("review-queue");
    anchor?.focus({ preventScroll: true });
    anchor?.scrollIntoView({ behavior: "instant", block: "start" });
  }, []);
  function choose(kind: ReviewFilter) {
    setFilter(kind);
    saveReviewFilter(kind);
  }
  return (
    <main className="utility-page page-gutter study-review">
      <div className="utility-heading">
        <a href="#/atlas">← 算法图谱</a>
        <h1>学习记录与错题复习</h1>
        <p>先试着解释自己的判断，再对照上次的选择。</p>
      </div>
      <div className="study-metrics">
        <div>
          <strong>
            {state.completed.length}/{lessons.length}
          </strong>
          <span>标记已学</span>
        </div>
        <div>
          <strong>
            {answered}/{lessons.length * 2}
          </strong>
          <span>已作答</span>
        </div>
        <div>
          <strong>{answered - wrong.length}</strong>
          <span>最近一次答对</span>
        </div>
        <div>
          <strong>{wrong.length}</strong>
          <span>待复习题目</span>
        </div>
      </div>
      {last && (
        <a className="study-resume" href={resumeReading(last.id)}>
          继续上次阅读 · {last.title} →
        </a>
      )}
      {state.storageUnavailable && (
        <p className="study-note" role="status">
          当前浏览器无法保存，只能保留本次打开期间的记录。
        </p>
      )}
      <a href="#/transfer" className="review-transfer">
        变式混练 · 试一组不同条件的题 →
      </a>
      <h2 id="review-queue" tabIndex={-1}>
        值得再想一遍 <span>Review mistakes</span>
      </h2>
      {wrong.length ? (
        <>
          <div
            className="review-filters"
            role="group"
            aria-label="按题型筛选错题"
          >
            {filters.map(([kind, label]) => (
              <button
                type="button"
                key={kind}
                aria-pressed={filter === kind}
                onClick={() => choose(kind)}
              >
                {label} <span>{matches(kind).length}</span>
              </button>
            ))}
          </div>
          <div className="study-review-list">
            {visible.length ? (
              <>
                <div className="review-count" role="status">
                  共 {visible.length} 题，最近答错的排在前面
                </div>
                {visible.map((item) => {
                  const { lesson, exercise, attempt } = item;
                  return (
                    <article
                      id={"review-" + exercise.id}
                      tabIndex={-1}
                      key={exercise.id}
                    >
                      <h3>
                        <a href={`#/lesson/${lesson.id}`}>{lesson.title} →</a>
                      </h3>
                      <div>
                        <strong>
                          {exercise.kind === "mechanism"
                            ? "机制"
                            : "选型 / 排错"}{" "}
                          · {exercise.question}
                        </strong>
                        <details>
                          <summary>查看上次选择</summary>
                          <p>
                            {String.fromCharCode(65 + attempt.selected)}.{" "}
                            {exercise.options[attempt.selected]}
                          </p>
                        </details>
                        <a className="retry-link" href={retryHref(item)}>
                          重答这道
                          {exercise.kind === "mechanism"
                            ? "机制题"
                            : "选型题"}{" "}
                          →
                        </a>
                      </div>
                    </article>
                  );
                })}
              </>
            ) : (
              <div className="review-count" role="status">
                这一类没有待复习的题目。
                <button type="button" onClick={() => choose("all")}>
                  查看其他 {wrong.length} 道错题 →
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="study-empty">
          <strong>
            {answered ? "目前没有待复习的错题" : "还没有答题记录"}
          </strong>
          <p>
            {answered
              ? "继续学习其他课程，或尝试解释某个参数为何改变结果。"
              : "从感兴趣的课程开始，完成课程末尾的两道练习后，这里会显示复习线索。"}
          </p>
          <a href="#/guide">按任务选择起点 →</a>
        </div>
      )}
      <h2>
        已学课程 <span>Reading history</span>
      </h2>
      <div className="study-read-list">
        {state.completed.length ? (
          lessons
            .filter((l) => state.completed.includes(l.id))
            .map((lesson) => (
              <a key={lesson.id} href={`#/lesson/${lesson.id}`}>
                {lesson.title} →
              </a>
            ))
        ) : (
          <p>课程页的“标记已学”可以记录阅读进度。</p>
        )}
      </div>
      <p className="study-note">
        阅读标记和答题结果分别保存在当前浏览器，无账号同步。答对两题也建议回看易混的条件。再次提交会更新该题记录，题目修订后旧答案不计入本页。
      </p>
    </main>
  );
}
