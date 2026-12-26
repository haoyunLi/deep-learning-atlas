import { readExample, writeExample } from "../lib/exampleSession";
import { useLayoutEffect, useState } from "react";
import "./assignment-risk.css";

const scenarios = ["尽量分开", "相互独立", "尽量同去 A"];
const valid = (p: number) =>
  Number.isInteger(p) && p >= 5 && p <= 95 && p % 5 === 0;
const fmt = (n: number) => Number(n.toFixed(4));
export function assignmentRisk(share: number, scenario: number) {
  if (!valid(share) || !Number.isInteger(scenario) || !scenarios[scenario])
    throw new RangeError("Unknown probability or coupling");
  const p = share / 100,
    q = 0.25;
  const lower = Math.max(0, p + q - 1),
    upper = Math.min(p, q);
  const joint = [lower, p * q, upper][scenario];
  const weights = [joint, p - joint, q - joint, 1 - p - q + joint].map(fmt);
  const counts = [16, 10, 6, 0];
  const mean = 10 * p + 6 * q;
  const variance = weights.reduce(
    (s, w, i) => s + w * (counts[i] - mean) ** 2,
    0,
  );
  return { weights, counts, lower, upper, mean, variance };
}
export default function AssignmentRisk({
  initial,
  incoming,
}: {
  initial: number;
  incoming: boolean;
}) {
  const [trial, setTrial] = useState(() => {
    const previous = readExample("assignment", initial, incoming);
    if (
      valid(previous?.share) &&
      Number.isInteger(previous.mode) &&
      scenarios[previous.mode]
    )
      return {
        share: Number(previous.share),
        mode: Number(previous.mode),
        work: previous.work === true,
        guide: previous.guide === true,
      };
    return {
      share: valid(initial) ? initial : 80,
      mode: 1,
      work: false,
      guide: false,
    };
  });
  useLayoutEffect(() => {
    writeExample("assignment", { initial, ...trial });
  }, [initial, trial]);
  const { share, mode } = trial;
  const { weights, counts, mean, variance, lower, upper } = assignmentRisk(
    share,
    mode,
  );
  return (
    <section className="assignment-risk" aria-label="两个 bin 的联合归属">
      <p>
        两个 bin 各含 10、6 个 G 计数。假设每个 bin 整体归给 A 或 B，第二个归 A
        的概率固定为 25%。先预测，改变两次归属之间的关系，会不会改变 A
        的平均计数？
      </p>
      <label>
        Bin 1 归 A 的概率 <output>{share}%</output>
        <input
          type="range"
          min="5"
          max="95"
          step="5"
          value={share}
          onChange={(e) =>
            setTrial({ ...trial, share: Number(e.target.value) })
          }
        />
      </label>
      <div
        role="group"
        aria-label="两次归属之间的关系"
        className="risk-choices"
      >
        {scenarios.map((item, i) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === i}
            onClick={() => setTrial({ ...trial, mode: i })}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="risk-pair" role="status">
        <div>
          平均计数 E[A]<strong>{fmt(mean)}</strong>
        </div>
        <div>
          P(A ≥ 12)<strong>{fmt(weights[0] * 100)}%</strong>
        </div>
      </div>
      <figure>
        <figcaption>
          按 Bin 1、Bin 2 的顺序读。AB 表示 10 个计数给 A，6 个给 B。
        </figcaption>
        <div className="risk-row">
          <b>去向</b>
          <span>A 计数</span>
          <span>概率 0–100%</span>
          <span>概率</span>
        </div>
        {weights.map((w, i) => (
          <div className="risk-row" key={i}>
            <b>{["AA", "AB", "BA", "BB"][i]}</b>
            <span>{counts[i]}</span>
            <div aria-hidden="true">
              <i style={{ width: w * 100 + "%" }} />
            </div>
            <span>{fmt(w * 100)}%</span>
          </div>
        ))}
      </figure>
      <p className="risk-note">
        只有 AA 能让 A 拿到至少 12 个计数。固定两项 marginal
        probability，平均值仍是 10 × {share / 100} + 6 × 0.25 = {fmt(mean)}
        。换一种联合分布，超过阈值的概率可从 {fmt(100 * lower)}% 变到{" "}
        {fmt(100 * upper)}%。
      </p>
      <details
        open={trial.work}
        onToggle={(e) => {
          const work = e.currentTarget.open;
          setTrial((t) => (t.work === work ? t : { ...t, work }));
        }}
      >
        <summary>手算四种去向和方差</summary>
        <ol>
          <li>
            令 p = {share / 100}，q = 0.25，t = P(AA)。独立时 t = p × q ={" "}
            {fmt(share / 400)}。
          </li>
          <li>
            从 p 和 q 各减去一次 AA 的概率 t。AB = p − t = {weights[1]}，BA = q
            − t = {weights[2]}。剩下 BB = 1 − p − q + t = {weights[3]}。
          </li>
          <li>
            四项都不能小于 0，因此 max(0, p + q − 1) ≤ t ≤ min(p,
            q)。两个极端按钮取这段区间的端点。
          </li>
          <li>
            Var(A) = Σ P(去向) × (A 计数 − {fmt(mean)})² = {fmt(variance)}
            。均值相同也能有不同的波动。
          </li>
        </ol>
      </details>
      <details
        open={trial.guide}
        onToggle={(e) => {
          const guide = e.currentTarget.open;
          setTrial((t) => (t.guide === guide ? t : { ...t, guide }));
        }}
      >
        <summary>怎样选模型，怎么查错？</summary>
        <p>
          只要加权汇总时，用每个 bin 的 marginal 就能算出期望。若要估计两个 bin
          同时归 A、触发阈值或共用边界的风险，就要说明 joint
          model。先核对四项非负、总和为 1，再从表里加回两个 marginal。
        </p>
        <p>
          这是合成模型。阈值 12 仅用于读图。示例假定 bin 不拆分且没有
          background。真实 bin 可能混合来源。未经校准的 softmax
          权重不能直接解释为归属正确率。若只知道两项概率，可以报告范围，并说明采用独立假设的理由。
        </p>
        <a href="#/lesson/structured-assignment-inference?section=mechanics">
          再看容量约束怎样改变 marginal →
        </a>
      </details>
      <div className="risk-footer">
        <button
          type="button"
          onClick={() => setTrial({ ...trial, share: 80, mode: 1 })}
        >
          恢复例题
        </button>
        <a
          href={
            "https://haoyunli.github.io/intro-to-bio-for-computational-biology/textbook.html?focus=bin-counts&bin=" +
            share +
            "#sc09"
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          用 {share}% 回到 Bio/CS，比较 Hard 和 Soft ↗
        </a>
      </div>
    </section>
  );
}
