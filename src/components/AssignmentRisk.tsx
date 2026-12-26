import { readExample, writeExample } from "../lib/exampleSession";
import { useLayoutEffect, useState } from "react";
import "./assignment-risk.css";

const scenarios = ["尽量分开", "相互独立", "尽量同去 A"];
const thresholds = [6, 10, 12];
const outcomes = ["AA", "AB", "BA", "BB"];
const valid = (p: number) =>
  Number.isInteger(p) && p >= 5 && p <= 95 && p % 5 === 0;
const fmt = (n: number) => Number(n.toFixed(4));
export function assignmentRisk(
  share: number,
  scenario: number,
  threshold = 12,
) {
  if (!valid(share) || !Number.isInteger(scenario) || !scenarios[scenario])
    throw new RangeError("Unknown probability or coupling");
  if (!thresholds.includes(threshold))
    throw new RangeError("Unknown threshold");
  const p = share / 100,
    q = 0.25;
  const lower = Math.max(0, p + q - 1),
    upper = Math.min(p, q);
  const couplings = [lower, p * q, upper].map((t) =>
    [t, p - t, q - t, 1 - p - q + t].map(fmt),
  );
  const weights = couplings[scenario];
  const counts = [16, 10, 6, 0];
  const included = counts.map((n) => n >= threshold);
  const chances = couplings.map((row) =>
    fmt(row.reduce((sum, w, i) => sum + (included[i] ? w : 0), 0)),
  );
  const mean = 10 * p + 6 * q;
  const variance = weights.reduce(
    (s, w, i) => s + w * (counts[i] - mean) ** 2,
    0,
  );
  return { weights, counts, lower, upper, mean, variance, included, chances };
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
        threshold: thresholds.includes(previous.threshold)
          ? Number(previous.threshold)
          : 12,
        work: previous.work === true,
        guide: previous.guide === true,
      };
    return {
      share: valid(initial) ? initial : 80,
      mode: 1,
      threshold: 12,
      work: false,
      guide: false,
    };
  });
  useLayoutEffect(() => {
    writeExample("assignment", { initial, ...trial });
  }, [initial, trial]);
  const { share, mode, threshold } = trial;
  const { weights, counts, mean, variance, included, chances } = assignmentRisk(
    share,
    mode,
    threshold,
  );
  const terms = outcomes.filter((_, i) => included[i]);
  const sum = weights
    .filter((_, i) => included[i])
    .map((w) => fmt(w * 100) + "%");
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
      <div className="risk-cutoffs">
        <span>计数阈值</span>
        <div role="group" aria-label="A 至少拿到多少个计数">
          {thresholds.map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={n === threshold}
              onClick={() => setTrial({ ...trial, threshold: n })}
            >
              ≥ {n}
            </button>
          ))}
        </div>
      </div>
      <div
        role="group"
        aria-label={`不同归属关系下 A 至少拿到 ${threshold} 个计数的概率`}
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
            <span>{fmt(chances[i] * 100)}%</span>
          </button>
        ))}
      </div>
      <div className="risk-pair" role="status">
        <div>
          平均计数 E[A]<strong>{fmt(mean)}</strong>
        </div>
        <div>
          P(A ≥ {threshold})<strong>{fmt(chances[mode] * 100)}%</strong>
        </div>
      </div>
      <figure>
        <figcaption>
          按 Bin 1、Bin 2 的顺序读。AB 表示 10 个计数给 A，6 个给
          B。下划线标出达到阈值的行。
        </figcaption>
        <div className="risk-row">
          <b>去向</b>
          <span>A 计数</span>
          <span>概率 0–100%</span>
          <span>概率</span>
        </div>
        {weights.map((w, i) => (
          <div className="risk-row" key={i} data-included={included[i]}>
            <b>{outcomes[i]}</b>
            <span>{counts[i]}</span>
            <div aria-hidden="true">
              <i style={{ width: w * 100 + "%" }} />
            </div>
            <span>{fmt(w * 100)}%</span>
          </div>
        ))}
      </figure>
      <p className="risk-note">
        <strong>
          {terms.join(" + ")} 对应 {sum.join(" + ")}
          {sum.length > 1 && ` = ${fmt(chances[mode] * 100)}%`}
        </strong>
        {threshold === 6
          ? "任一 bin 归 A 就够。两次越常同时归 A，重叠就越多，至少拿到一个的概率反而越小。"
          : threshold === 10
            ? "只看 Bin 1。它单独就够 10 个计数，Bin 2 单独只有 6 个。两次归属的关系不影响这个概率。"
            : "两个 bin 都归 A 才够。两次越常同时归 A，达到阈值的概率越大。"}
        固定两个 marginal，平均计数始终是 10 × {share / 100} + 6 × 0.25 ={" "}
        {fmt(mean)}。
      </p>
      <details open={trial.work}>
        <summary
          onClick={(e) => {
            // Native toggle is queued and can arrive after an immediate reload.
            e.preventDefault();
            setTrial((t) => ({ ...t, work: !t.work }));
          }}
        >
          手算四种去向和方差
        </summary>
        <ol>
          <li>
            令 p = {share / 100}，q = 0.25，t = P(AA)。当前选「{scenarios[mode]}
            」，t = {["max(0, p + q − 1)", "p × q", "min(p, q)"][mode]} ={" "}
            {weights[0]}。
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
            P(A ≥ {threshold}) ={" "}
            {threshold === 6 ? "p + q − t" : threshold === 10 ? "p" : "t"} ={" "}
            {chances[mode]}。
            {threshold === 10
              ? "t 在相加时抵消。"
              : `只知道 p、q 时，可能范围为 ${fmt(Math.min(...chances) * 100)}%–${fmt(Math.max(...chances) * 100)}%。`}
          </li>
          <li>
            Var(A) = Σ P(去向) × (A 计数 − {fmt(mean)})² = {fmt(variance)}
            。均值相同也能有不同的波动。
          </li>
        </ol>
      </details>
      <details open={trial.guide}>
        <summary
          onClick={(e) => {
            e.preventDefault();
            setTrial((t) => ({ ...t, guide: !t.guide }));
          }}
        >
          怎样选模型，怎么查错？
        </summary>
        <p>
          只要加权汇总时，用每个 bin 的 marginal 就能算出期望。若要估计两个 bin
          同时归 A、触发阈值或共用边界的风险，就要说明 joint
          model。先核对四项非负、总和为 1，再从表里加回两个 marginal。
        </p>
        <p>
          这是合成模型。三个阈值仅用于读图。示例假定 bin 不拆分且没有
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
          onClick={() =>
            setTrial({ ...trial, share: 80, mode: 1, threshold: 12 })
          }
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
