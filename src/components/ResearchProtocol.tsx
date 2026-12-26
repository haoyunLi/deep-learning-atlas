import { useEffect, useReducer, useState } from "react";
import { researchPaths, type ResearchPath } from "../data/researchPaths";

const protocolFields = [
  ["unit", "Observation / independent unit"],
  ["target", "Target / output"],
  ["baseline", "Baseline"],
  ["split", "Split / preprocessing"],
  ["metric", "Evaluation"],
  ["failure", "Failure / ablation"],
] as const;
type Protocol = ResearchPath["protocol"];
const storageKey = "atlas-research-protocol-v1";
type Field = keyof Protocol;
type Drafts = Record<string, Protocol>;

function readDrafts(): Drafts {
  const raw = localStorage.getItem(storageKey);
  let saved;
  try {
    saved = JSON.parse(raw || "{}");
  } catch {
    // An unreadable legacy value must not prevent future explicit edits.
    saved = {};
  }
  return Object.fromEntries(
    researchPaths.map((path) => {
      const draft = { ...path.protocol };
      for (const [key] of protocolFields) {
        const value = saved?.[path.id]?.[key];
        if (typeof value === "string") draft[key] = value.slice(0, 2000);
      }
      return [path.id, draft];
    }),
  );
}

function editorState() {
  let base: Drafts;
  let available = true;
  try {
    base = readDrafts();
  } catch {
    available = false;
    base = Object.fromEntries(
      researchPaths.map((p) => [p.id, { ...p.protocol }]),
    );
  }
  return {
    base,
    draft: Object.fromEntries(
      researchPaths.map((p) => [p.id, { ...base[p.id] }]),
    ) as Drafts,
    available,
    pending: false,
    conflicts: new Map<string, string>(),
    undo: new Map<string, Protocol>(),
  };
}

const fieldId = (id: string, key: Field) => `protocol-${id}-${key}`;

// Compare each field to the value this tab started editing. Never write an
// old snapshot of unrelated paths, even if their storage events are queued.
function reconcile(state: ReturnType<typeof editorState>, write: boolean) {
  try {
    const latest = readDrafts();
    const writes: [string, Field][] = [];
    for (const { id } of researchPaths) {
      for (const [key] of protocolFields) {
        const field = fieldId(id, key);
        const base = state.base[id][key];
        const local = state.draft[id][key];
        const remote = latest[id][key];
        if (remote !== base && remote !== local) {
          state.undo.delete(id);
          if (
            local !== base ||
            document.activeElement?.id === field ||
            state.conflicts.has(field)
          ) {
            state.conflicts.set(field, remote);
            continue;
          }
          state.draft[id][key] = remote;
          state.base[id][key] = remote;
        } else if (remote === local) {
          state.base[id][key] = remote;
        } else if (write) {
          latest[id][key] = local;
          writes.push([id, key]);
        }
        state.conflicts.delete(field);
      }
    }
    if (writes.length) {
      localStorage.setItem(storageKey, JSON.stringify(latest));
      for (const [id, key] of writes) state.base[id][key] = latest[id][key];
    }
    // A successful read after a failed write does not mean edits were saved.
    if (write) state.available = true;
  } catch {
    state.available = false;
  }
}

