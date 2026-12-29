import type { LabCalculation } from "../data/completeLabs/types";

type Reading = NonNullable<LabCalculation["rounding"]>;
export default function PrecisionRuler({
  reading,
  open,
  onOpen,
  onPick,
}: {
  reading: Reading;
  open: boolean;
  onOpen: (open: boolean) => void;
  onPick: (k: number) => void;
}) {
  const { k, scale, units, rounded, relativeError, quantum, restored } =
    reading;
  const left = Math.floor(units);
  const rawX = 30 + (units - left) * 240;
  const nearestX = rounded === left ? 30 : 270;
  const exact = Number(units.toFixed(5));
  const percent = Number((relativeError * 100).toFixed(4));
  const direction = rounded === left ? "左" : "右";
  return (
    <div className="amp-ruler">
      <div className="amp-presets" role="group" aria-label="选一个缩放指数 k">
        {[0, 2, 8, 12].map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={k === n}
            onClick={() => onPick(n)}
          >
            k = {n}
          </button>
        ))}
      </div>
      <div className="amp-numbers" role="status">
        <span>
          放大倍数 <b>{scale}</b> 倍
        </span>
        <span>
          舍入前 <b>{exact}</b> 格
        </span>
        <span>
          取最近的 <b>{rounded}</b> 格
        </span>
        <span>
          相对误差 <b>{percent}</b>%
        </span>
      </div>
      <div className="amp-window">
        <svg
          viewBox="0 0 300 107"
          role="img"
          aria-label={`放大后在第 ${exact} 格，靠近${direction}端，舍入到第 ${rounded} 格。`}
        >
          <path
            d="M30 50H270 M30 42V58 M270 42V58"
            stroke="#355578"
            strokeWidth="2"
          />
          <path d="M150 24V62" stroke="#617490" strokeDasharray="3 3" />
          <g fontSize="13" textAnchor="middle" fill="#355578">
            <text x="30" y="79">
              {left}
            </text>
            <text x="150" y="79">
              {left + 0.5}
            </text>
            <text x="270" y="79">
              {left + 1}
            </text>
            <text x="150" y="16">
              中点
            </text>
          </g>
          <path
            d={`M${rawX} 27V37L${nearestX} 50`}
            fill="none"
            stroke="#1759ae"
            strokeWidth="2"
          />
          <circle data-raw="" cx={rawX} cy="27" r="5.5" fill="#1759ae" />
          <circle
            data-rounded=""
            cx={nearestX}
            cy="50"
            r="7"
            stroke="#a34513"
            fill="white"
            strokeWidth="3"
          />
          <text
            x="150"
            y="102"
            textAnchor="middle"
            fill="#455b78"
            fontSize="13"
          >
            ● 舍入前　 ○ 实际保存的格数
          </text>
        </svg>
        <p>
          图中只画相邻的两个刻度。蓝点在中点{direction}侧，取{direction}
          端的 {rounded}。
          {rounded === 0
            ? "已经舍入到 0，再除回去也只剩 0。"
            : `还原后约为 ${restored.toExponential(5)}。`}
        </p>
      </div>
      <details open={open} onToggle={(e) => onOpen(e.currentTarget.open)}>
        <summary>为什么不能一直放大？</summary>
        <p>
          同一次反向传播还有一个大小为 128 的梯度。两者共用缩放倍数。试试 k = 8
          和 k = 9，看看哪一次会超过 FP16 的最大有限值 65,504。
        </p>
        <div
          className="amp-pair"
          role="group"
          aria-label="用同一倍数检查大小两个梯度"
        >
          {[8, 9].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={k === n}
              onClick={() => onPick(n)}
            >
              k = {n} · {2 ** n} 倍
            </button>
          ))}
        </div>
        <div
          className="amp-large"
          role="status"
          data-overflow={reading.overflow}
        >
          <strong>
            128 × {scale} = {reading.largeScaled.toLocaleString("en-US")}
          </strong>
          <div aria-hidden="true">
            <span
              style={{
                width: Math.min(100, (reading.largeScaled / 65504) * 100) + "%",
              }}
            />
          </div>
          {reading.overflow
            ? "超出刻度上限，这个值会溢出为 Inf。若它传到参数梯度，GradScaler 会跳过这次更新并减小倍数。"
            : "这个值还在范围内。只有所有梯度都通过非有限值检查，优化器才会执行更新。"}
        </div>
        <p>
          回到小梯度。舍入前，每格的间距为 q = 2⁻²⁴ ≈ {quantum.toExponential(4)}
          。还原时除以 {scale}，相邻两个还原值之间相差{" "}
          {(quantum / scale).toExponential(4)}。
        </p>
        <p>
          保留 {rounded} 格，乘回 q 再除以 {scale}，得到{" "}
          {restored ? restored.toExponential(7) : "0"}。未舍入的误差比例乘 100
          得到百分数。下方结果表只比较小梯度的舍入误差，不能据此判断整批能否更新。
        </p>
        <p>
          k 从 8 调到 9 时，小梯度保存的格数从 43 变成
          86，除数也翻倍。两次还原值相同，大梯度却在第二次溢出了。
        </p>
      </details>
    </div>
  );
}
