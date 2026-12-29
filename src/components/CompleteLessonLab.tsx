import QuantizationGrid from "./QuantizationGrid";
import ConformalSet from "./ConformalSet";
import PrecisionRuler from "./PrecisionRuler";
import MemberDisagreement, {
  defaultEnsemble,
  readEnsemble,
} from "./MemberDisagreement";
import TokenLikelihood, { defaultScore, summarizeScore } from "./TokenLikelihood";
import GradientVectors, { compareGradients } from "./GradientVectors";
import UpdateTimeline, {
  readAccumulation,
  scheduleReading,
} from "./UpdateTimeline";
import LayerShift, { compareShift, readShift } from "./LayerShift";
import BatchUpdate, { previewUpdate, readMomentum } from "./BatchUpdate";
import CompactLabPlot, { LabOutcome } from "./CompactLabPlot";
import { readLabSession, saveLabSession } from "../lib/labSession";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Lesson } from "../data/lessons";
import { completeLabCatalog } from "../data/completeLabCatalog";
import type {
  CompleteLab,
  LabCalculation,
  LabChart,
  LabMetric,
} from "../data/completeLabs/types";
import CompleteLabChart, { displayNumber } from "./CompleteLabChart";
import "./complete-lab.css";

export async function loadCompleteLab(id: string): Promise<CompleteLab> {
  const entry = completeLabCatalog[id];
  if (!entry) throw new Error("此课程没有新增参数实验。");
  const collection =
    entry.group === "biology"
      ? (await import("../data/completeLabs/biology")).biologyCompleteLabs
      : entry.group === "ml"
        ? (await import("../data/completeLabs/ml")).mlCompleteLabs
        : entry.group === "cv"
          ? (await import("../data/completeLabs/cv")).cvCompleteLabs
          : (await import("../data/completeLabs/rl")).rlCompleteLabs;
  if (!collection[id]) throw new Error("实验数据没有完整载入，请重试。");
  return collection[id];
}
function AlertCounts({
  tp,
  fp,
  fn,
  tn,
}: NonNullable<LabCalculation["alerts"]>) {
  const total = tp + fp;
  return (
    <div className="alert-counts">
      <table className="decision-grid alert-table">
        <caption>实际结果看行，模型有没有发提醒看列</caption>
        <thead>
          <tr>
            <th scope="col">实际</th>
            <th scope="col">发提醒</th>
            <th scope="col">没提醒</th>
            <th scope="col">合计</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">迟到</th>
            <td>TP {tp}</td>
            <td>FN {fn}</td>
            <td>{tp + fn}</td>
          </tr>
          <tr>
            <th scope="row">准时</th>
            <td>FP {fp}</td>
            <td>TN {tn}</td>
            <td>{fp + tn}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">合计</th>
            <td>{total}</td>
            <td>{fn + tn}</td>
            <td>{tp + fp + tn + fn}</td>
          </tr>
        </tfoot>
      </table>
      <div className="alert-split">
        <span>命中 {tp}</span>
        <span>全部提醒 {total}</span>
        <span>误报 {fp}</span>
      </div>
      <div className="alert-proportion" aria-hidden="true">
        <span style={{ width: `${(100 * tp) / total}%` }} />
      </div>
    </div>
  );
}
function MetricComparison({
  current,
  baseline,
  caption,
}: {
  current: LabMetric[];
  baseline: LabMetric[];
  caption: string;
}) {
  const labels = [
    ...new Set([
      ...current.map((m) => m.label),
      ...baseline.map((m) => m.label),
    ]),
  ];
  return (
    <div
      className="complete-table-scroll"
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">计算量</th>
            <th scope="col">当前</th>
            <th scope="col">对照</th>
            <th scope="col">Δ 当前−对照</th>
          </tr>
        </thead>
        <tbody>
          {labels.map((label) => {
            const a = current.find((m) => m.label === label),
              b = baseline.find((m) => m.label === label);
            return (
              <tr key={label}>
                <th scope="row">
                  {label}
                  {a?.unit || b?.unit ? ` · ${a?.unit || b?.unit}` : ""}
                </th>
                <td>{a ? displayNumber(a.value) : "n/a"}</td>
                <td>{b ? displayNumber(b.value) : "n/a"}</td>
                <td>
                  {a && b && a.unit === b.unit
                    ? displayNumber(a.value - b.value)
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function ChartValues({
  chart,
  group,
}: {
  chart: LabChart;
  group: "当前" | "固定对照";
}) {
  return (
    <details className="complete-chart-values">
      <summary>{group} · 查看图中完整数值与标签</summary>
      <div
        className="complete-table-scroll"
        tabIndex={0}
        role="region"
        aria-label={`${group}图形精确数据`}
      >
        {chart.kind === "matrix" ? (
          <table>
            <caption>
              {group}矩阵 · {chart.unit}
            </caption>
            <thead>
              <tr>
                <th scope="col">Row / Column</th>
                {chart.columns.map((c, i) => (
                  <th scope="col" key={i}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.rows.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r}</th>
                  {chart.values[i].map((v, j) => (
                    <td key={j}>{displayNumber(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table>
            <caption>
              {group} ·{" "}
              {chart.kind === "line"
                ? `${chart.xLabel} → ${chart.yLabel}`
                : chart.unit}
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  {chart.kind === "line" ? chart.xLabel : "Label"}
                </th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {chart.kind === "line"
                ? chart.x.map((x, i) => (
                    <tr key={i}>
                      <th scope="row">{displayNumber(x)}</th>
                      <td>{displayNumber(chart.y[i])}</td>
                    </tr>
                  ))
                : chart.labels.map((l, i) => (
                    <tr key={i}>
                      <th scope="row">{l}</th>
                      <td>{displayNumber(chart.values[i])}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        )}
      </div>
    </details>
  );
}

export function CompleteLabPlayer({
  lab,
  lessonId,
  experiment,
}: {
  lab: CompleteLab;
  lessonId: string;
  experiment?: string;
}) {
  const defaults = useMemo(
    () => Object.fromEntries(lab.controls.map((c) => [c.id, c.initial])),
    [lab],
  );
  const storageKey = "dla-complete-v1:" + lessonId;
  const [saved] = useState(() => readLabSession(lab, storageKey));
  const [values, setValues] = useState(saved.values),
    [reference, setReference] = useState(saved.reference);
  const [step, setStep] = useState(saved.step),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(saved.speed);
  const [unavailable, setUnavailable] = useState(false);
  const isBN = lessonId === "batch-normalization";
  const [momentum, setMomentum] = useState(() =>
    readMomentum(saved.batchPreview?.momentum),
  );
  const [updateOpen, setUpdateOpen] = useState(
    saved.batchPreview?.open ?? false,
  );
  const [rulerOpen, setRulerOpen] = useState(saved.rulerOpen ?? false);
  const isScoring = lessonId === "language-model-evaluation";
  const [scorePreview, setScorePreview] = useState(saved.scorePreview ?? defaultScore);
  const isQuant = lessonId === "quantization";
  const [quantIndex, setQuantIndex] = useState(saved.quantIndex ?? 1);
  const isConformal = lessonId === "conformal-selective-prediction";
  const [conformalTruth, setConformalTruth] = useState(saved.conformalTruth ?? -1);
  const isEnsemble = lessonId === "deep-ensembles";
  const [ensemblePreview, setEnsemblePreview] = useState(
    saved.ensemblePreview ?? defaultEnsemble,
  );
  const isClip = lessonId === "gradient-clipping";
  const [displacement, setDisplacement] = useState(saved.displacement ?? false);
  const gradientComparison = isClip
    ? compareGradients(values.p, displacement)
    : undefined;
  const isSchedule = lessonId === "learning-rate-schedules";
  const [accumulation, setAccumulation] = useState(() =>
    readAccumulation(saved.schedulePreview?.accumulation),
  );
  const [timelineOpen, setTimelineOpen] = useState(
    saved.schedulePreview?.open ?? false,
  );
  const isLN = lessonId === "layer-normalization";
  const [shift, setShift] = useState(() =>
    readShift(saved.layerPreview?.shift),
  );
  const [shiftOpen, setShiftOpen] = useState(saved.layerPreview?.open ?? false);
  const shiftComparison = isLN ? compareShift(values.p, shift) : undefined;
  const preview = isBN ? previewUpdate(values.p, momentum) : undefined;
  const offsets = useRef(saved.offsets);
  const controls = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const lastControl = useRef<HTMLInputElement | null>(null);
  const persist = useCallback(
    () =>
      setUnavailable(
        !saveLabSession(storageKey, {
          values,
          reference,
          step,
          speed,
          offsets: offsets.current,
          ...(rulerOpen ? { rulerOpen } : {}),
          ...(isScoring ? { scorePreview } : {}),
          ...(isQuant ? { quantIndex } : {}),
          ...(isConformal ? { conformalTruth } : {}),
          ...(isEnsemble ? { ensemblePreview } : {}),
          ...(isClip ? { displacement } : {}),
          ...(isSchedule
            ? { schedulePreview: { open: timelineOpen, accumulation } }
            : {}),
          ...(isLN ? { layerPreview: { open: shiftOpen, shift } } : {}),
          ...(isBN ? { batchPreview: { open: updateOpen, momentum } } : {}),
        }),
      ),
    [
      values,
      reference,
      step,
      speed,
      storageKey,
      isBN,
      updateOpen,
      momentum,
      rulerOpen,
      isScoring,
      scorePreview,
      isQuant,
      quantIndex,
      isConformal,
      conformalTruth,
      isEnsemble,
      ensemblePreview,
      isClip,
      displacement,
      isSchedule,
      timelineOpen,
      accumulation,
      isLN,
      shiftOpen,
      shift,
    ],
  );
  useLayoutEffect(() => {
    const el = plot.current?.querySelector(".complete-chart-scroll");
    if (el) el.scrollLeft = offsets.current[step];
  }, [step]);
  useEffect(persist, [persist]);
  function jump(el: HTMLElement | null) {
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({
      block: el === plot.current ? "start" : "center",
      behavior: "instant",
    });
  }
  const [reduced, setReduced] = useState(false),
    [notice, setNotice] = useState("");
  const container = useRef<HTMLDivElement>(null),
    uid = useId();
  const result = useMemo(() => lab.calculate(values), [lab, values]);
  const scoring = result.scoring && summarizeScore(result.scoring, scorePreview);
  const ensemble = result.ensemble && readEnsemble(result.ensemble, ensemblePreview);
  const baseline = useMemo(() => lab.calculate(reference), [lab, reference]);
  const stage = result.stages[step],
    compare = baseline.stages[step];
  const curve = result.stages[1].chart;
  const trajectory =
    isSchedule && curve.kind === "line"
      ? scheduleReading(curve.y, values.p, accumulation)
      : undefined;
  function selectStep(next: number) {
    setPlaying(false);
    setStep(next);
  }
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReduced(mq.matches);
      if (mq.matches) setPlaying(false);
    };
    const visibility = () => {
      if (document.hidden) setPlaying(false);
    };
    update();
    mq.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((entries) => {
            if (!entries[0]?.isIntersecting) setPlaying(false);
          })
        : null;
    if (container.current) observer?.observe(container.current);
    return () => {
      mq.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
      observer?.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!playing || reduced) return;
    if (step >= result.stages.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setInterval(
      () => setStep((old) => Math.min(old + 1, result.stages.length - 1)),
      3000 / speed,
    );
    return () => window.clearInterval(timer);
  }, [playing, reduced, speed, step, result.stages.length]);
  const controlText = (params: Record<string, number>) =>
    lab.controls
      .map((c) => `${c.label}=${displayNumber(params[c.id])}`)
      .join(" · ");
  function reset() {
    offsets.current = [0, 0, 0, 0];
    const el = plot.current?.querySelector(".complete-chart-scroll");
    if (el) el.scrollLeft = 0;
    setSpeed(1);
    setMomentum(0.1);
    setUpdateOpen(false);
    setShift(1);
    setShiftOpen(false);
    setRulerOpen(false);
    setScorePreview(defaultScore);
    setQuantIndex(1);
    setConformalTruth(-1);
    setEnsemblePreview(defaultEnsemble);
    setDisplacement(false);
    setTimelineOpen(false);
    setAccumulation(4);
    setValues({ ...defaults });
    setReference({ ...defaults });
    selectStep(0);
    setNotice("参数、对照和步骤已恢复默认值。");
  }
  function download() {
    const data = {
      lessonId,
      synthetic: true,
      source: lab.source,
      parameters: values,
      referenceParameters: reference,
      current: result,
      ...(isQuant ? { quantIndex } : {}),
      reference: baseline,
      ...(result.rounding ? { rounding: result.rounding } : {}),
      ...(scoring ? { scoring } : {}),
      ...(isConformal ? { conformalTruth } : {}),
      ...(ensemble ? { ensemble } : {}),
      ...(gradientComparison ? { gradientComparison } : {}),
      ...(trajectory ? { trajectory } : {}),
      ...(shiftComparison ? { shiftComparison } : {}),
      ...(preview ? { oneBatchPreview: preview } : {}),
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lessonId}-calculation.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("已导出参数、四步中间值和对照结果。");
  }
  return (
    <div className="complete-player" ref={container}>
      <h2>{lab.question}</h2>
      {experiment && <p>{experiment}</p>}
      <p className="complete-input">
        <strong>输入与问题：</strong>
        {lab.input}
      </p>
      <p className="complete-scope">
        Synthetic teaching model ·{" "}
        {lab.boundary.replace(
          /^Synthetic teaching (?:example|fixture|model)[；。·:\s]*/,
          "",
        )}
      </p>
      <div className="complete-controls" ref={controls}>
        {lab.controls.map((c) => (
          <label key={c.id} htmlFor={`${uid}-${c.id}`}>
            <span>
              {c.label}
              <output htmlFor={`${uid}-${c.id}`}>
                {displayNumber(values[c.id])}
              </output>
            </span>
            <input
              id={`${uid}-${c.id}`}
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={values[c.id]}
              onFocus={(e) => {
                lastControl.current = e.currentTarget;
              }}
              aria-describedby={`${uid}-${c.id}-hint`}
              onChange={(e) => {
                setValues((v) => ({ ...v, [c.id]: Number(e.target.value) }));
                setPlaying(false);
                setNotice("");
              }}
            />
            <small id={`${uid}-${c.id}-hint`}>{c.hint}</small>
          </label>
        ))}
      </div>
      {result.distillation && (
        <div className="distill-demo">
          <div role="group" aria-label="对照蒸馏温度">
            {[0.5,1,2,4].map(t => (
              <button type="button" key={t} aria-pressed={values.p===t}
                onClick={()=>{setPlaying(false);setValues({p:t});setNotice("");}}>
                T = {t}
              </button>
            ))}
          </div>
          <p>每条满格为 100%。上方是 Teacher，下方是 Student。</p>
          {["猫","狗","汽车"].map((name,i)=>{
            const {teacher,student,gradient}=result.distillation!;
            return <div key={name} className="distill-class">
              <strong>{name}</strong>
              <span>分数梯度 {gradient[i].toFixed(4)}</span>
              {[teacher[i],student[i]].map((v,j)=>(
                <div key={j}>
                  <span>{j ? "Student" : "Teacher"}</span>
                  <i><i style={{width:v*100+"%"}} /></i>
                  <b>{(100*v).toFixed(2)}%</b>
                </div>
              ))}
            </div>;
          })}
          <p>若直接更新原始分数，负梯度让分数上升，正梯度让分数下降。试试 T = 1 和 2，狗的两条线相差多少？</p>
        </div>
      )}
      {result.quantization && baseline.quantization && (
        <QuantizationGrid
          grid={result.quantization}
          referenceBits={reference.p}
          referenceError={baseline.quantization.rows[quantIndex].error}
          bits={values.p}
          selected={quantIndex}
          onChange={(p, index) => {
            setValues({ p });
            setQuantIndex(index);
            setPlaying(false);
            setNotice("");
          }}
        />
      )}
      {result.conformal && (
        <ConformalSet
          data={result.conformal}
          alpha={values.p}
          truth={conformalTruth}
          onChange={(p, actual) => {
            setValues({ p });
            setConformalTruth(actual);
            setPlaying(false);
            setNotice("");
          }}
        />
      )}
      {ensemble && (
        <MemberDisagreement
          reading={ensemble}
          spread={values.p}
          onChange={(patch, p) => {
            if (p !== undefined) setValues({ p });
            setEnsemblePreview((previous) => ({ ...previous, ...patch }));
            setPlaying(false);
            setNotice("");
          }}
        />
      )}
      {scoring && (
        <TokenLikelihood
          reading={scoring}
          onChange={(change) => {
            setScorePreview((previous) => ({ ...previous, ...change }));
            setPlaying(false);
            setNotice("");
          }}
        />
      )}
      {result.rounding && (
        <PrecisionRuler
          reading={result.rounding}
          open={rulerOpen}
          onOpen={(open) => {
            setRulerOpen(open);
            if (open) setPlaying(false);
          }}
          onPick={(p) => {
            setValues({ p });
            setPlaying(false);
            setNotice("");
          }}
        />
      )}
      {gradientComparison && (
        <GradientVectors
          reading={gradientComparison}
          onChange={(next) => {
            setPlaying(false);
            setDisplacement(next);
            setNotice("");
          }}
        />
      )}
      {trajectory && (
        <UpdateTimeline
          reading={trajectory}
          reference={reference.p}
          open={timelineOpen}
          onOpen={(open) => {
            setTimelineOpen(open);
            if (open) setPlaying(false);
          }}
          onPick={(p) => {
            setValues({ p });
            setPlaying(false);
            setNotice("");
          }}
          onCount={(n) => {
            setAccumulation(n);
            setPlaying(false);
          }}
        />
      )}
      {result.alerts && <AlertCounts {...result.alerts} />}
      {result.errorGroups && (
        <table className="decision-grid shift-counts">
          <caption>新城区 · 每组单量 × 组内错误率</caption>
          <thead>
            <tr>
              <th scope="col">分组</th>
              <th scope="col">单量</th>
              <th scope="col">错误率</th>
              <th scope="col">预计错单</th>
            </tr>
          </thead>
          <tbody>
            {result.errorGroups.map(({ label, orders, rate, missed }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{orders}</td>
                <td>{Math.round(rate * 100)}%</td>
                <td>{missed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {result.decisions && (
        <table className="decision-grid">
          <caption>逐单判断 · 1 代表迟到或已提醒</caption>
          <thead>
            <tr>
              <th scope="col">订单</th>
              {result.decisions.map((_, i) => (
                <th scope="col" key={i}>
                  s{i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(["score", "actual", "predicted", "outcome"] as const).map(
              (key) => (
                <tr key={key}>
                  <th scope="row">
                    {
                      {
                        score: "分数",
                        actual: "迟到",
                        predicted: "提醒",
                        outcome: "结果",
                      }[key]
                    }
                  </th>
                  {result.decisions?.map((d, i) => (
                    <td key={i} data-error={d.predicted !== d.actual}>
                      {key === "outcome"
                        ? { TP: "命中", FP: "误报", FN: "漏报", TN: "放行" }[
                            d.outcome
                          ]
                        : d[key]}
                    </td>
                  ))}
                </tr>
              ),
            )}
          </tbody>
        </table>
      )}
      {result.interpretation && (
        <p className="complete-interpretation" role="status">
          {result.interpretation}
        </p>
      )}
      <LabOutcome current={result.outcomes} reference={baseline.outcomes} />
      {shiftComparison && (
        <LayerShift
          comparison={shiftComparison}
          open={shiftOpen}
          onOpen={(open) => {
            setShiftOpen(open);
            if (open) setPlaying(false);
          }}
          onChange={(n) => {
            setPlaying(false);
            setShift(n);
          }}
        />
      )}
      {preview && (
        <BatchUpdate
          preview={preview}
          open={updateOpen}
          onOpen={(open) => {
            setUpdateOpen(open);
            if (open) setPlaying(false);
          }}
          onChange={(m) => {
            setPlaying(false);
            setMomentum(m);
          }}
        />
      )}
      <div className="complete-snapshot">
        <button type="button" onClick={() => jump(plot.current)}>
          看第 {step + 1} 步图 ↓
        </button>
        <span>
          {result.errorGroups
            ? "Δ 用当前值减去自选对照。旧城区始终固定在 16%。"
            : "Δ = 当前 − 对照"}
        </span>
      </div>
      <div className="complete-comparison-controls">
        <button
          type="button"
          onClick={() => {
            setReference({ ...values });
            setNotice("当前参数已固定为对照；继续调参即可比较。");
          }}
        >
          固定当前参数为对照
        </button>
        <button
          type="button"
          disabled={lab.controls.every((c) => values[c.id] === reference[c.id])}
          onClick={() => {
            setValues({ ...reference });
            setPlaying(false);
            setNotice("已套用对照参数，步骤保持不变。");
          }}
        >
          套用对照
        </button>
        <button type="button" onClick={reset}>
          全部重置
        </button>
        <button type="button" onClick={download}>
          下载本次数值
        </button>
      </div>
      <p className="complete-reference">
        <strong>固定对照：</strong>
        {controlText(reference)}
        <br />
        {unavailable
          ? "此标签页暂时无法保存，刷新可能丢失设置。"
          : "本标签页记住每课参数、对照和步骤。调参时暂停播放。"}
      </p>
      <p className="complete-notice" role="status">
        {notice}
      </p>
      <nav className="complete-stages" aria-label="数值推演步骤">
        {result.stages.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-current={i === step ? "step" : undefined}
            onClick={() => selectStep(i)}
          >
            <span>{i + 1}</span>
            {s.title}
          </button>
        ))}
      </nav>
      <div className="complete-playback">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => selectStep(step - 1)}
        >
          上一步
        </button>
        <span>
          Step {step + 1} / {result.stages.length}
        </span>
        <button
          type="button"
          disabled={step === result.stages.length - 1}
          onClick={() => selectStep(step + 1)}
        >
          下一步
        </button>
        <button
          type="button"
          disabled={reduced}
          onClick={() => {
            if (step === result.stages.length - 1) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing
            ? "暂停推演"
            : step === result.stages.length - 1
              ? "从头播放"
              : step
                ? "继续播放"
                : "播放推演"}
        </button>
        <label>
          播放速度
          <select
            aria-label="播放速度"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            <option value={0.5}>慢速 · 6 秒/步</option>
            <option value={1}>标准 · 3 秒/步</option>
            <option value={2}>快速 · 1.5 秒/步</option>
          </select>
        </label>
      </div>
      {reduced && (
        <p className="complete-scope">
          系统启用了 Reduced Motion；请用手动步骤查看完整计算。
        </p>
      )}
      <div
        className="complete-stage-copy"
        aria-live={playing ? "off" : "polite"}
      >
        <h3>{stage.title}</h3>
        <p>{stage.explanation}</p>
        <p className="complete-formula">{stage.formula}</p>
      </div>
      <div
        className="complete-plot-group"
        ref={plot}
        tabIndex={-1}
        onScrollCapture={(e) => {
          const el = e.target;
          if (
            el instanceof HTMLElement &&
            el.classList.contains("complete-chart-scroll") &&
            el.clientWidth > 0 &&
            el.scrollWidth > el.clientWidth
          ) {
            offsets.current[step] = el.scrollLeft;
            persist();
          }
        }}
      >
        <div className="complete-snapshot">
          <strong>
            第 {step + 1} 步 · {stage.title}
          </strong>
          <button
            type="button"
            onClick={() =>
              jump(
                lastControl.current ||
                  controls.current?.querySelector("input") ||
                  null,
              )
            }
          >
            回到参数 ↑
          </button>
        </div>
        <CompactLabPlot
          current={stage.chart}
          reference={compare.chart}
          decisionMatrix={!!result.decisions}
          tokenMatrix={isLN}
        />
        <CompleteLabChart
          chart={stage.chart}
          baseline={compare.chart}
          exactBarRange={!!result.rounding || !!result.scoring || !!ensemble || !!result.conformal || isQuant || !!result.distillation}
          label={`Step ${step + 1} · ${stage.title}`}
        />
      </div>
      <details className="complete-chart-values">
        <summary>查看对照组本步的公式</summary>
        <p className="complete-formula">{compare.formula}</p>
      </details>
      <ChartValues chart={stage.chart} group="当前" />
      <ChartValues chart={compare.chart} group="固定对照" />
      <MetricComparison
        current={stage.metrics}
        baseline={compare.metrics}
        caption={`本步中间量 · ${stage.title}`}
      />
      <h3 className="complete-result-title">最终结果怎样变化？</h3>
      <p className="complete-scope">
        此处比较完整四步的终点，便于先预测再验证。Δ
        的正负仅表示数值变化，不自动表示优劣。
      </p>
      <MetricComparison
        current={result.outcomes}
        baseline={baseline.outcomes}
        caption="完整计算的结果对照"
      />
      <details className="complete-guidance" open>
        <summary>什么时候用 · 怎么调参 · 怎么排错</summary>
        <h3>什么时候用，何时换方法</h3>
        <ul>
          {lab.usage.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <h3>参数起点与调整信号</h3>
        <ul>
          {lab.tuning.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <h3>先定位原因，再修改配置</h3>
        <dl>
          {lab.troubleshooting.map((t) => (
            <div key={t.symptom}>
              <dt>{t.symptom}</dt>
              <dd>
                <strong>先检查：</strong>
                {t.check}
              </dd>
              <dd>
                <strong>再处理：</strong>
                {t.action}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          <a href={lab.source.url} target="_blank" rel="noreferrer">
            Primary source · {lab.source.label}
          </a>
        </p>
      </details>
    </div>
  );
}

export default function CompleteLessonLab({
  lesson,
  children,
}: {
  lesson: Lesson;
  children?: React.ReactNode;
}) {
  const [lab, setLab] = useState<CompleteLab | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError("");
    setLab(null);
    loadCompleteLab(lesson.id)
      .then((value) => {
        if (active) setLab(value);
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error ? reason.message : "实验未能载入，请重试。",
          );
      });
    return () => {
      active = false;
    };
  }, [lesson.id, attempt]);
  return (
    <section
      id="animation"
      className="complete-lesson-lab"
      aria-label={`${lesson.title}的参数与中间计算实验`}
    >
      {children}
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            重新载入实验
          </button>
        </div>
      ) : lab ? (
        <CompleteLabPlayer
          key={lesson.id}
          lab={lab}
          lessonId={lesson.id}
          experiment={lesson.introduction?.experiment}
        />
      ) : (
        <p role="status">正在载入本课计算与图形…</p>
      )}
    </section>
  );
}
