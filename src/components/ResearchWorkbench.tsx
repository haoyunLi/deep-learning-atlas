import { useLayoutEffect } from "react";
import { hashParts, replaceHash } from "../lib/routing";
import { useResearchNotes, type ResearchControls } from "../lib/researchNotes";
import { lessons } from "../data/lessons";
import {
  researchPaths,
  researchStageNames,
  type ResearchPath,
} from "../data/researchPaths";
import AnimatedExplainer from "./AnimatedExplainer";
import { hierarchySplit } from "./researchMath";
import { navigatePractice, useResearchRoute } from "../lib/practiceRouting";
import ResearchProtocol from "./ResearchProtocol";
import "../research.css";

type CourseOrigin = { research: string; stage: string };
function courseLink(id: string, origin: CourseOrigin, at: string) {
  const saved = new URLSearchParams({ ...origin, at });
  return {
    href:
      "#/lesson/" +
      id +
      "?" +
      new URLSearchParams({ practice: saved.toString() }),
    onClick() {
      // The browser Back entry and the visible return link point to the same section.
      const { params } = hashParts(window.location.hash);
      saved.forEach((value, key) => params.set(key, value));
      window.history.replaceState(
        window.history.state,
        "",
        "#/practice?" + params,
      );
    },
  };
}
function CourseLinks({
  ids,
  origin,
  section,
}: {
  ids: string[];
  origin: CourseOrigin;
  section: string;
}) {
  return (
    <div className="research-course-links">
      {ids.map((id) => {
        const lesson = lessons.find((l) => l.id === id);
        return lesson ? (
          <a key={id} {...courseLink(id, origin, section)}>
            {lesson.englishTitle} →
          </a>
        ) : null;
      })}
    </div>
  );
}

