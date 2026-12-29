import { displayNumber as fmt } from "./CompleteLabChart";

const choices = [1, 2, 4];
export const readAccumulation = (value?: number) =>
  value !== undefined && choices.includes(value) ? value : 4;

// Use the very same schedule as the walkthrough. The batch count changes
// only the number of reads per update, not the averaged gradient.
export function scheduleReading(
  rates: number[],
  t: number,
  accumulation: number,
) {
  const prior = rates
    .slice(1, Math.max(1, t))
    .reduce((total, eta) => total + eta, 0);
  const clean = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);
  const before = clean(3 - 6 * prior);
  const after = clean(before - 6 * rates[t]);
  return {
    t,
    rates,
    accumulation,
    batches: t * accumulation,
    before,
    after,
    isolated: 3 - 6 * rates[t],
  };
}

export default function UpdateTimeline({
  reading: { t, rates, before, after, isolated, batches, accumulation },
  reference,
  open,
  onOpen,
  onPick,
  onCount,
}: {
  reading: ReturnType<typeof scheduleReading>;
  reference: number;
  open: boolean;
  onOpen: (value: boolean) => void;
  onPick: (index: number) => void;
  onCount: (value: number) => void;
}) {
  const change = 6 * rates[t];
  return (
    <div className="lr-timeline">
      <div className="lr-head">
        <strong>学习率 η = {fmt(rates[t])}</strong>
        <span>对照 t = {reference}</span>
      </div>
      <div className="lr-scale">
        <div aria-hidden="true">
          <span>0.1</span>
          <span>0.05</span>
          <span>0</span>
        </div>
        <div role="group" aria-label="点选第几次更新">
          {rates.map((r, i) => (
            <button
              type="button"
              key={i}
              aria-label={
                (i === 0 ? "起点" : "第 " + i + " 次更新") +
                "，学习率 " +
                fmt(r) +
                (i === reference ? "，对照" : "")
              }
              aria-pressed={t === i}
              data-reference={i === reference}
              onClick={() => onPick(i)}
            >
              <span style={{ height: r * 1000 + "%" }} />
              <b>{i}</b>
            </button>
          ))}
        </div>
      </div>
      <div className="lr-key">点选更新位置。深蓝是当前，橙圈是对照。</div>
      <div className="lr-results" role="status">
        <div>
          单步后的 θ <b>{fmt(isolated)}</b>
        </div>
        <div>
          连续更新后的 θ <b>{fmt(after)}</b>
        </div>
      </div>
      <details open={open} onToggle={(e) => onOpen(e.currentTarget.open)}>
        <summary>展开连续计算，数一数读了多少批数据</summary>
        <p>
          两边使用相同的学习率日程，假定梯度始终是 6。单步试算把 θ 放回
          3，连续计算接着上次的 θ 往下走。
        </p>
        <p>
          {t === 0 ? (
            "还没走第一步，两边都从 θ = 3 开始。"
          ) : (
            <>
              第 {t} 次的改变量约为 {fmt(-change)}。<br />
              单步试算　3 − {fmt(change)} ≈ {fmt(isolated)}
              <br />
              连续计算　{fmt(before)} − {fmt(change)} ≈ {fmt(after)}
            </>
          )}
        </p>
        <strong>每次更新前，累积几个小批次？</strong>
        <div
          className="lr-count"
          role="group"
          aria-label="每次更新累积的小批次数"
        >
          {choices.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={accumulation === n}
              onClick={() => onCount(n)}
            >
              {n} 批
            </button>
          ))}
        </div>
        <p role="status">
          每 {accumulation} 批取一次平均梯度。已完成 {t} 次更新，共读了{" "}
          <b>
            {t} × {accumulation} = {batches} 批
          </b>
          。走完日程需要 {10 * accumulation} 批。
          {accumulation === 1
            ? "现在每读一批就更新一次。"
            : "每读一批就推进调度器会让日程快 " + accumulation + " 倍走完。"}
        </p>
        <p>
          这里固定更新次数，假设没有跳步。真实训练里换了批数，平均梯度也可能改变。
        </p>
      </details>
    </div>
  );
}
