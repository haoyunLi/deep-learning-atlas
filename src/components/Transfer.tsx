import { useLayoutEffect, useRef, useState } from "react";
import {
  activeTopic,
  deal,
  itemFor,
  resume,
  retry,
  save,
  topics,
  type Topic,
} from "../lib/transfer";
import { replaceHash } from "../lib/routing";
import "./transfer.css";

const letter = (choice: number) => "ABC"[choice];

export default function Transfer({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const topic = activeTopic(params.get("topic"));
  const at = params.get("at");
  const [round, setRound] = useState(() => resume(topic));
  const [temporary, setTemporary] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const { cards, index, review } = round;
  const card = cards[index];
  const current = card && itemFor(card.id)!;
  const done = cards.filter((c) => c.choice !== null);
  const correct = done.filter(
    (c) => c.choice === itemFor(c.id)!.problem.answer,
  ).length;
  useLayoutEffect(() => {
    setTemporary(!save(round));
  }, [round]);
  useLayoutEffect(() => {
    if (!at) return;
    const report = Array.from(
      document.querySelectorAll<HTMLDetailsElement>("[data-report-id]"),
    ).find((row) => row.dataset.reportId === at);
    if (report) report.open = true;
    const target =
      report?.querySelector("summary") ||
      (card?.id === at ? feedback.current : null);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [at]);
  const focusQuestion = () =>
    requestAnimationFrame(() => {
      const target = panel.current;
      target?.focus({ preventScroll: true });
      if (
        target &&
        (target.getBoundingClientRect().top < 0 ||
          target.getBoundingClientRect().top > window.innerHeight * 0.4)
      )
        target.scrollIntoView({ block: "start", behavior: "instant" });
    });
  function choose(choice: number) {
    if (card.choice !== null) return;
    setRound({
      ...round,
      cards: cards.map((c, i) => (i === index ? { ...c, choice } : c)),
    });
    requestAnimationFrame(() => {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
    });
  }
  const course = (id: string) => {
    const entry = itemFor(id)!;
    const to = new URLSearchParams({
      section: entry.decision ? "usage" : "mechanics",
      transfer: new URLSearchParams({ topic, at: id }).toString(),
    });
    return "#/lesson/" + entry.lesson.id + "?" + to;
  };
  function markEvidence(
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    history.replaceState(
      history.state,
      "",
      "#/transfer?" + new URLSearchParams({ topic, at: id }),
    );
  }
  return (
    <main className="transfer-page page-gutter">
      <div className="transfer-top">
        <a href="#/review">← 学习记录</a>
        <label>
          选题{" "}
          <select
            aria-label="选择练习主题"
            value={topic}
            onChange={(e) => {
              const next = e.target.value as Topic;
              replaceHash("/transfer", new URLSearchParams({ topic: next }));
            }}
          >
            {Object.entries(topics).map(([id, label]) => (
              <option key={id} value={id}>
                {id === "spatial" ? "Spatial / scRNA" : label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <h1>换个条件，再推一步</h1>
      <p className="transfer-intro">
        每组 5 题，答完可单练错题。
        {temporary
          ? "浏览器存储受限，刷新可能丢失进度。"
          : "进度只留在当前标签页。"}
        不计入课后成绩。
      </p>
      <section
        className="transfer-round"
        ref={panel}
        tabIndex={-1}
        aria-label={topics[topic]}
      >
        <div className="transfer-progress">
          <strong>
            {review ? "错题重练" : current ? topics[current.topic] : "本组回顾"}
          </strong>
          <div role="list" aria-label="本组作答进度">
            {cards.map((c, i) => {
              const mark =
                c.choice === null
                  ? ""
                  : c.choice === itemFor(c.id)!.problem.answer
                    ? "✓"
                    : "×";
              return (
                <span
                  role="listitem"
                  key={c.id}
                  data-mark={mark}
                  aria-label={
                    "第 " +
                    (i + 1) +
                    " 题" +
                    (mark === "✓" ? "已答对" : mark ? "待复习" : "未作答")
                  }
                  aria-current={i === index ? "step" : undefined}
                >
                  {mark || i + 1}
                </span>
              );
            })}
          </div>
        </div>
        {current ? (
          <div key={card.id} data-transfer-id={card.id}>
            <p className="transfer-count">
              第 {index + 1} / {cards.length} 题 ·
              {current.decision ? "选型与排错" : "中间计算"} ·{" "}
              {current.lesson.title}
            </p>
            <h2 id="transfer-prompt">{current.problem.question}</h2>
            <div
              className="transfer-options"
              role="group"
              aria-labelledby="transfer-prompt"
            >
              {current.problem.options.map((text, i) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => choose(i)}
                  disabled={card.choice !== null}
                  aria-pressed={card.choice === i}
                  data-state={
                    card.choice === null
                      ? ""
                      : i === current.problem.answer
                        ? "correct"
                        : card.choice === i
                          ? "wrong"
                          : ""
                  }
                >
                  <b>{letter(i)}</b>
                  <span>{text}</span>
                  {card.choice !== null && i === current.problem.answer ? (
                    <em>✓</em>
                  ) : card.choice === i ? (
                    <em>×</em>
                  ) : null}
                </button>
              ))}
            </div>
            {card.choice === null ? (
              <p className="transfer-before">选一个答案，查看两步推导。</p>
            ) : (
              <div
                className="transfer-feedback"
                tabIndex={-1}
                ref={feedback}
                role="status"
              >
                <strong>
                  {card.choice === current.problem.answer
                    ? "答对了"
                    : "选了 " +
                      letter(card.choice) +
                      "，正确答案是 " +
                      letter(current.problem.answer)}
                </strong>
                <ol>
                  {current.problem.steps.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
                <div className="transfer-actions">
                  <a
                    href={course(card.id)}
                    onClick={(e) => markEvidence(e, card.id)}
                  >
                    回看本课{current.decision ? "适用条件" : "计算步骤"} →
                  </a>
                  <button
                    onClick={() => {
                      setRound({ ...round, index: index + 1 });
                      focusQuestion();
                    }}
                  >
                    {index === cards.length - 1 ? "看本组回顾" : "下一题 →"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <h2>
              这组答对 {correct} / {cards.length} 题
            </h2>
            <p className="transfer-count">
              {correct === cards.length
                ? "再换一组，试着先预测变化方向。"
                : "点课程回看依据，或遮住答案，只练刚才答错的题。"}
            </p>
            <ol className="transfer-report">
              {cards.map((c, i) => {
                const item = itemFor(c.id)!;
                const ok = c.choice === item.problem.answer;
                return (
                  <li key={c.id}>
                    <details data-report-id={c.id}>
                      <summary>
                        <span data-correct={ok}>{ok ? "✓" : "×"}</span>
                        {i + 1} · {item.lesson.title}
                      </summary>
                      <p>{item.problem.question}</p>
                      <p>你的选择 · {item.problem.options[c.choice!]}</p>
                      {!ok && (
                        <p>
                          正确答案 · {item.problem.options[item.problem.answer]}
                        </p>
                      )}
                      <ol>
                        {item.problem.steps.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ol>
                      <a
                        href={course(c.id)}
                        onClick={(e) => markEvidence(e, c.id)}
                      >
                        回看本课依据 →
                      </a>
                    </details>
                  </li>
                );
              })}
            </ol>
            <div className="transfer-actions">
              {correct < cards.length && (
                <button
                  onClick={() => {
                    setRound(retry(cards, topic));
                    focusQuestion();
                  }}
                >
                  只练错题 · {cards.length - correct}
                </button>
              )}
              <button
                className={correct < cards.length ? "transfer-secondary" : ""}
                onClick={() => {
                  setRound(deal(topic, cards));
                  focusQuestion();
                }}
              >
                再来一组 →
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
