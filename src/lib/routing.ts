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
