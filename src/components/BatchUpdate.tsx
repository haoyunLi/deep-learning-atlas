import { displayNumber as fmt } from "./CompleteLabChart";

const choices = [0, 0.1, 0.5, 1];
export function readMomentum(value?: number) {
  return value !== undefined && choices.includes(value) ? value : 0.1;
}

// One hypothetical train forward from the same buffers on every change.
// The main comparison still uses the original, fixed evaluation buffers.
export function previewUpdate(b: number, momentum: number) {
  const mean = (6 + b) / 4;
  const sumSquares = [1, 2, 3, b].reduce((s, x) => s + (x - mean) ** 2, 0);
  const oldMean = 2,
    oldVariance = 1;
  const nextMean = (1 - momentum) * oldMean + momentum * mean;
  const nextVariance =
    (1 - momentum) * oldVariance + momentum * (sumSquares / 3);
  return {
    b,
    momentum,
    mean,
    sumSquares,
    oldMean,
    oldVariance,
    nextMean,
    nextVariance,
    nextEval: (1 - nextMean) / Math.sqrt(nextVariance + 1e-5),
  };
}
export default function BatchUpdate({
  preview,
  open,
  onOpen,
  onChange,
}: {
  preview: ReturnType<typeof previewUpdate>;
  open: boolean;
  onOpen: (value: boolean) => void;
  onChange: (m: number) => void;
}) {
  const {
    b,
    momentum: m,
    mean,
    sumSquares,
    nextMean,
    nextVariance,
    nextEval,
  } = preview;
  const prior = 1 - m;
  return (
    <details
      className="bn-update"
      open={open}
      onToggle={(e) => onOpen(e.currentTarget.open)}
    >
      <summary>再训练一批，下一次 Eval 会变吗？</summary>
      <p>
        上表的 Eval 一直用旧均值 2、旧方差 1。这里单独试算一次 PyTorch
        的统计量更新。每次都从这两个旧值出发，拖动滑块不会累积更新。
      </p>
      <p>
        <strong>当前这批 [1, 2, 3, {b}]</strong> 的偏差平方和为{" "}
        {fmt(sumSquares)}。本次训练用它除以 4 计算方差，得到{" "}
        {fmt(sumSquares / 4)}
        。更新历史方差时用它除以 3，得到约 {fmt(sumSquares / 3)}。
      </p>
      <strong>本批占多大权重？（momentum）</strong>
      <div role="group" aria-label="选择当前批次的权重 momentum">
        {choices.map((n) => (
          <button
            type="button"
            aria-pressed={m === n}
            key={n}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        <div className="bn-split">
          <span>保留旧值 {fmt(prior * 100)}%</span>
          <b>本批 {fmt(m * 100)}%</b>
        </div>
        <div className="bn-track" aria-hidden="true">
          <i style={{ width: m * 100 + "%" }} />
        </div>
        <p>
          均值　{fmt(prior)} × 2 + {m} × {fmt(mean)} ≈ <b>{fmt(nextMean)}</b>
          <br />
          方差　{fmt(prior)} × 1 + {m} × {fmt(sumSquares / 3)} ≈{" "}
          <b>{fmt(nextVariance)}</b>
        </p>
        <p>
          下次 Eval 同样输入 1，输出约为 <strong>{fmt(nextEval)}</strong>。
          {m === 0
            ? "两项旧值都保留。训练时仍用当前这批数据做标准化。"
            : m === 1
              ? "只用本批的新估计。训练与评估用的方差分母仍然不同。"
              : "改变的是留给下次评估的记录，本次 Train 的输出不受影响。"}
        </p>
      </div>
    </details>
  );
}