export default function ResearchProtocol({ path }: { path: ResearchPath }) {
  const [editor] = useState(editorState);
  const [, render] = useReducer((n) => n + 1, 0);
  const { id } = path;
  const protocol = editor.draft[id];
  const conflict = protocolFields.some(([key]) =>
    editor.conflicts.has(fieldId(id, key)),
  );
  const undo = editor.undo.get(id);

  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== storageKey) return;
      reconcile(editor, false);
      render();
    }
    window.addEventListener("storage", sync);
    function resume() {
      sync();
    }
    // A tab can reload before the next Web Lock callback. Flush only dirty
    // fields while this document still has access to localStorage.
    function flush() {
      if (editor.pending) reconcile(editor, true);
    }
    window.addEventListener("pagehide", flush);
    window.addEventListener("pageshow", resume);
    sync();
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pageshow", resume);
    };
  }, [editor]);

  function save() {
    function commit() {
      reconcile(editor, true);
      editor.pending = false;
      render();
    }
    // Serialize the read/merge/write across tabs when Web Locks are available.
    // A queued callback always sees this editor's most recent keystroke.
    if (!editor.pending) {
      editor.pending = true;
      try {
        if (navigator.locks) {
          void navigator.locks.request(storageKey, commit).catch(commit);
        } else commit();
      } catch {
        commit();
      }
    }
    render();
  }
  function edit(key: Field, text: string) {
    protocol[key] = text;
    editor.undo.delete(id);
    save();
  }
  function resolve(key: Field, remote: string, keepMine: boolean) {
    editor.base[id][key] = remote;
    editor.conflicts.delete(fieldId(id, key));
    edit(key, keepMine ? protocol[key] : remote);
  }
  function reset() {
    if (!undo) editor.undo.set(id, { ...protocol });
    else editor.undo.delete(id);
    editor.draft[id] = { ...(undo || path.protocol) };
    save();
  }
  // A 2,000-code-unit legacy draft can end in a truncated emoji.
  const markdown =
    `# ${path.name} · Experiment protocol\n\nQuestion: ${path.question}\n\n${protocolFields.map(([key, label]) => `## ${label}\n\n${protocol[key]}`).join("\n\n")}\n\n## Sources\n\n${path.sources.map((s) => `- [${s.label}](${s.url})`).join("\n")}\n\nLearning worksheet; not a completed experiment or validated research result.\n`.replace(
      /[\uD800-\uDFFF]/gu,
      "�",
    );
  return (
    <details className="research-protocol">
      <summary>写成你的实验方案 · 可编辑并下载</summary>
      <p>
        每条路径各有一份草稿。用你的样本数、split 和指标替换示例。下载的
        Markdown 使用当前页面中的文字。
      </p>
      <div className="research-protocol-fields">
        {protocolFields.map(([key, label]) => {
          const field = fieldId(id, key);
          const remote = editor.conflicts.get(field);
          return (
            <div key={field}>
              <label htmlFor={field}>{label}</label>
              <textarea
                id={field}
                rows={3}
                maxLength={2000}
                value={protocol[key]}
                aria-describedby={
                  remote !== undefined ? field + "-conflict" : undefined
                }
                onChange={(e) => edit(key, e.currentTarget.value)}
              />
              {remote !== undefined && (
                <div id={field + "-conflict"} role="alert">
                  <p>另一标签页也改了这项。请选择要保存的版本。</p>
                  <details>
                    <summary>查看另一版</summary>
                    <p
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {remote || "（空白）"}
                    </p>
                  </details>
                  <div className="practice-links">
                    <button
                      className="practice-button"
                      type="button"
                      onClick={() => resolve(key, remote, true)}
                    >
                      保留我的版本
                    </button>
                    <button
                      className="practice-button"
                      type="button"
                      onClick={() => resolve(key, remote, false)}
                    >
                      采用另一版
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="practice-links">
        <a
          className="practice-button primary"
          download={`${path.id}-experiment-protocol.md`}
          href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}
        >
          下载实验方案
        </a>
        <button
          type="button"
          className="practice-button"
          disabled={conflict}
          onClick={reset}
        >
          {undo ? "撤销重置" : "恢复这条路径的起点"}
        </button>
      </div>
      <p role="status">
        {!editor.available
          ? "浏览器存储不可用。草稿仍可编辑，请在离开前下载。"
          : conflict
            ? "部分内容与另一标签页冲突。请在对应字段选择版本。"
            : editor.pending
              ? "正在保存到本机…"
              : undo
                ? "已恢复起点。再次编辑前可撤销重置。"
                : "草稿已与本机浏览器同步。"}
      </p>
    </details>
  );
}
