import type { LabCalculation } from "../data/completeLabs/types";

type Props = {
  grid: NonNullable<LabCalculation["quantization"]>;
  selected: number;
  referenceBits: number;
  referenceError: number;
  bits: number;
  onChange: (bits: number, selected: number) => void;
};
const number = (n: number) => String(Number(n.toFixed(6))).replace("-", "−");

export default function QuantizationGrid({
  grid,
  selected,
  referenceBits,
  referenceError,
  bits,
  onChange,
}: Props) {
  const { maxCode, scale, rows } = grid;
  const { value, code, scaled, rounded, restored, error } = rows[selected];
  const clipped = rounded !== code;
  const left = clipped ? maxCode : Math.floor(scaled);
  const right = clipped ? scaled : left + 1;
  const position = (x: number) => 14 + (72 * (x - left)) / (right - left) + "%";
  const isTie = scaled - left === 0.5;
  const change = Math.abs(error) - Math.abs(referenceError);
  return (
    <div className="quant-demo">
      <div className="quant-bits" role="group" aria-label="比较位数">
        {[2, 4, 5, 8].map((b) => (
          <button
            type="button"
            key={b}
            aria-pressed={bits === b}
            onClick={() => onChange(b, selected)}
          >
            {b} bit
          </button>
        ))}
      </div>
      <p>
        编号 −{maxCode} 到 {maxCode}，每格{" "}
        <b>
          1/{maxCode} ≈ {number(scale)}
        </b>
      </p>
      <div
        className="quant-values"
        role="group"
        aria-label="选择原数，第五个是范围外的单独示例"
      >
        {rows.map((row, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={selected === i}
            onClick={() => onChange(bits, i)}
          >
            {number(row.value)}
          </button>
        ))}
      </div>
      <div className="quant-key">
        {clipped
          ? "超出范围，比较右端点与原数。"
          : "放大原数附近的一格。上方是整数编号，下方是对应的实数。"}
      </div>
      <div className="quant-axis" aria-hidden="true" data-clipped={clipped}>
        {[left, right].map((n, i) => (
          <span key={i} className="quant-tick" style={{ left: position(n) }}>
            {clipped && i ? "范围外" : number(n)}
            <span>{number(n / maxCode)}</span>
          </span>
        ))}
        <span className="quant-line" />
        <i className="quant-source" style={{ left: position(scaled) }} />
        <i className="quant-target" style={{ left: position(code) }} />
      </div>
      <div className="quant-legend">
        <span>● 原数 {number(value)}</span>
        <span>◆ 读回 {number(restored)}</span>
      </div>
      <div className="quant-calc" aria-live="polite">
        <div>
          换算　{number(value)} × {maxCode} = <b>{number(scaled)}</b>
        </div>
        <div>
          舍入　{number(scaled)} → <b>{number(rounded)}</b>
          {clipped
            ? "，再截到 " + number(code)
            : isTie
              ? "，半格取较大的编号"
              : ""}
        </div>
        <div>
          读回　{number(code)} ÷ {maxCode} ≈ <b>{number(restored)}</b>
        </div>
        <div>
          偏差　{number(restored)} − ({number(value)}) ≈ <b>{number(error)}</b>
        </div>
      </div>
      <div className="quant-comparison" role="status">
        <b>只看 {number(value)} 的绝对误差</b>
        <span>
          对照 {referenceBits} bit　{number(Math.abs(referenceError))}
        </span>
        <span>
          当前 {bits} bit　{number(Math.abs(error))}
        </span>
        {bits !== referenceBits && (
          <strong>
            {Math.abs(change) < 1e-10
              ? "这个数的误差没有改变。"
              : (change > 0 ? "误差增加约 " : "误差减少约 ") +
                number(Math.abs(change)) +
                "。"}
          </strong>
        )}
      </div>
      <p>
        {clipped
          ? "上限固定为 1。即使换成 8 bit，原数 1.8 仍会被截到 1。扩大范围可以减少截断，同样位数下每一格也会变宽。"
          : error === 0
            ? "原数正好落在刻度上。蓝点与橙色标记对齐，这个数可以精确还原。"
            : isTie
              ? "两边离原数一样远。本例在正中间时取数轴右侧的编号。换一种舍入规则，读回值可能不同。"
              : code === 0
                ? "这个数离 0 最近，读回变成 0。再增加位数，观察它什么时候能和零区分开。"
                : "橙色标记落在蓝点的" +
                  (error > 0 ? "右边，读回值偏大。" : "左边，读回值偏小。") +
                  "绝对误差约为 " +
                  number(Math.abs(error)) +
                  "。"}
      </p>
    </div>
  );
}
