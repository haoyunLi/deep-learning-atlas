import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const LabKey = createContext("");
const memory = new Map<string, string>();
type Field = number | boolean | string;
function read(key: string): unknown {
  try {
    const raw = memory.get(key) ?? window.sessionStorage.getItem(key);
    return raw == null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function write(key: string, value: Field) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    window.sessionStorage.setItem(key, raw);
  } catch {
    // Keep the live tab usable even with restricted storage.
  }
}

export function useLabValue<T extends Field>(
  name: string,
  initial: T,
  valid: (value: T) => boolean = () => true,
) {
  const key = useContext(LabKey) + name;
  const [value, setValue] = useState<T>(() => {
    const saved = read(key);
    return typeof saved === typeof initial && valid(saved as T)
      ? (saved as T)
      : initial;
  });
  useLayoutEffect(() => write(key, value), [key, value]);
  return [value, setValue] as const;
}

export function useLabNumber(
  name: string,
  initial: number,
  min: number,
  max: number,
  tick = 1,
) {
  return useLabValue<number>(name, initial, (v) => {
    const n = (v - min) / tick;
    return v >= min && v <= max && Math.abs(n - Math.round(n)) < 1e-6;
  });
}
export function useLabChoice<T extends string>(
  name: string,
  initial: T,
  options: T[],
) {
  const [value, setValue] = useLabValue<T>(name, initial, (v) =>
    options.includes(v),
  );
  return [
    value,
    (next: string) => {
      if (options.includes(next as T)) setValue(next as T);
    },
  ] as const;
}

const scrollTargets = ".bio-plot, .ai-lab-table";
export function LabSession({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const key = "atlas.ai-lab.v1." + id + ".";
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = root.current!;
    section.querySelectorAll<HTMLElement>(scrollTargets).forEach((el, i) => {
      const x = read(key + "x" + i);
      if (typeof x === "number" && Number.isFinite(x) && x >= 0)
        el.scrollLeft = x;
    });
    const notes = section.querySelectorAll("details");
    const saveNote = (e: Event) => {
      const el = e.currentTarget as HTMLDetailsElement;
      write(key + "note" + Array.from(notes).indexOf(el), el.open);
    };
    notes.forEach((el, i) => {
      el.open = read(key + "note" + i) === true;
      el.addEventListener("toggle", saveNote);
    });
    return () =>
      notes.forEach((el) => el.removeEventListener("toggle", saveNote));
  }, [key]);
  return (
    <LabKey.Provider value={key}>
      <section
        className="bio-experiment"
        ref={root}
        onScrollCapture={(event) => {
          const el = event.target;
          if (
            !(el instanceof HTMLElement) ||
            !el.matches(scrollTargets) ||
            el.clientWidth >= el.scrollWidth
          )
            return;
          const i = Array.from(
            event.currentTarget.querySelectorAll(scrollTargets),
          ).indexOf(el);
          if (i >= 0) write(key + "x" + i, el.scrollLeft);
        }}
      >
        {children}
      </section>
    </LabKey.Provider>
  );
}

export function goToResult(selector: string) {
  const el = document.querySelector<HTMLElement>(".bio-experiment " + selector);
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "start", behavior: "instant" });
}

export function LabReset({
  reset,
  summary,
}: {
  reset: () => void;
  summary: string;
}) {
  return (
    <div className="ai-lab-reset">
      <span className="ai-lab-preview">{summary}</span>
      <button type="button" onClick={() => goToResult(".bio-readout")}>
        看读数 ↓
      </button>
      <button type="button" onClick={reset}>
        恢复默认参数
      </button>
    </div>
  );
}
