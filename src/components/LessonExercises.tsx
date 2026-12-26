import { createPortal } from "react-dom";
import { useState } from "react";
import type { Exercise } from "../data/exerciseTypes";
import { exercises } from "../data/exercises";
import "../practice.css";
import {
  useStudyState,
  recordAttempt,
  questionSignature,
} from "../lib/studyState";

function Question({ exercise, retry }: { exercise: Exercise; retry: boolean }) {
  const study = useStudyState();
  const [reviewSection, setReviewSection] = useState<HTMLElement | null>(null);
  const signature = questionSignature(exercise);
  const saved = study.attempts[exercise.id];
  const [draft, setDraft] = useState<number | null>(null);
  const [retrying, setRetrying] = useState(() =>
    Boolean(
      retry &&
      saved &&
      saved.signature === signature &&
      saved.selected !== exercise.answer,
    ),
  );
  const submitted = Boolean(
    saved &&
    saved.signature === signature &&
    saved.selected < exercise.options.length &&
    !retrying,
  );
  const selected = submitted ? saved.selected : draft;
  function retryQuestion() {
    setReviewSection(null);
    setDraft(null);
    setRetrying(true);
    requestAnimationFrame(() => {
      const question = document.getElementById("question-" + exercise.id);
      question?.scrollIntoView({ behavior: "instant", block: "start" });
      question?.querySelector("input")?.focus({ preventScroll: true });
    });
  }
  return (
    <fieldset
      className="exercise-card"
      id={"question-" + exercise.id}
      tabIndex={-1}
    >
      <legend>
        <span>
          {exercise.kind === "mechanism"
            ? "01 · 机制 Mechanism"
            : "02 · 选型 / 排错 Decision"}
        </span>
        {exercise.question}
      </legend>
      {retrying && (
        <p className="retry-note">先独立判断。提交后才会更新上次记录。</p>
      )}
      <div className="exercise-options">
        {exercise.options.map((option, index) => (
          <label
            key={option}
            className={
              submitted && index === exercise.answer ? "exercise-correct" : ""
            }
          >
            <input
              type="radio"
              name={exercise.id}
              checked={selected === index}
              disabled={submitted}
              onChange={() => setDraft(index)}
            />
            <span>
              <b>{String.fromCharCode(65 + index)}.</b> {option}
            </span>
          </label>
        ))}
      </div>
      <button
        className="practice-button"
        disabled={selected === null}
        onClick={() => {
          if (submitted) {
            retryQuestion();
          } else if (selected !== null) {
            recordAttempt(exercise.id, {
              selected,
              correct: selected === exercise.answer,
              signature,
              updatedAt: Date.now(),
            });
            setRetrying(false);
          }
        }}
      >
        {submitted ? "重新思考 Try again" : "检查答案 Check"}
      </button>
      {submitted &&
        reviewSection &&
        createPortal(
          <button
            type="button"
            className="review-why section-retry"
            onClick={retryQuestion}
          >
            回到刚才的{exercise.kind === "mechanism" ? "机制题" : "选型题"}
            ，再答一次 ↓
          </button>,
          reviewSection,
        )}
      {submitted && (
        <div
          className="exercise-feedback"
          data-result={selected === exercise.answer ? "right" : "wrong"}
          role="status"
        >
          <strong>
            {selected === exercise.answer
              ? "✓ 正确"
              : `再看一下：正确选项是 ${String.fromCharCode(65 + exercise.answer)}`}
          </strong>
          <p>{exercise.explanation}</p>
          {selected !== exercise.answer && (
            <button
              type="button"
              className="review-why"
              onClick={() => {
                const target = document.getElementById(
                  exercise.kind === "mechanism" ? "mechanics" : "pitfalls",
                );
                if (!target) return;
                setReviewSection(target);
                target.tabIndex = -1;
                target.focus({ preventScroll: true });
                target.scrollIntoView({ behavior: "instant" });
              }}
            >
              {exercise.kind === "mechanism"
                ? "重看本课计算步骤 ↑"
                : "重看本课常见问题 ↑"}
            </button>
          )}
          <a className="review-back" href="#/review">
            回到错题复习 →
          </a>
        </div>
      )}
    </fieldset>
  );
}

export default function LessonExercises({
  lessonId,
  retry,
}: {
  lessonId: string;
  retry?: string | null;
}) {
  const study = useStudyState();
  const questions = exercises[lessonId];
  if (!questions) return null;
  return (
    <section id="exercises" className="detail-section lesson-exercises">
      <h2>
        检验理解 <span>Check your understanding</span>
      </h2>
      <p>
        先预测，再看解释。每节一题机制题、一题选型或排错题；已提交答案保存在当前浏览器，重新作答会更新记录。
      </p>
      <p>
        <a href="#/review">查看学习记录与待复习题目 →</a>
      </p>
      {study.storageUnavailable && (
        <p role="status">浏览器当前无法保存记录；仍可作答，刷新后可能丢失。</p>
      )}
      {questions.map((exercise) => (
        <Question
          key={`${lessonId}-${exercise.id}`}
          exercise={exercise}
          retry={retry === exercise.kind}
        />
      ))}
    </section>
  );
}
