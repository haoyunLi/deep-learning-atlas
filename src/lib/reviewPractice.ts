import type { Exercise } from "../data/exerciseTypes";
import { exercises } from "../data/exercises";
import { lessons } from "../data/lessons";
import { questionSignature, type Attempt } from "./studyState";

export type ReviewFilter = "all" | Exercise["kind"];

export function currentAttempt(exercise: Exercise, attempt?: Attempt) {
  return attempt &&
    attempt.selected < exercise.options.length &&
    attempt.signature === questionSignature(exercise)
    ? attempt
    : undefined;
}

export function reviewQueue(attempts: Record<string, Attempt>) {
  const answered = lessons.flatMap((lesson) =>
    (exercises[lesson.id] ?? []).flatMap((exercise) => {
      const attempt = currentAttempt(exercise, attempts[exercise.id]);
      return attempt ? [{ lesson, exercise, attempt }] : [];
    }),
  );
  const wrong = answered
    .filter(({ exercise, attempt }) => exercise.answer !== attempt.selected)
    .sort((a, b) => b.attempt.updatedAt - a.attempt.updatedAt);
  return { answered: answered.length, wrong };
}

export function retryHref({
  lesson,
  exercise,
}: ReturnType<typeof reviewQueue>["wrong"][number]) {
  return `#/lesson/${lesson.id}?exercise=1&retry=${exercise.kind}`;
}

const filterKey = "dla-review-kind";
export function readReviewFilter(): ReviewFilter {
  try {
    const value = window.sessionStorage.getItem(filterKey);
    if (value === "mechanism" || value === "decision") return value;
  } catch {
    /* SSR or storage disabled. */
  }
  return "all";
}

export function saveReviewFilter(value: ReviewFilter) {
  try {
    window.sessionStorage.setItem(filterKey, value);
  } catch {
    /* In-memory filtering still works. */
  }
}

// Submitted answers stay in studyState. A draft or a self-explanation belongs
// only to this tab and this specific attempt at this version of the question.
type Work = {
  stamp: number | null;
  editing: boolean;
  choice: number | null;
  reason: string;
};

function workKey(exercise: Exercise) {
  return "dla-work:" + exercise.id + ":" + questionSignature(exercise);
}

export function initialWork(
  exercise: Exercise,
  attempt: Attempt | undefined,
  retry: boolean,
): Work {
  const stamp = attempt?.updatedAt ?? null;
  const blank = { stamp, editing: !attempt, choice: null, reason: "" };
  const retryWrong = retry && attempt && attempt.selected !== exercise.answer;
  try {
    const saved = JSON.parse(
      window.sessionStorage.getItem(workKey(exercise)) ?? "null",
    );
    if (
      saved?.stamp === stamp &&
      typeof saved.reason === "string" &&
      typeof saved.editing === "boolean" &&
      (saved.choice === null ||
        (Number.isInteger(saved.choice) &&
          saved.choice >= 0 &&
          saved.choice < exercise.options.length))
    ) {
      // Refreshing the same entry may show the result. A fresh retry link
      // must open the question without giving away the previous choice.
      if (
        saved.editing ||
        !retryWrong ||
        window.history.state?.exerciseChecked ===
          workKey(exercise) + ":" + stamp
      ) {
        return {
          stamp,
          choice: saved.choice,
          reason: saved.reason.slice(0, 320),
          editing: saved.editing || !attempt,
        };
      }
    }
  } catch {
    /* Recover with the stored answer or a blank draft. */
  }
  return { ...blank, editing: Boolean(retryWrong) || !attempt };
}

export function storeWork(exercise: Exercise, work: Work, retry: boolean) {
  try {
    const key = workKey(exercise);
    window.sessionStorage.setItem(key, JSON.stringify(work));
    if (retry && !work.editing) {
      window.history.replaceState(
        { ...window.history.state, exerciseChecked: key + ":" + work.stamp },
        "",
      );
    }
  } catch {
    /* Do not block answering in private browsing. */
  }
}
