import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { replaceHash } from "../lib/routing";
import { lessons } from "../data/lessons";
import { guideTasks } from "../data/modelGuide";
import "../guidance.css";
import "./model-guide.css";

const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));

const contextKey = "dla-guide-context:";
function focusSection(id: string, position: ScrollLogicalPosition = "start") {
  const element = document.getElementById(id);
  if (!element) return;
  element.focus({ preventScroll: true });
  if (id === "guidance-task-result") {
    // The global 90 px scroll padding would leave the previous task's label
    // above the selected one on phones. Here the site header scrolls away.
    window.scrollBy({
      top: element.getBoundingClientRect().top - 18,
      behavior: "instant",
    });
  } else element.scrollIntoView({ behavior: "instant", block: position });
}

export default function ModelGuide({
  routeQuery = "",
}: {
  routeQuery?: string;
}) {
  const params = new URLSearchParams(routeQuery);
  const task =
    guideTasks.find((item) => item.id === params.get("task")) ?? guideTasks[0];
  const context =
    task.contexts.find((item) => item.id === params.get("context")) ??
    task.contexts[0];
  const at = params.get("at");
  const contexts = useRef<Record<string, string>>({});
  const changedHere = useRef(false);

  useLayoutEffect(() => {
    contexts.current[task.id] = context.id;
    try {
      window.sessionStorage.setItem(contextKey + task.id, context.id);
    } catch {
      /* In-memory switching still works. */
    }
    // Switching a radio must not steal keyboard focus or jump as text reflows.
    if (changedHere.current) {
      changedHere.current = false;
      return;
    }
    if (at && document.getElementById("guide-at-" + at)) {
      focusSection("guide-at-" + at);
    } else if (routeQuery) focusSection("guidance-task-result");
  }, [routeQuery, task, context, at]);

  function chooseTask(item: typeof task) {
    let previous = contexts.current[item.id];
    try {
      previous ||= window.sessionStorage.getItem(contextKey + item.id) || "";
    } catch {
      /* Session storage may be unavailable. */
    }
    const chosen =
      item.contexts.find((option) => option.id === previous) ??
      item.contexts[0];
    if (item.id === task.id) focusSection("guidance-task-result");
    replaceHash(
      "/guide",
      new URLSearchParams({ task: item.id, context: chosen.id }),
    );
  }
  function chooseCondition(id: string) {
    changedHere.current = true;
    replaceHash("/guide", new URLSearchParams({ task: task.id, context: id }));
  }
  function origin(anchor: string) {
    return new URLSearchParams({
      task: task.id,
      context: context.id,
      at: anchor,
    }).toString();
  }
  // Keep Back on the exact result even when the initial URL was just #/guide.
  // Leave modified clicks alone so opening a second tab does not move this one.
  function trail(anchor: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.defaultPrevented
      )
        return;
      window.history.replaceState(
        window.history.state,
        "",
        "#/guide?" + origin(anchor),
      );
    };
  }
  function course(id: string, anchor = id) {
    return `#/lesson/${id}?${new URLSearchParams({ guide: origin(anchor) })}`;
  }
  function compare(a: string, b: string, anchor = "compare") {
    return "#/compare?" + new URLSearchParams({ a, b, guide: origin(anchor) });
  }
  const recommendations = context.recommendationIds.map((id) =>
    task.recommendations.find((item) => item.lessonId === id)!,
  );

  const [first, second, third] = recommendations;
  function editConditions() {
    if (!at) focusSection("guidance-task-result");
    else
      replaceHash(
        "/guide",
        new URLSearchParams({ task: task.id, context: context.id }),
      );
  }
  const toTasks = () => focusSection("guide-task-" + task.id, "center");

  return (
    <main className="guidance-page guidance-model-guide page-gutter">
      <header className="guidance-heading">
        <a className="guidance-back" href="#/atlas">
          ← 算法图谱
        </a>
        <span className="guidance-eyebrow">MODEL GUIDE / 从问题出发</span>
        <h1>从任务选模型</h1>
        <p>
          先选任务和数据条件，再比较 2–3 个方案的初始设置、适用边界和评估方法。
        </p>
      </header>

      <div className="guidance-guide-layout">
        <nav className="guidance-task-nav" aria-label="选择建模任务">
          <h2>
            <span>01</span> 选择任务
          </h2>
          <div className="guidance-task-buttons">
            {guideTasks.map((item, index) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={task.id === item.id}
                aria-controls="guidance-task-result"
                id={"guide-task-" + item.id}
                onClick={() => chooseTask(item)}
              >
                <span className="guidance-task-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <strong>{item.title}</strong>
                  {item.english.toLowerCase() !== item.title.toLowerCase() && (
                    <span lang="en">{item.english}</span>
                  )}
                </span>
                <span className="guidance-task-arrow" aria-hidden="true">
                  →
                </span>
              </button>
            ))}
          </div>
        </nav>

        <section
          id="guidance-task-result"
          className="guidance-task-result"
          tabIndex={-1}
          aria-labelledby="guidance-task-title"
        >
          <div className="guidance-task-intro">
            <div className="guide-task-tools">
              <span className="guidance-eyebrow">{task.english}</span>
              <button type="button" onClick={toTasks}>
                改选任务 ↑
              </button>
            </div>
            <h2 id="guidance-task-title">{task.title}</h2>
            <p>{task.description}</p>
          </div>
          <fieldset className="guidance-context" key={task.id}>
            <legend>
              <span>02</span> {task.question}
            </legend>
            <div className="guidance-context-options">
              {task.contexts.map((item) => (
                <label
                  key={item.id}
                  className={
                    context.id === item.id ? "guidance-context-selected" : ""
                  }
                >
                  <input
                    type="radio"
                    name={`guidance-context-${task.id}`}
                    value={item.id}
                    checked={context.id === item.id}
                    onChange={() => chooseCondition(item.id)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="guidance-baseline">
            <span className="guidance-eyebrow">先建立参照 / BASELINE</span>
            <p>{context.baseline}</p>
          </div>
          <div
            className="guidance-option-heading"
            id="guide-at-results"
            tabIndex={-1}
          >
            <h3>
              <span>03</span> 带着理由比较
            </h3>
            <p role="status" aria-live="polite">
              {context.label} · {recommendations.length} 个起点
            </p>
          </div>
          <div className="guide-comparison" id="guide-at-compare" tabIndex={-1}>
            <a
              href={compare(first.lessonId, second.lessonId)}
              onClick={trail("compare")}
            >
              {first.name} ↔ {second.name} <span>并排比较 →</span>
            </a>
            {third && (
              <details
                key={task.id + context.id}
                open={at === "alternate"}
                id="guide-at-alternate"
                tabIndex={-1}
              >
                <summary>与 {third.name} 比较</summary>
                {[first, second].map((item) => (
                  <a
                    key={item.lessonId}
                    href={compare(item.lessonId, third.lessonId, "alternate")}
                    onClick={trail("alternate")}
                  >
                    {item.name} ↔ {third.name} →
                  </a>
                ))}
              </details>
            )}
          </div>
          <div className="guidance-recommendations">
            {recommendations.map((recommendation, index) => (
              <article
                className="guidance-recommendation"
                id={"guide-at-" + recommendation.lessonId}
                tabIndex={-1}
                key={`${task.id}-${recommendation.lessonId}`}
              >
                <header>
                  <span className="guidance-recommendation-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <span className="guidance-option-role">
                      {recommendation.role}
                    </span>
                    <h4>{recommendation.name}</h4>
                  </div>
                </header>
                <p className="guidance-reason">{recommendation.reason}</p>
                <h5>第一轮怎么设置</h5>
                <ul>
                  {recommendation.settings.map((setting) => (
                    <li key={setting}>{setting}</li>
                  ))}
                </ul>
                <p className="guidance-limitation">
                  <strong>适用边界</strong>
                  {recommendation.limitation}
                </p>
                <a
                  className="guidance-course-link"
                  href={course(recommendation.lessonId)}
                  onClick={trail(recommendation.lessonId)}
                >
                  学习原理与完整配方 <span aria-hidden="true">↗</span>
                  <span className="guidance-sr-only">
                    · {recommendation.name}
                  </span>
                </a>
              </article>
            ))}
          </div>
          <section
            className="guidance-evaluation"
            aria-labelledby="guidance-evaluation-title"
          >
            <h3 id="guidance-evaluation-title">
              <span>04</span> 怎样证明它有效
            </h3>
            <ul>
              {task.evaluation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="guidance-caveat">
              这些是待验证的实验起点。用同一数据边界、质量指标、资源预算和错误分析决定最终方案。
            </p>
          </section>
          <section
            className="guidance-preparation"
            id="guide-at-preparation"
            tabIndex={-1}
            aria-labelledby="guidance-preparation-title"
          >
            <h3 id="guidance-preparation-title">动手前，补齐这几块</h3>
            <div className="guidance-lesson-links">
              {task.preparationIds.map((id) => (
                <a
                  key={id}
                  href={course(id, "preparation")}
                  onClick={trail("preparation")}
                >
                  {lessonById.get(id)?.title ?? id}{" "}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </section>
          <div
            className="guidance-guide-actions"
            id="guide-at-glossary"
            tabIndex={-1}
          >
            <a
              href={compare(first.lessonId, second.lessonId)}
              onClick={trail("compare")}
            >
              并排比较模型 →
            </a>
            <a
              href={
                "#/glossary?" +
                new URLSearchParams({ guide: origin("glossary") })
              }
              onClick={trail("glossary")}
            >
              查术语 →
            </a>
            <button type="button" onClick={editConditions}>
              修改条件 ↑
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
