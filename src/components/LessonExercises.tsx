import { createPortal } from "react-dom";
import { useRef, useState } from "react";
import type { Exercise } from "../data/exerciseTypes";
import { exercises } from "../data/exercises";
import {
  exerciseVariations,
  type ExerciseVariation,
} from "../data/exerciseVariations";
import { lessons, type Lesson } from "../data/lessons";
import {
  currentAttempt,
  initialWork,
  readReviewFilter,
  retryHref,
  reviewQueue,
  storeWork,
} from "../lib/reviewPractice";
import {
  useStudyState,
  recordAttempt,
  questionSignature,
} from "../lib/studyState";
import "../practice.css";
import "./reviewPractice.css";

function letter(index: number) {
  return String.fromCharCode(65 + index);
}

function Variation({ problem }: { problem: ExerciseVariation }) {
  const [choice, setChoice] = useState<number | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  return (
    <details className="exercise-variation">
      <summary>换一个条件，再试一次</summary>
      <p>{problem.question}</p>
      <div ref={group} role="group" aria-label="选择后查看推导，不计入记录">
        {problem.options.map((text, index) => (
          <button
            type="button"
            key={text}
            disabled={choice !== null}
            aria-pressed={index === choice}
            onClick={() => {
              setChoice(index);
              requestAnimationFrame(() =>
                result.current?.scrollIntoView({
                  block: "nearest",
                  behavior: "instant",
                }),
              );
            }}
          >
            <b>{letter(index)}.</b> {text}
          </button>
        ))}
      </div>
      {choice === null ? (
        <small>点选后看推导，不计入记录。</small>
      ) : (
        <div ref={result} role="status">
          <b>
            {choice === problem.answer
              ? "答对了"
              : `你选了 ${letter(choice)}，正确的是 ${letter(problem.answer)}`}
          </b>
          <ol>
            {problem.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => {
              setChoice(null);
              requestAnimationFrame(() =>
                group.current?.querySelector("button")?.focus(),
              );
            }}
          >
            再算一次
          </button>
        </div>
      )}
    </details>
  );
}

function NextReview() {
  const state = useStudyState();
  const filter = readReviewFilter();
  const { wrong } = reviewQueue(state.attempts);
  const next = wrong.find(
    ({ exercise }) => filter === "all" || exercise.kind === filter,
  );
  return next ? (
    <a className="review-next" href={retryHref(next)}>
      下一道错题 · {next.lesson.title} →
    </a>
  ) : (
    <span className="review-cleared">
      {wrong.length ? "这类错题已全部订正。" : "目前没有待复习的错题。"}
    </span>
  );
}

