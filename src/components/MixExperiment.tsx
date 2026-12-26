import { readExample, writeExample } from "../lib/exampleSession";
import { useLayoutEffect, useRef, useState } from "react";
import "./mix-experiment.css";

export function comparison(first: number, second: number) {
  const count = (p: number, high: number, low: number) =>
    (p * 10 * high) / 100 + ((100 - p) * 10 * low) / 100;
  const a = count(first, 80, 40),
    b = count(second, 90, 50),
    adjusted = count(first, 90, 50);
  return { a, b, adjusted, delta: (b - a) / 10 };
}
const signed = (v: number) => (v > 0 ? "+" : "") + v;
const choices = ["B 更高", "一样", "B 更低"];
const valid = (n: number) =>
  n >= 5 && n <= 95 && Number.isInteger(n) && n % 5 === 0;
function readTrial(initial: number, incoming: boolean) {
  const saved = readExample("mixTrial", initial, incoming);
  if (valid(saved?.share)) {
    const guess = saved.guess;
    return {
      share: saved.share as number,
      open: saved.open === true,
      guess:
        guess && choices.includes(guess.choice) && valid(guess.at)
          ? { choice: String(guess.choice), at: Number(guess.at) }
          : null,
    };
  }
  return { share: initial, guess: null, open: false };
}
function Stratum({
  name,
  share,
  rate,
  high,
  low,
}: {
  name: string;
  share: number;
  rate: number;
  high: number;
  low: number;
}) {
  return (
    <div className="mix-row">
      <div>
        <b>{name}</b>
        <strong>{rate / 10}%</strong>
      </div>
      <div className="mix-track" aria-hidden="true">
        <span style={{ width: (share * high) / 100 + "%" }} />
        <span style={{ width: ((100 - share) * low) / 100 + "%" }} />
      </div>
      <small>
        简单 {(share * high) / 10} + 困难 {((100 - share) * low) / 10} = {rate}{" "}
        / 1,000
      </small>
    </div>
  );
}

export default function MixExperiment({
  initialB = 20,
  incoming = false,
}: {
  initialB?: number;
  incoming?: boolean;
}) {
  const [initial] = useState(() => readTrial(initialB, incoming));
  const [open, setOpen] = useState(initial.open);
  const [share, setShare] = useState(initial.share);
  const [guess, setGuess] = useState(initial.guess);
  const result = useRef<HTMLParagraphElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const focusOnChange = useRef(false);
  useLayoutEffect(() => {
    if (!focusOnChange.current) return;
    focusOnChange.current = false;
    if (guess) result.current?.focus({ preventScroll: true });
    else first.current?.focus();
  }, [guess]);
  useLayoutEffect(() => {
    writeExample("mixTrial", { initial: initialB, share, guess, open });
  }, [share, guess, initialB, open]);
  const { a, b, adjusted, delta } = comparison(80, share);
  const correct = delta === 0 ? "一样" : delta < 0 ? "B 更低" : "B 更高";
  const example =
    "https://haoyunli.github.io/intro-to-bio-for-computational-biology/textbook.html?focus=composition&mix=" +
    share +
    "#r03";
  return (
    <section
      className="mix-experiment"
      id="composition"
      aria-labelledby="mix-head"
    >
      <h2 id="mix-head">两类任务都进步了，总分也会涨吗？</h2>
      <p>
        两批合成测试各有 1,000 题。模型 A 在简单题、困难题上分别答对 80% 和
        40%，B 分别答对 90% 和 50%。A 的简单题占 80%。
      </p>
      <label>
        模型 B 的简单题占比 <output>{share}%</output>
        <input
          type="range"
          min={5}
          max={95}
          step={5}
          value={share}
          onChange={(e) => setShare(Number(e.target.value))}
        />
      </label>
      <div className="mix-actions">
        <button type="button" onClick={() => setShare(20)}>
          反转案例
        </button>
        <button type="button" onClick={() => setShare(80)}>
          相同题型比例
        </button>
      </div>
      {!guess ? (
        <fieldset>
          <legend>先猜 B 的整体正确率</legend>
          <div className="mix-actions">
            {choices.map((v, i) => (
              <button
                type="button"
                key={v}
                ref={i === 0 ? first : undefined}
                onClick={() => {
                  focusOnChange.current = true;
                  setGuess({ choice: v, at: share });
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <>
          <p role="status" ref={result} tabIndex={-1}>
            {guess.at}% 时你选了「{guess.choice}」。
            {share === guess.at
              ? correct === guess.choice
                ? "猜对了。"
                : "再看看两类题各有多少。"
              : "现在" + (correct === "一样" ? "两者相同" : correct) + "。"}
            B − A = {signed(delta)} 个百分点。
          </p>
          <div className="mix-key">
            <b>简单题答对</b>
            <b>困难题答对</b>灰色为答错
          </div>
          <Stratum name="模型 A" share={80} high={80} low={40} rate={a} />
          <Stratum name="模型 B" share={share} high={90} low={50} rate={b} />
          <p className="mix-message">
            {delta < 0
              ? "出现 Simpson’s paradox。B 在每组都高 10 个百分点，但它遇到的困难题更多。"
              : delta === 0
                ? "总分打平。多出的困难题恰好抵消了组内的提升。"
                : "B 的总体正确率也更高。把简单题比例调到 55% 以下，再看方向。"}
          </p>
          <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
            <summary>按 A 的题型比例重算 B</summary>
            <p>
              B 的简单题改为 800 道，困难题改为 200 道。800 × 0.90 + 200 × 0.50
              = {adjusted}，即 {adjusted / 10}%。对照 A 的 {a / 10}%，提高 10
              个百分点。
            </p>
            <p>
              比较两个模型时，优先让它们做同一套题。只有分组统计时，先选定共同的目标分布，再按相同权重汇总。这里假设组内正确率可迁移，换了题库就要重新检查。
            </p>
          </details>
          <button
            type="button"
            onClick={() => {
              focusOnChange.current = true;
              setOpen(false);
              setGuess(null);
            }}
          >
            收起结果，再猜一次
          </button>
        </>
      )}
      <footer>
        <a href={example} target="_blank" rel="noopener noreferrer">
          沿用 {share}% 的比例，换成细胞构成试一次 ↗
        </a>
        <a
          href="https://plato.stanford.edu/entries/paradox-simpson/"
          target="_blank"
          rel="noopener noreferrer"
        >
          原理 · Simpson’s Paradox ↗
        </a>
      </footer>
    </section>
  );
}
