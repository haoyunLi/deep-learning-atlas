export function hashParts(hash: string) {
  const value = hash.replace(/^#/, "") || "/";
  const split = value.indexOf("?");
  return {
    path: split < 0 ? value : value.slice(0, split),
    params: new URLSearchParams(split < 0 ? "" : value.slice(split + 1)),
  };
}
export function replaceHash(path: string, params: URLSearchParams) {
  const next = `#${path}${params.size ? `?${params.toString()}` : ""}`;
  if (window.location.hash === next) return;
  window.history.replaceState(window.history.state, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function atlasQuery(params: URLSearchParams) {
  const result = new URLSearchParams();
  for (const key of ["q", "category", "sort", "status"]) {
    const value = params.get(key);
    if (value) result.set(key, value);
  }
  return result.toString();
}

export function bioExperimentHref(
  lab: string,
  lessonId: string,
  lessonQuery: string,
) {
  const params = new URLSearchParams({
    lab,
    from: lessonId,
    focus: "parameters",
  });
  const reading = new URLSearchParams(lessonQuery);
  reading.delete("focus");
  if (reading.size) params.set("reading", reading.toString());
  return `#/bio-algorithms?${params}`;
}

// Keep reading context in internal routes only. Never accept an arbitrary return URL.
const results = [
  ["practice", "返回项目路径", ["research", "stage", "at"]],
  ["transfer", "返回这组变式题", ["topic", "at"]],
  [
    "compare",
    "返回方法对比",
    ["a", "b", "axis", "at", "guide", "from", "reading"],
  ],
  ["guide", "返回选型指南", ["task", "context", "at"]],
  ["animations", "返回实验结果列表", ["q", "kind", "category", "at"]],
  ["glossary", "返回术语表", ["q", "group", "at", "guide"]],
] as const;
export function resultLink(params: URLSearchParams) {
  for (const [source, label, fields] of results) {
    if (!params.has(source)) continue;
    const saved = new URLSearchParams(params.get(source) || "");
    const result = new URLSearchParams();
    for (const key of fields) {
      const value = saved.get(key);
      if (value) result.set(key, value);
    }
    return { href: "#/" + source + (result.size ? "?" + result : ""), label };
  }
}

export function resultContext(
  source: "animations" | "glossary",
  query: string,
  at: string,
) {
  const saved = new URLSearchParams(query);
  saved.set("at", at);
  return new URLSearchParams({ [source]: saved.toString() }).toString();
}

export function exampleLessonReturn(
  params: URLSearchParams,
  focus: "mix" | "risk" | "paper",
) {
  const reading = new URLSearchParams(params.get("reading") || "");
  const next = new URLSearchParams({ focus });
  for (const key of [
    "path",
    "atlas",
    "animations",
    "glossary",
    "guide",
    "compare",
    "practice",
    "transfer",
  ]) {
    if (reading.has(key)) next.set(key, reading.get(key) || "");
  }
  return next;
}
