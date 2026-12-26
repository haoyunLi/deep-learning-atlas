import { shapeDefinitions } from "./shapeMath";
import type { ShapeDefinition } from "./types";

type Model = ShapeDefinition["id"];
type Draft = Record<string, string>;
export type ShapeRun = { draft: Draft; index: number };
type Session = {
  active: Model;
  runs: Partial<Record<Model, ShapeRun>>;
};
const key = "dla-shape-session-v1";
export function startShape(definition: ShapeDefinition): ShapeRun {
  return {
    draft: Object.fromEntries(
      definition.fields.map(({ key }) => [
        key,
        String(definition.defaults[key]),
      ]),
    ),
    index: 0,
  };
}

// Empty strings must stay empty across a refresh. Number("") would silently
// create a valid zero for padding or the edge count.
export function readDimensions(draft: Draft) {
  return Object.fromEntries(
    Object.entries(draft).map(([name, raw]) => [
      name,
      raw === "" ? NaN : Number(raw),
    ]),
  );
}

export function loadShapeSession(): Session {
  const session: Session = { active: "attention", runs: {} };
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(key) ?? "null");
    for (const model of shapeDefinitions) {
      if (saved?.active === model.id) session.active = model.id;
      const row = saved?.runs?.[model.id];
      if (!row) continue;
      const run = startShape(model);
      for (const { key } of model.fields) {
        const raw = row.draft?.[key];
        if (
          typeof raw === "string" &&
          (raw === "" ||
            (/^-?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/.test(raw) &&
              Number.isFinite(Number(raw))))
        )
          run.draft[key] = raw;
      }
      if (
        Number.isInteger(row.index) &&
        row.index >= 0 &&
        row.index < model.stages(model.defaults).length
      )
        run.index = row.index;
      session.runs[model.id] = run;
    }
  } catch {
    /* SSR, corrupted or inaccessible storage. */
  }
  return session;
}
export function saveShapeSession(session: Session) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}