function HierarchyExample({
  origin,
  notes,
  edit,
}: ResearchControls & { origin: CourseOrigin }) {
  const { cells, mode, revealed } = notes;
  const result = hierarchySplit(cells, mode);
  return (
    <section
      className="research-hierarchy"
      id="project-split"
      tabIndex={-1}
      aria-labelledby="hierarchy-title"
    >
      <h3 id="hierarchy-title">更多 cells，为什么没有更多未见 patients？</h3>
      <p>
        合成反例：4 位 donor 的 age 为 30、40、60、70。每个 donor 的 cells
        带相同的技术 fingerprint。模型只记住 training 中见过的 fingerprint
        对应的 age；遇到新 fingerprint 则输出 train mean。这里故意构造
        leakage，展示切分回答的问题。
      </p>
      <label className="research-range" htmlFor="hierarchy-cells">
        每 donor 的 cells <output htmlFor="hierarchy-cells">{cells}</output>
        <input
          id="hierarchy-cells"
          type="range"
          min="2"
          max="20"
          step="2"
          value={cells}
          aria-describedby="hierarchy-hint"
          onChange={(e) => edit({ cells: Number(e.target.value) })}
        />
      </label>
      <p className="research-split-count" aria-live="polite">
        Test {result.testRows} rows · 新 donor{" "}
        {result.testDonors.length - result.overlap.length} 位
        {revealed && <strong>MAE {result.mae.toFixed(1)} years</strong>}
      </p>
      <p id="hierarchy-hint">
        先预测：增加 cells 会增加独立 donor 数吗？两种 split 都把一半 rows 用于
        train，另一半用于 test。
      </p>
      <div className="practice-tabs" role="group" aria-label="选择切分单位">
        <button
          aria-pressed={mode === "row"}
          onClick={() => edit({ mode: "row" })}
        >
          Row split · 每 donor 各分一半
        </button>
        <button
          aria-pressed={mode === "group"}
          onClick={() => edit({ mode: "group" })}
        >
          Group split · 留出 C、D
        </button>
      </div>
      <div
        className="research-hierarchy-figure"
        role="img"
        aria-label={`${mode}：train donors ${result.trainDonors.join("、")}；test donors ${result.testDonors.join("、")}；重叠 ${result.overlap.length} 位。实心为 train，空心为 test。`}
      >
        {["A", "B", "C", "D"].map((donor) => (
          <div className="research-donor" key={donor}>
            <strong>
              Donor {donor} · {result.rows.find((r) => r.donor === donor)?.age}{" "}
              years
            </strong>
            <div>
              {result.rows
                .filter((r) => r.donor === donor)
                .map((r) => (
                  <span
                    key={r.cell}
                    className={r.train ? "train" : "test"}
                    aria-hidden="true"
                  />
                ))}
            </div>
          </div>
        ))}
      </div>
      <p className="research-legend">
        <span className="train" /> Train <span className="test" /> Test ·{" "}
        {result.trainRows} / {result.testRows} rows；共 4 位 donor
      </p>
      {!revealed ? (
        <button
          className="practice-button primary"
          onClick={() => edit({ revealed: true })}
        >
          查看实际预测与 MAE
        </button>
      ) : (
        <div className="research-calculated" aria-live="polite">
          <p>
            <strong>Test MAE = {result.mae.toFixed(1)} years</strong>
            ；Train/Test donor overlap = {result.overlap.length}。Unseen
            fingerprint 的 fallback = {result.fallback.toFixed(1)}。
          </p>
          <button
            type="button"
            className="practice-button"
            onClick={() => edit({ revealed: false })}
          >
            隐藏结果，重新预测
          </button>
          <div
            className="practice-table"
            tabIndex={0}
            role="region"
            aria-label="每 donor 的 held-out age prediction"
          >
            <table>
              <caption>Test donor · Age prediction（年）</caption>
              <thead>
                <tr>
                  <th>Donor</th>
                  <th>实际</th>
                  <th>预测</th>
                  <th>绝对误差</th>
                </tr>
              </thead>
              <tbody>
                {result.testDonors.map((d) => {
                  const row = result.rows.find(
                    (r) => r.donor === d && !r.train,
                  )!;
                  return (
                    <tr key={d}>
                      <td>{d}</td>
                      <td>{row.age}</td>
                      <td>{row.prediction.toFixed(1)}</td>
                      <td>{Math.abs(row.prediction - row.age).toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>
            {mode === "row"
              ? "Row split 看到了所有 donor 的 fingerprint，因此 test 为零误差；这只证明能识别已见 donor，不能证明新患者泛化。"
              : "Group split 完全没见 C/D，输出 train mean=35；误差是 (|35−60|+|35−70|)/2=30。增加同样的 cells 不改变独立 donor 数，也不改变这个反例的误差。"}
          </p>
        </div>
      )}
      <p className="research-boundary">
        数值只来自这个刻意设计的 synthetic
        memorizer，不是对真实模型性能的预测。真实 cells 存在异质性，但新 patient
        的评估仍要避免同 patient 跨集。
        <a
          href="https://scikit-learn.org/stable/modules/cross_validation.html"
          target="_blank"
          rel="noreferrer"
        >
          Group CV 文档 ↗
        </a>
      </p>
      <CourseLinks
        section="split"
        origin={origin}
        ids={[
          "nested-group-validation",
          "pseudobulk-hierarchy",
          "data-leakage",
        ]}
      />
    </section>
  );
}

function TransferCheck({
  path,
  notes,
  edit,
}: ResearchControls & { path: ResearchPath }) {
  const { answer, submitted } = notes;
  return (
    <section className="research-check">
      <h3>换一个情境，你会先查什么？</h3>
      <fieldset>
        <legend>{path.challenge.question}</legend>
        {path.challenge.options.map((option, i) => (
          <label key={option}>
            <input
              type="radio"
              name={`research-check-${path.id}`}
              checked={answer === i}
              onChange={() => {
                edit({ answer: i, submitted: false });
              }}
            />
            {option}
          </label>
        ))}
      </fieldset>
      <button
        className="practice-button"
        disabled={answer === null}
        onClick={() => edit({ submitted: true })}
      >
        检查我的判断
      </button>
      {submitted && (
        <p role="status">
          <strong>
            {answer === path.challenge.answer
              ? "判断正确。"
              : "先检查问题与证据。"}
          </strong>{" "}
          {path.challenge.feedback}
        </p>
      )}
    </section>
  );
}

export default function ResearchWorkbench() {
  const {
    research: requested,
    stage: requestedStage,
    at,
    tab,
  } = useResearchRoute();
  const pathId = researchPaths.some((p) => p.id === requested)
    ? requested!
    : "spatial";
  const path = researchPaths.find((p) => p.id === pathId)!;
  const {
    notes,
    edit,
    index: stageIndex,
  } = useResearchNotes(path, requestedStage, at);
  const origin = { research: pathId, stage: String(stageIndex + 1) };
  const destination =
    tab === "research" &&
    at &&
    [
      "stage",
      "split",
      "sources",
      ...path.choices.map((_, i) => "method-" + i),
    ].includes(at)
      ? at
      : null;
  useLayoutEffect(() => {
    if (!destination) return;
    const el = document.getElementById("project-" + destination);
    if (!el) return;
    if (destination.startsWith("method-")) {
      const details = el.closest("details");
      if (details) details.open = true;
    }
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: "instant", block: "start" });
  }, [destination, pathId, stageIndex]);
  function setStageIndex(i: number) {
    const { params } = hashParts(window.location.hash);
    params.set("research", pathId);
    params.set("stage", String(i + 1));
    params.set("at", "stage");
    if (destination === "stage" && i === stageIndex) {
      const target = document.getElementById("project-stage");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: "instant", block: "start" });
    } else replaceHash("/practice", params);
  }
  const stage = path.stages[stageIndex];
  const mechanismId =
    path.id === "spatial"
      ? "spatial-assignment"
      : path.id === "pathway"
        ? "pseudobulk-hierarchy"
        : "elastic-net";
  const mechanism = lessons.find((l) => l.id === mechanismId);
  function choosePath(id: string) {
    if (pathId === id) return;
    navigatePractice({ tab: "research", research: id });
  }
  return (
    <section className="research-workbench" aria-labelledby="research-title">
      <div
        className="research-path-selector"
        role="group"
        aria-label="选择项目学习路径"
      >
        {researchPaths.map((p) => (
          <button
            key={p.id}
            aria-pressed={p.id === path.id}
            onClick={() => choosePath(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>
      <div className="research-question">
        <h2 id="research-title">{path.question}</h2>
        <details
          key={pathId}
          className="research-motivation"
          open={notes.motivation}
          onToggle={(e) => edit({ motivation: e.currentTarget.open })}
        >
          <summary>为什么这样问？现有方法还缺什么？</summary>
          <p>{path.why}</p>
          <p>
            <strong>现有方法留下的问题：</strong>
            {path.gap}
          </p>
        </details>
      </div>
      <nav className="project-shortcuts" aria-label="项目内跳转">
        <button onClick={() => setStageIndex(stageIndex)}>
          第 {stageIndex + 1} 步 · {researchStageNames[stageIndex]} ↓
        </button>
        <button
          onClick={() => {
            edit({ selection: true });
            const target = document.querySelector<HTMLElement>(
              "#project-options summary",
            );
            target?.focus({ preventScroll: true });
            target?.parentElement?.scrollIntoView({
              behavior: "instant",
              block: "start",
            });
          }}
        >
          比较 {path.choices.length} 种方法 ↓
        </button>
        <button
          onClick={() => {
            const target = document.getElementById("project-split");
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ behavior: "instant", block: "start" });
          }}
        >
          试试 Donor split ↓
        </button>
      </nav>
      <figure className="research-io">
        <div>
          <strong>Input</strong>
          <p>{path.input}</p>
        </div>
        <div className="research-io-transform">
          <span aria-hidden="true">→</span>
          <p>{path.transform}</p>
          <span aria-hidden="true">→</span>
        </div>
        <div>
          <strong>Output</strong>
          <p>{path.output}</p>
        </div>
        <figcaption>
          按你的 Computational Biology 项目整理；下面的数值与图解均为 synthetic
          examples。
          <br />
          {path.outputBoundary}
        </figcaption>
      </figure>
      {mechanism && (
        <div className="research-mechanism">
          <AnimatedExplainer key={mechanism.id} lesson={mechanism} />
        </div>
      )}
      <div className="research-route">
        <h3>从对象到结论，一步一步检查</h3>
        <nav className="research-stage-nav" aria-label="科研路径的六个阶段">
          {path.stages.map((s, i) => (
            <button
              key={s.title}
              aria-current={stageIndex === i ? "step" : undefined}
              onClick={() => setStageIndex(i)}
            >
              <span>{i + 1}</span>
              {researchStageNames[i]}
            </button>
          ))}
        </nav>
        <section
          className="research-stage"
          id="project-stage"
          tabIndex={-1}
          aria-labelledby="research-stage-title"
          key={`${path.id}-${stageIndex}`}
        >
          <p className="research-stage-count">Stage {stageIndex + 1} / 6</p>
          <h3 id="research-stage-title">{stage.title}</h3>
          <p>{stage.message}</p>
          <ol>
            {stage.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="research-stage-check">
            <strong>继续前先确认：</strong>
            {stage.check}
          </p>
          <CourseLinks ids={stage.lessonIds} origin={origin} section="stage" />
        </section>
        <div className="practice-links">
          <button
            className="practice-button"
            disabled={stageIndex === 0}
            onClick={() => setStageIndex(stageIndex - 1)}
          >
            ← 前一阶段
          </button>
          <button
            className="practice-button"
            disabled={stageIndex === 5}
            onClick={() => setStageIndex(stageIndex + 1)}
          >
            下一阶段 →
          </button>
        </div>
      </div>
      <details
        key={"methods-" + pathId}
        id="project-options"
        className="research-selection"
        open={notes.selection}
        onToggle={(e) => edit({ selection: e.currentTarget.open })}
      >
        <summary>在这个任务里，怎样比较算法的优缺点与设置？</summary>
        <div
          className="practice-table"
          tabIndex={0}
          role="region"
          aria-label={`${path.name} 算法选型比较`}
        >
          <table>
            <thead>
              <tr>
                <th>方法 / 什么时候用</th>
                <th>优势</th>
                <th>代价与边界</th>
                <th>第一轮设置</th>
              </tr>
            </thead>
            <tbody>
              {path.choices.map((choice, i) => (
                <tr key={choice.name} id={"project-method-" + i} tabIndex={-1}>
                  <td>
                    <a {...courseLink(choice.lessonId, origin, "method-" + i)}>
                      <strong>{choice.name} →</strong>
                    </a>
                    <p>{choice.use}</p>
                  </td>
                  <td>
                    <span className="project-label" aria-hidden="true">
                      优势
                    </span>
                    {choice.strength}
                  </td>
                  <td>
                    <span className="project-label" aria-hidden="true">
                      代价与边界
                    </span>
                    {choice.cost}
                  </td>
                  <td>
                    <span className="project-label" aria-hidden="true">
                      第一轮设置
                    </span>
                    {choice.settings}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <HierarchyExample origin={origin} notes={notes} edit={edit} />
      <TransferCheck key={path.id} path={path} notes={notes} edit={edit} />
      <ResearchProtocol path={path} />
      <section className="research-sources" id="project-sources" tabIndex={-1}>
        <h3>从教学例子回到原始方法</h3>
        <p>
          图中数据与计算是本站自编的机制例子；以下资料支持方法与假设，不是这些
          toy 数值的来源。
        </p>
        <ul>
          {path.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.label} ↗
              </a>
            </li>
          ))}
        </ul>
        <CourseLinks
          origin={origin}
          section="sources"
          ids={[
            "count-likelihoods",
            "pseudobulk-hierarchy",
            "nested-group-validation",
            "elastic-net",
            "scvi",
            "spatial-assignment",
            "optimal-transport",
            "multiple-instance-learning",
          ]}
        />
      </section>
    </section>
  );
}
