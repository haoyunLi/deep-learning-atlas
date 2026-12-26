// Keep two separate concepts. Back/reload can recover the original history
// entry. Opening the experiment again uses the latest trial for this tab.
// An explicit incoming example from the other site always sets the baseline.
type Example = "mixTrial" | "assignment";
const storageKey = (name: Example) => "dla-example-v1:" + name;
export function readExample(name: Example, initial: number, incoming: boolean) {
  if (typeof window === "undefined") return null;
  const entry = window.history.state?.[name];
  if (entry?.initial === initial) return entry;
  if (incoming) return null;
  try {
    return JSON.parse(
      window.sessionStorage.getItem(storageKey(name)) || "null",
    );
  } catch {
    return null;
  }
}

export function writeExample(name: Example, data: object) {
  const route = name === "mixTrial" ? "#/mix" : "#/assignment-risk";
  if (window.location.hash.split("?")[0] !== route) return;
  try {
    window.sessionStorage.setItem(storageKey(name), JSON.stringify(data));
  } catch {
    // History may still work if browser storage is restricted.
  }
  try {
    window.history.replaceState({ ...window.history.state, [name]: data }, "");
  } catch {
    // History writes can be throttled when dragging sliders.
  }
}
