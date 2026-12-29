import type { LabCalculation } from "../data/completeLabs/types";
import type { LabSession } from "../lib/labSession";

type Preview = NonNullable<LabSession["ensemblePreview"]>;
export const defaultEnsemble: Preview = { selected: 0, open: false, truth: 0 };
const fmt = (n: number) => n.toFixed(5);
const members = [1, 2, 3];

export function readEnsemble(
  data: NonNullable<LabCalculation["ensemble"]>,
  preview: Preview,
) {
  const p = data.probabilities[preview.selected];
  const agreed = 0.9;
  return {
    ...data,
    ...preview,
    lateLoss: -Math.log(p),
    onTimeLoss: -Math.log1p(-p),
    agreed,
    observedLoss: -Math.log(preview.truth ? agreed : 1 - agreed),
  };
}

export default function MemberDisagreement({
  reading,
  spread,
  onChange,
}: {
  reading: ReturnType<typeof readEnsemble>;
  spread: number;
  onChange: (patch: Partial<Preview>, spread?: number) => void;
}) {
  const {
    selected,
    probabilities,
    entropies,
    predictive,
    within,
    disagreement,
    lateLoss,
    onTimeLoss,
    open,
    truth,
    agreed,
    observedLoss,
  } = reading;
  const p = probabilities[selected];
  return (
    <div className="ensemble-demo">
      <div
        className="ensemble-presets"
        role="group"
        aria-label="改变模型之间的分歧"
      >
        {[0, 0.3, 0.45].map((v, i) => (
          <button
            key={v}
            type="button"
            aria-pressed={spread === v}
            onClick={() => onChange({}, v)}
          >
            {["完全一致", "初始分歧", "拉开差距"][i]}
          </button>
        ))}
      </div>
      <div className="ensemble-axis" aria-hidden="true">
        <span>0</span>
        <span>平均 0.50</span>
        <span>1</span>
      </div>
      <div
        className="ensemble-members"
        role="group"
        aria-label="每个模型给出的迟到概率，选择一个看计算"
      >
        {probabilities.map((value, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={selected === i}
            onClick={() => onChange({ selected: i })}
          >
            <span>模型 {members[i]}</span>
            <span className="ensemble-scale" aria-hidden="true">
              <i style={{ left: 100 * value + "%" }} />
            </span>
            <strong>{value.toFixed(2)}</strong>
          </button>
        ))}
      </div>
      <div className="ensemble-member" role="status">
        <strong>点选模型，算它对两种结果的平均损失</strong>
        <div>
          模型 {members[selected]} 预测迟到的概率 p = <b>{fmt(p)}</b>
        </div>
        <div>
          若迟到，−ln(p) ≈ <b>{fmt(lateLoss)}</b>
        </div>
        <div>
          若准时，−ln(1 − p) ≈ <b>{fmt(onTimeLoss)}</b>
        </div>
        <div>
          按它自己的概率加权，熵 H ≈ <b>{fmt(entropies[selected])}</b>
        </div>
        <div className="ensemble-equation">
          {p.toFixed(2)} × {lateLoss.toFixed(3)} + {(1 - p).toFixed(2)} ×{" "}
          {onTimeLoss.toFixed(3)} ≈ {entropies[selected].toFixed(3)}
        </div>
      </div>
      <div className="ensemble-sum" role="status">
        <div>
          平均概率 0.50 对应的熵 <b>{fmt(predictive)}</b> nats
        </div>
        <div className="ensemble-strip" aria-hidden="true">
          <i style={{ width: (100 * within) / predictive + "%" }} />
        </div>
        <div className="ensemble-key">
          <span>
            成员熵的平均 <b>{fmt(within)}</b>
          </span>
          <span>
            分歧 MI <b>{fmt(disagreement)}</b>
          </span>
        </div>
        <div className="ensemble-equation">
          平均熵 ≈ ({entropies.map((v) => v.toFixed(4)).join(" + ")}) ÷ 3
          <br />
          分歧 ≈ {fmt(predictive)} − {fmt(within)} ≈ {fmt(disagreement)}
        </div>
      </div>
      <p>
        {spread === 0
          ? "三个点都在中线。知道是哪一个模型，也不会改变预测。蓝色占满整条，分歧为 0。"
          : "三个点的平均位置没动。模型 1 和 3 离中线越远，各自越有把握，意见也越不一致。用总熵减去蓝色部分，斜纹部分就是分歧。"}
      </p>
      <details
        open={open}
        onToggle={(e) => {
          const next = e.currentTarget.open;
          if (open !== next) onChange({ open: next });
        }}
      >
        <summary>三位成员都很有把握，还会一起出错吗？</summary>
        <p>
          另看一个包裹。三个模型都估计迟到概率为 0.90。按 0.50
          的阈值，它们都会发出迟到提醒。切换实际结果，看看哪个数能发现错误。
        </p>
        <div className="ensemble-truth" role="group" aria-label="包裹实际情况">
          {["实际准时", "实际迟到"].map((name, y) => (
            <button
              key={name}
              type="button"
              aria-pressed={truth === y}
              onClick={() => onChange({ truth: y })}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="ensemble-miss" role="status">
          <div>
            平均迟到概率 <b>{fmt(agreed)}</b>，分歧为 0
          </div>
          <div>
            实际损失 = −ln({truth ? "0.90" : "0.10"}) ≈{" "}
            <b>{fmt(observedLoss)}</b>
          </div>
          <p>
            {truth
              ? "提醒正确，模型给实际结果的概率很高，损失小。"
              : "三次预测一致，却都发了误报。模型只给准时 0.10 的概率，损失很大。"}{" "}
            分歧只比较预测，知道真实结果后才能核对这单是否判断正确。
          </p>
        </div>
      </details>
    </div>
  );
}
