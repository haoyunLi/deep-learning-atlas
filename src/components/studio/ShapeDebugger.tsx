import { useEffect, useState } from "react";
import {
  fieldIssue,
  firstFieldIssue,
  contractReadout,
  shapeDefinitionById,
  shapeDefinitions,
} from "../../studio/shapeMath";
import type { ShapeDefinition } from "../../studio/types";
import {
  loadShapeSession,
  saveShapeSession,
  readDimensions,
  startShape,
  type ShapeRun,
} from "../../studio/shapeSession";
import "./shape-debugger.css";
import { visitStudioTool } from "../../studio/studioState";
import { StudioSectionTitle, StudioShell, StatusDot } from "./StudioShell";

export default function ShapeDebugger() {
  const [session, setSession] = useState(loadShapeSession);
  const [persisted, setPersisted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [changes, setChanges] = useState("");
  const definition = shapeDefinitionById.get(session.active)!;
  const run = session.runs[definition.id] ?? startShape(definition);
  const { draft, index: stageIndex } = run;
  const values = readDimensions(draft);
  const stages = definition.stages(values);
  const activeStage = stages[stageIndex];
  const issue = firstFieldIssue(definition, values);
  const failedStep = stages.findIndex((item) => item.error);
  const error = stages[failedStep]?.error;
  const lastStage = stages.length - 1;

  useEffect(() => {
    visitStudioTool(`shapes:${definition.id}`);
  }, [definition.id]);

  useEffect(() => {
    setPersisted(saveShapeSession(session));
  }, [session]);

  useEffect(() => {
    if (!playing) return;
    if (stageIndex >= lastStage || issue) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSession((current) => {
        const id = current.active;
        const row =
          current.runs[id] ?? startShape(shapeDefinitionById.get(id)!);
        return {
          ...current,
          runs: {
            ...current.runs,
            [id]: { ...row, index: Math.min(row.index + 1, lastStage) },
          },
        };
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [playing, stageIndex, lastStage, issue]);

  function update(next: ShapeRun) {
    setPlaying(false);
    setSession({
      ...session,
      runs: { ...session.runs, [definition.id]: next },
    });
  }

  function chooseDefinition(next: ShapeDefinition) {
    setPlaying(false);
    setChanges("");
    setSession({ ...session, active: next.id });
  }

  function enter(key: string, text: string) {
    setChanges("");
    update({ ...run, draft: { ...draft, [key]: text } });
  }

  function apply(action: "makeError" | "repair") {
    const result = definition[action](values);
    const changed = definition.fields
      .filter(({ key }) => result[key] !== values[key])
      .map(({ key }) => `${key} ${draft[key] || "空"} → ${result[key]}`);
    setChanges(changed.join(" · "));
    const index = definition.stages(result).findIndex((item) => item.error);
    update({
      draft: Object.fromEntries(
        Object.entries(result).map(([key, value]) => [key, String(value)]),
      ),
      index: index < 0 ? stageIndex : index,
    });
  }

  return (
    <StudioShell
      route="/studio/shapes"
      eyebrow="TENSOR SHAPE DEBUGGER · 张量形状调试器"
      title="让每一条轴都有名字。"
      english="Trace dimensions before runtime errors trace you."
      intro="选择模型，改一个尺寸，观察哪一步最先出错。点「制造错误」后，先猜该改哪条轴，再用自动修复对照。"
    >
      <div className="shape-model-tabs" role="tablist" aria-label="模型类型">
        {shapeDefinitions.map((item, index) => (
          <button
            key={item.id}
            id={"shape-tab-" + item.id}
            role="tab"
            tabIndex={definition.id === item.id ? 0 : -1}
            aria-selected={definition.id === item.id}
            aria-controls="shape-workspace"
            onKeyDown={(event) => {
              const count = shapeDefinitions.length;
              const destination = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0,
                End: count - 1,
              }[event.key];
              if (destination === undefined) return;
              event.preventDefault();
              const next = shapeDefinitions[destination];
              chooseDefinition(next);
              document.getElementById("shape-tab-" + next.id)?.focus();
            }}
            className={definition.id === item.id ? "active" : ""}
            onClick={() => chooseDefinition(item)}
          >
            <strong>{item.label}</strong>
            <span>{item.english}</span>
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="shape-workspace"
        aria-labelledby={"shape-tab-" + definition.id}
      >
        <div className="shape-layout">
          <aside className="shape-controls">
            <StudioSectionTitle
              index="01"
              title="尺寸控制"
              english="Dimensions"
            />
            {definition.fields.map((field) => {
              const problem = fieldIssue(field, values[field.key]);
              const name = "shape-" + definition.id + "-" + field.key;
              const unused =
                definition.id === "gnn" &&
                field.key === "maxIndex" &&
                values.E === 0 &&
                !problem;
              return (
                <div className="shape-field" key={name}>
                  <label htmlFor={name}>
                    {field.label}
                    <span>
                      {field.min}–{field.max}
                      {field.step !== 1 ? " · 步长 " + field.step : ""}
                    </span>
                  </label>
                  {problem ? (
                    <span className="shape-issue" id={name + "-issue"}>
                      {problem}
                    </span>
                  ) : unused ? (
                    <span className="shape-unused">空边表，暂不使用</span>
                  ) : (
                    <input
                      aria-label={field.label + " 滑块"}
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={values[field.key]}
                      onChange={(event) =>
                        enter(field.key, event.currentTarget.value)
                      }
                    />
                  )}
                  <input
                    className="shape-number"
                    id={name}
                    aria-label={field.label + " 数值"}
                    type="number"
                    inputMode="numeric"
                    required
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={draft[field.key]}
                    disabled={unused}
                    aria-invalid={Boolean(problem)}
                    aria-describedby={problem ? name + "-issue" : undefined}
                    onChange={(event) =>
                      enter(field.key, event.currentTarget.value)
                    }
                  />
                </div>
              );
            })}
            <div className="shape-error-buttons">
              <button
                disabled={Boolean(error)}
                onClick={() => apply("makeError")}
              >
                制造错误 <span lang="en">Break shape</span>
              </button>
              <button onClick={() => apply("repair")} disabled={!error}>
                自动修复 <span lang="en">Repair</span>
              </button>
            </div>
            <div
              className={`shape-alert ${error ? "error" : "valid"}`}
              role="status"
              aria-live="polite"
            >
              <StatusDot tone={error ? "red" : "green"} />
              <div>
                <strong>
                  {issue
                    ? "输入待修正 · 运算已暂停"
                    : error
                      ? "SHAPE ERROR"
                      : "SHAPE CONTRACT PASSED"}
                </strong>
                <p>{error || contractReadout(definition, values)}</p>
                {changes && <p className="shape-delta">{changes}</p>}
              </div>
            </div>
            <div className="shape-control-footer">
              <button
                onClick={() => {
                  setChanges("");
                  update(startShape(definition));
                }}
              >
                重置本模型
              </button>
              <small>
                {persisted
                  ? "本页保留各模型进度"
                  : "本次切换可保留，刷新后可能丢失"}
              </small>
            </div>
          </aside>

          <section className="shape-pipeline-area">
            <StudioSectionTitle
              index="02"
              title="运算管线"
              english="Operation pipeline"
              note={`${stages.length} stages`}
            />
            <div className="shape-playback">
              <button
                className="studio-primary-button"
                onClick={() => {
                  if (stageIndex === lastStage) update({ ...run, index: 0 });
                  setPlaying(!playing);
                }}
                disabled={Boolean(issue)}
              >
                {playing
                  ? "暂停"
                  : stageIndex > 0 && stageIndex < lastStage
                    ? "继续播放"
                    : "播放形状流 Play"}
              </button>
              <button
                className="studio-text-button"
                onClick={() => {
                  update({ ...run, index: 0 });
                  setPlaying(true);
                }}
                disabled={Boolean(issue)}
              >
                从头播放
              </button>
            </div>
            <ol className="shape-pipeline">
              {stages.map((item, index) => (
                <li
                  key={item.id}
                  className={`${index === stageIndex ? "active" : ""} ${index < stageIndex ? "passed" : ""} ${item.error ? "has-error" : ""}`}
                >
                  <button
                    onClick={() => update({ ...run, index })}
                    aria-current={index === stageIndex ? "step" : undefined}
                  >
                    <span className="shape-node">
                      {item.error ? "!" : index < stageIndex ? "✓" : index + 1}
                    </span>
                    <strong>{item.label}</strong>
                    <em>{item.operation}</em>
                    <code>{item.output}</code>
                  </button>
                  {index < stages.length - 1 && (
                    <span className="shape-arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <aside className="shape-inspector">
            <StudioSectionTitle
              index="03"
              title="轴与公式"
              english="Inspector"
            />
            <h3>
              {activeStage.label}
              <span>{activeStage.operation}</span>
            </h3>
            <dl>
              <div>
                <dt>INPUT</dt>
                <dd>
                  <code>{activeStage.input}</code>
                </dd>
              </div>
              <div>
                <dt>OUTPUT</dt>
                <dd>
                  <code>{activeStage.output}</code>
                </dd>
              </div>
              <div>
                <dt>WHY</dt>
                <dd>{activeStage.why}</dd>
              </div>
              <div>
                <dt>PARAMETERS / COST</dt>
                <dd>{activeStage.parameters}</dd>
              </div>
            </dl>
            <h4>最常见的错位</h4>
            <ul>
              {activeStage.commonErrors.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {activeStage.error && (
              <p className="shape-stage-error">{activeStage.error}</p>
            )}
          </aside>
        </div>

        <section className="shape-ledger">
          <StudioSectionTitle
            index="04"
            title="形状账本"
            english="Shape ledger"
            note="输入 → 操作 → 输出"
          />
          <div role="table" aria-label={`${definition.english} 形状账本`}>
            {stages.map((item, index) => (
              <button
                role="row"
                key={item.id}
                onClick={() => update({ ...run, index })}
                className={index === stageIndex ? "active" : ""}
              >
                <span role="cell">{String(index + 1).padStart(2, "0")}</span>
                <strong role="cell">{item.label}</strong>
                <code role="cell" data-label="输入">
                  {item.input}
                </code>
                <span role="cell" data-label="操作">
                  {item.operation}
                </span>
                <code role="cell" data-label="输出">
                  {item.output}
                </code>
              </button>
            ))}
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
