import type { LabCalculation } from "../data/completeLabs/types";

type Props = {
  data: NonNullable<LabCalculation["conformal"]>;
  alpha: number;
  truth: number;
  onChange: (alpha: number, truth: number) => void;
};
const days = ["今天", "明天", "更晚"];
const labels = ["A", "B", "C"];
const decimal = (value: number) => value.toFixed(2);

export default function ConformalSet({ data, alpha, truth, onChange }: Props) {
  const { cal, k, q, probabilities, scores, keep } = data;
  const accepted = labels.filter((_, i) => keep[i]);
  const set = accepted.length ? "{" + accepted.join(", ") + "}" : "∅ 空集";
  const rank = (cal.length + 1) * (1 - alpha);
  return (
    <div className="conformal-demo">
      <div className="conformal-presets" role="group" aria-label="试用不同的 α">
        {[0.1, 0.2, 0.3, 0.4].map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={alpha === a}
            onClick={() => onChange(a, truth)}
          >
            {decimal(a)}
          </button>
        ))}
      </div>
      <p>
        目标 <b>{Math.round((1 - alpha) * 100)}%</b>，10 ×{" "}
        {decimal(1 - alpha)} = {Number(rank.toFixed(1))}，
        {k - rank > 0.01 ? "向上取整，" : ""}取<b>第 {k} 名</b>。
      </p>
      <div className="conformal-key">九笔旧订单按分数排序，上方是分数，下方是名次。</div>
      <ol
        className="conformal-order"
        aria-label="九笔旧订单按不符合度从小到大排列"
      >
        {cal.map((value, i) => (
          <li
            key={i}
            aria-current={i + 1 === k}
            aria-label={`第 ${i + 1} 名，分数 ${decimal(value)}`}
          >
            <span>{decimal(value)}</span>
            <i style={{ height: value * 48 + "px" }} />
            <b>{i + 1}</b>
          </li>
        ))}
      </ol>
      <p>
        第 {k} 名的真实类别概率为 {decimal(1 - q)}。<br />
        取上限{" "}
        <b>
          q = 1 − {decimal(1 - q)} = {decimal(q)}
        </b>
        。
      </p>
      <div className="conformal-key">
        蓝点在竖线上或左边就保留。刻度从 0 到 1。
      </div>
      <ul className="conformal-labels" aria-label="新订单各候选的分数与上限">
        {scores.map((s, i) => (
          <li key={i} data-keep={!!keep[i]}>
            <span>
              {labels[i]} {days[i]}
            </span>
            <span>
              1 − {decimal(probabilities[i])} = <b>{decimal(s)}</b>
            </span>
            <span>{keep[i] ? "保留" : "排除"}</span>
            <span className="conformal-meter" aria-hidden="true">
              <i style={{ width: q * 100 + "%" }} />
              <b style={{ left: s * 100 + "%" }} />
            </span>
          </li>
        ))}
      </ul>
      <p aria-live="polite">
        预测集 <b>{set}</b>。
        {accepted.length === 1
          ? "只报今天。"
          : accepted.length
            ? "保留两个日期。"
            : "没有候选通过。"}
      </p>
      <div
        className="conformal-truth"
        role="group"
        aria-label="选择实际签收日期"
      >
        {days.map((day, i) => (
          <button
            type="button"
            key={day}
            aria-pressed={truth === i}
            onClick={() => onChange(alpha, truth === i ? -1 : i)}
          >
            实际{day}到
          </button>
        ))}
      </div>
      <p role="status" className="conformal-feedback">
        {truth < 0
          ? "选一个实际日期，再改 α。只用签收结果检查覆盖，上限由九笔旧订单决定。"
          : `实际是 ${labels[truth]}。${decimal(scores[truth])} ${keep[truth] ? "≤" : ">"} ${decimal(q)}，${keep[truth] ? "预测集包含真实日期，覆盖这单。" : "预测集漏掉了真实日期。"}`}
      </p>
    </div>
  );
}
