import type { LabCalculation } from "../data/completeLabs/types";
import type { LabSession } from "../lib/labSession";

type Preview = NonNullable<LabSession["scorePreview"]>;
export const defaultScore: Preview = { selected: 1, padding: 0, open: false };
const tokens = ["是", "晴天", "。"];
const number = (n: number) => n.toFixed(5);

export function summarizeScore(
  data: NonNullable<LabCalculation["scoring"]>,
  preview: Preview,
) {
  const total = data.losses.reduce((a, b) => a + b, 0);
  return {
    ...data,
    ...preview,
    total,
    wrongPpl: Math.exp(total / (data.losses.length + preview.padding)),
  };
}

export default function TokenLikelihood({
  reading,
  onChange,
}: {
  reading: ReturnType<typeof summarizeScore>;
  onChange: (change: Partial<Preview>) => void;
}) {
  const {
    probabilities,
    losses,
    joint,
    perplexity,
    selected,
    padding,
    open,
    wrongPpl,
    total,
  } = reading;
  const prefix = "今天的天气" + tokens.slice(0, selected).join("");
  const partial = losses.slice(0, selected + 1).reduce((a, b) => a + b, 0);
  return (
    <div className="ppl-trace">
      <strong>点一个 Token，看模型当时读到了哪里</strong>
      <div className="ppl-context" role="status">
        已知「{prefix}」 → 预测「{tokens[selected]}」
      </div>
      <div
        className="ppl-tokens"
        role="group"
        aria-label="选择要检查的目标 Token"
      >
        {tokens.map((token, i) => (
          <button
            key={token}
            type="button"
            aria-pressed={selected === i}
            onClick={() => onChange({ selected: i })}
          >
            <strong>
              {i + 1} · {token}
            </strong>
            <span>概率 {probabilities[i].toFixed(2)}</span>
            <i aria-hidden="true">
              <i style={{ width: probabilities[i] * 100 + "%" }} />
            </i>
            <span>损失 {losses[i].toFixed(2)}</span>
            <i aria-hidden="true">
              <i style={{ width: (losses[i] / 3) * 100 + "%" }} />
            </i>
          </button>
        ))}
      </div>
      <small>
        蓝条是概率（0 到 1），棕条是损失（0 到 3 nats）。概率越低，损失越大。用负的自然对数 −ln 把每步概率转换成可相加的损失。
      </small>
      <div className="ppl-loss" role="status">
        <span>
          第 {selected + 1} 步的损失 = −ln(
          <b>{number(probabilities[selected])}</b>) ≈{" "}
          <b>{number(losses[selected])}</b>
        </span>
        <span>
          截至第 {selected + 1} 步，累计损失 ≈ <b>{number(partial)}</b>
        </span>
      </div>
      <div className="ppl-summary" role="status">
        <span>
          三步概率相乘<b>{number(joint)}</b>
        </span>
        <span>
          取立方根<b>{number(Math.cbrt(joint))}</b>
        </span>
        <span>
          取倒数得 PPL<b>{number(perplexity)}</b>
        </span>
      </div>
      <p>
        假如每步概率都是 {number(Math.cbrt(joint))}，连乘三次就约等于 {number(joint)}。
        这个等效的每步概率叫几何平均。切换词元只改变观察位置，PPL 始终用这三步计算。
      </p>
      <details
        open={open}
        onToggle={(e) => {
          const next = e.currentTarget.open;
          if (next !== open) onChange({ open: next });
        }}
      >
        <summary>排错练习 · 句末补空位，PPL 会下降吗？</summary>
        <p>
          为了让一个批次里的句子一样长，常用 Padding
          补齐短句。这里的空位都没有预测任务，损失总和仍是 {number(total)}。
        </p>
        <div
          className="ppl-padding"
          role="group"
          aria-label="增加不计分的填充位置"
        >
          {[0, 1, 3].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={padding === n}
              onClick={() => onChange({ padding: n })}
            >
              补 {n} 位
            </button>
          ))}
        </div>
        <div className="ppl-mask" role="status">
          <span>
            只计目标<b>{number(perplexity)}</b>exp(总损失 ÷ 3)
          </span>
          <span>
            把空位也算进分母<b>{number(wrongPpl)}</b>exp(总损失 ÷ {3 + padding})
          </span>
        </div>
        <p>
          {padding
            ? "第二个数变小了，但模型没变。分母里多算了 " +
              padding +
              " 个空位。检查 Loss Mask，求和与计数必须使用同一批有效目标。"
            : "现在两种算法用的分母都是 3。试试补 3 位，找出哪种算法会让分数虚假变好。"}
        </p>
      </details>
    </div>
  );
}