function Question({
  exercise,
  lesson,
  retry,
}: {
  exercise: Exercise;
  lesson: Lesson;
  retry: boolean;
}) {
  const study = useStudyState();
  const [reviewSection, setReviewSection] = useState<HTMLElement | null>(null);
  const saved = currentAttempt(exercise, study.attempts[exercise.id]);
  const [work, setWork] = useState(() => initialWork(exercise, saved, retry));
  const [writing, setWriting] = useState(Boolean(work.reason));
  const current = work.stamp === (saved?.updatedAt ?? null);
  const submitted = saved && (!current || !work.editing);
  const selected = submitted ? saved.selected : current ? work.choice : null;
  const reason = current ? work.reason : "";
  const correct = selected === exercise.answer;
  const mechanism = exercise.kind === "mechanism";
  const variation = exerciseVariations[exercise.id];
  const feedback = useRef<HTMLDivElement>(null);
  const prompt = mechanism
    ? "哪一步计算决定了结果？"
    : "哪个条件影响了你的选择？";

  function update(next: typeof work) {
    setWork(next);
    storeWork(exercise, next, retry);
  }

  function retryQuestion() {
    setReviewSection(null);
    setWriting(false);
    update({
      stamp: saved?.updatedAt ?? null,
      editing: true,
      choice: null,
      reason: "",
    });
    requestAnimationFrame(() => {
      const question = document.getElementById("question-" + exercise.id);
      question?.scrollIntoView({ behavior: "instant", block: "start" });
      question?.querySelector("input")?.focus({ preventScroll: true });
    });
  }

  function check() {
    if (submitted) return retryQuestion();
    if (selected === null) return;
    const updatedAt = Date.now();
    update({
      stamp: updatedAt,
      editing: false,
      choice: null,
      reason: reason.trim(),
    });
    recordAttempt(exercise.id, {
      selected,
      correct,
      signature: questionSignature(exercise),
      updatedAt,
    });
    requestAnimationFrame(() =>
      feedback.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      }),
    );
  }

  return (
    <fieldset
      className="exercise-card"
      id={"question-" + exercise.id}
      tabIndex={-1}
    >
      <legend>
        <span>
          {mechanism ? "01 · 机制 Mechanism" : "02 · 选型 / 排错 Decision"}
        </span>
        {exercise.question}
      </legend>
      {saved && !submitted && (
        <p className="retry-note">先独立判断。提交后才会更新上次记录。</p>
      )}
      <div className="exercise-options">
        {exercise.options.map((option, index) => (
          <label
            key={option}
            className={
              !submitted
                ? ""
                : index === exercise.answer
                  ? "exercise-correct"
                  : index === selected
                    ? "exercise-mistake"
                    : ""
            }
          >
            <input
              type="radio"
              name={exercise.id}
              checked={selected === index}
              disabled={submitted}
              onChange={() =>
                update({
                  stamp: saved?.updatedAt ?? null,
                  editing: true,
                  choice: index,
                  reason,
                })
              }
            />
            <span>
              <b>{letter(index)}.</b> {option}
            </span>
          </label>
        ))}
      </div>
      {!submitted && (
        <details
          className="exercise-reason"
          open={writing}
          onToggle={(event) => setWriting(event.currentTarget.open)}
        >
          <summary>写下判断依据（选填）</summary>
          <textarea
            rows={2}
            maxLength={320}
            placeholder={prompt}
            aria-label={prompt}
            value={reason}
            onChange={(event) =>
              update({
                stamp: saved?.updatedAt ?? null,
                editing: true,
                choice: selected,
                reason: event.currentTarget.value,
              })
            }
          />
          <small>只在本标签页保留，重答时清空。</small>
        </details>
      )}
      <button
        type="button"
        className={
          selected !== null && !submitted
            ? "practice-button primary"
            : "practice-button"
        }
        disabled={selected === null}
        onClick={check}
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
            回到刚才的{mechanism ? "机制题" : "选型题"}，再答一次 ↓
          </button>,
          reviewSection,
        )}
      {submitted && (
        <>
          <div
            className="exercise-feedback"
            data-result={correct ? "right" : "wrong"}
            ref={feedback}
            role="status"
          >
            <strong>
              {correct
                ? `✓ 答对了 · ${letter(exercise.answer)}`
                : `你选了 ${letter(saved.selected)}，正确的是 ${letter(exercise.answer)}`}
            </strong>
            {reason && <p className="exercise-thought">你的依据 · {reason}</p>}
            <p>{exercise.explanation}</p>
            {!correct && (
              <button
                type="button"
                className="review-why"
                onClick={() => {
                  const target = document.getElementById(
                    mechanism ? "mechanics" : "pitfalls",
                  );
                  if (!target) return;
                  setReviewSection(target);
                  target.tabIndex = -1;
                  target.focus({ preventScroll: true });
                  target.scrollIntoView({ behavior: "instant" });
                }}
              >
                {mechanism ? "重看本课计算步骤 ↑" : "重看本课常见问题 ↑"}
              </button>
            )}
          </div>
          <details className="exercise-source">
            <summary>
              {mechanism ? "对照本课公式与例子" : "对照本课适用条件与局限"}
            </summary>
            {mechanism ? (
              <>
                <code>{lesson.equation}</code>
                <p>{lesson.example}</p>
              </>
            ) : (
              <>
                <p>
                  <b>适合</b> · {lesson.whenToUse[0]}
                </p>
                <p>
                  <b>留意</b> · {lesson.limits[0]}
                </p>
              </>
            )}
          </details>
          {variation && <Variation key={saved.updatedAt} problem={variation} />}
          <div className="exercise-return">
            {retry && correct && <NextReview />}
            {variation && (
              <a className="review-back-mixed" href="#/transfer">
                换题混练 →
              </a>
            )}
            <a className="review-back" href={`#/review?at=${exercise.id}`}>
              回到错题复习 →
            </a>
          </div>
        </>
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
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!questions || !lesson) return null;
  return (
    <section id="exercises" className="detail-section lesson-exercises">
      <h2>
        检验理解 <span>Check your understanding</span>
      </h2>
      <p>先想原理，再做选型。重答会更新本浏览器的记录。</p>
      <p>
        <a href="#/review">查看学习记录与待复习题目 →</a>
      </p>
      {study.storageUnavailable && (
        <p role="status">浏览器当前无法保存记录。仍可作答，刷新后可能丢失。</p>
      )}
      {questions.map((exercise) => (
        <Question
          key={exercise.id}
          exercise={exercise}
          lesson={lesson}
          retry={retry === exercise.kind}
        />
      ))}
    </section>
  );
}
