const key = "dla-reading-v1";
const sections = new Set([
  "intuition",
  "animation",
  "sandbox",
  "coverage",
  "trials",
  "instances",
  "instances-pairs",
  "instances-rna",
  "instances-quiz",
  "mechanics",
  "focal",
  "usage",
  "tuning",
  "modify",
  "pitfalls",
  "exercises",
  "related",
]);
export function readingSection(params: URLSearchParams) {
  const id = params.get("section");
  return id && sections.has(id) ? id : "";
}

// Store only explicit learning destinations for this tab. A normal lesson
// link stays a link to the start, even if a section was previously visited.
export function rememberReading(
  lesson: string,
  query: string,
  section?: string,
) {
  const params = new URLSearchParams(query);
  const clean = new URLSearchParams();
  for (const name of [
    "path",
    "atlas",
    "animations",
    "glossary",
    "guide",
    "compare",
  ]) {
    if (params.has(name)) clean.set(name, params.get(name) || "");
  }
  if (section && sections.has(section)) clean.set("section", section);
  else if (readingSection(params)) clean.set("section", readingSection(params));
  else if (
    ["experiment", "mix", "risk", "paper"].includes(params.get("focus") || "")
  )
    clean.set("focus", params.get("focus")!);
  else if (params.get("exercise") === "1") {
    clean.set("exercise", "1");
    const retry = params.get("retry");
    if (retry === "mechanism" || retry === "decision")
      clean.set("retry", retry);
  } else if (params.get("sandbox") === "1") clean.set("sandbox", "1");
  else if (params.get("animation") === "1") clean.set("animation", "1");
  try {
    window.sessionStorage.setItem(
      key,
      JSON.stringify({ lesson, query: clean.toString() }),
    );
  } catch {
    /* The last lesson is still tracked by studyState. */
  }
}
// A different tab may be following a different course. Prefer this
// tab's explicit bookmark, then the browser-wide most recent lesson.
export function tabLesson() {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(key) || "null");
    return typeof saved?.lesson === "string" ? saved.lesson : null;
  } catch {
    return null;
  }
}
export function resumeReading(lesson: string) {
  const start = "#/lesson/" + encodeURIComponent(lesson);
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(key) || "null");
    if (
      saved?.lesson === lesson &&
      typeof saved.query === "string" &&
      saved.query
    )
      return start + "?" + new URLSearchParams(saved.query);
  } catch {
    /* Treat damaged or inaccessible tab data as an empty bookmark. */
  }
  return start;
}
