import { useEffect, useState } from "react";
import { researchPaths, type ResearchPath } from "../data/researchPaths";

// Only lesson controls live here. Text from the editable protocol never enters a link.
const key = "dla-research-progress-v1:";
function read(path: ResearchPath) {
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(key + path.id) ?? "null");
  } catch {
    /* Storage can be blocked. Keep using the in-memory controls. */
  }
  const answer: number | null =
    Number.isInteger(saved?.answer) &&
    path.challenge.options[saved.answer] !== undefined
      ? saved.answer
      : null;
  return {
    index:
      Number.isInteger(saved?.index) && path.stages[saved.index]
        ? Number(saved.index)
        : 0,
    selection: saved?.selection === true,
    motivation: saved?.motivation === true,
    cells:
      Number.isInteger(saved?.cells) &&
      saved.cells % 2 === 0 &&
      saved.cells >= 2 &&
      saved.cells <= 20
        ? Number(saved.cells)
        : 4,
    mode: (saved?.mode === "group" ? "group" : "row") as "row" | "group",
    revealed: saved?.revealed === true,
    answer,
    submitted: answer !== null && saved?.submitted === true,
  };
}
type Notes = ReturnType<typeof read>;
export type ResearchControls = {
  notes: Notes;
  edit: (changes: Partial<Notes>) => void;
};

export function useResearchNotes(
  path: ResearchPath,
  stage: string | null,
  at: string | null,
) {
  const [paths, setPaths] = useState(() =>
    Object.fromEntries(researchPaths.map((p) => [p.id, read(p)])),
  );
  const stored = paths[path.id];
  const explicit = Number(stage) - 1;
  const index =
    Number.isInteger(explicit) && path.stages[explicit]
      ? explicit
      : stored.index;
  function edit(changes: Partial<Notes>) {
    setPaths((prev) => ({
      ...prev,
      [path.id]: { ...prev[path.id], ...changes },
    }));
  }
  useEffect(() => {
    if (stored.index !== index) edit({ index });
    else {
      try {
        sessionStorage.setItem(key + path.id, JSON.stringify(stored));
      } catch {
        /* In-tab navigation still works. */
      }
    }
  }, [path, stored, index]);
  useEffect(() => {
    if (at?.startsWith("method-") && !stored.selection)
      edit({ selection: true });
  }, [at, path]);
  return { notes: stored, edit, index };
}
