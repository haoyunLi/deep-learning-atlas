import type { LabDefinition, LabProps } from "./types";
import { LabCanvas, VizArrow, VizNode, VizText } from "./LabCanvas";

const ink = "#183c38";
const muted = "#647b75";
const teal = "#218776";
const orange = "#d18743";
const blue = "#638fc3";
const purple = "#9974ad";
const colors = [teal, orange, blue, purple];
const f = (n: number, digits = 2) => n.toFixed(digits);
const path = (points: [number, number][]) =>
  points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
const samples = (
  fn: (x: number) => [number, number],
  min: number,
  max: number,
  n = 100,
) => Array.from({ length: n + 1 }, (_, i) => fn(min + ((max - min) * i) / n));
const transition = { transition: "all 450ms ease" };

function PlotFrame({
  x = 55,
  y = 65,
  width = 420,
  height = 225,
  xlabel = "x",
  ylabel = "y",
}: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  xlabel?: string;
  ylabel?: string;
}) {
  return (
    <g>
      <path
        d={`M${x},${y}V${y + height}H${x + width}`}
        fill="none"
        stroke="#b7c8c1"
        strokeWidth="1.5"
      />
      {[1, 2, 3].map((i) => (
        <line
          key={i}
          x1={x}
          y1={y + (height * i) / 4}
          x2={x + width}
          y2={y + (height * i) / 4}
          stroke="#e1e9e4"
          strokeDasharray="3 5"
        />
      ))}
      <VizText x={x + width} y={y + height + 22} size={12} anchor="end">
        {xlabel}
      </VizText>
      <VizText x={x} y={y - 13} size={12}>
        {ylabel}
      </VizText>
    </g>
  );
}
function Metric({
  x = 510,
  y,
  label,
  value,
  color = teal,
}: {
  x?: number;
  y: number;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <g>
      <VizText x={x} y={y} size={12} fill={muted}>
        {label}
      </VizText>
      <VizText x={x} y={y + 26} size={22} weight={700} fill={color}>
        {value}
      </VizText>
    </g>
  );
}

export const toySigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export const toyGradientDescent = (eta: number, count = 4) =>
  Array.from({ length: count }, (_, i) => 2.4 * (1 - eta) ** i);
export function toyNetwork(weight: number) {
  const z1 = weight - 0.5;
  const h1 = Math.max(0, z1);
  const h2 = 0.5;
  return { z1, h1, h2, output: 0.8 * h1 - 0.4 * h2 };
}

function NetworkLab({ step, value }: LabProps) {
  const { z1, h1, h2, output } = toyNetwork(value);
  return (
    <LabCanvas
      label={`MLP 前向传播，w = ${f(value)}，ReLU 输出 ${f(h1)}，预测 ${f(output)}`}
    >
      <VizText x={34} y={32} size={15} weight={700}>
        一个可手算的 2 → 2 → 1 网络
      </VizText>
      <VizText x={75} y={72} size={12}>
        Inputs
      </VizText>
      <VizText x={254} y={72} size={12}>
        Affine
      </VizText>
      <VizText x={427} y={72} size={12}>
        ReLU
      </VizText>
      <VizText x={604} y={72} size={12}>
        Output
      </VizText>
      {[124, 234].flatMap((y, i) =>
        [124, 234].map((z, j) => (
          <VizArrow
            key={`${i}-${j}`}
            x1={144}
            y1={y}
            x2={219}
            y2={z}
            active={step === 1}
            color={i === j ? teal : orange}
          />
        )),
      )}
      <VizNode x={35} y={95} width={109} label="x₁ = 1.0" active={step === 0} />
      <VizNode
        x={35}
        y={205}
        width={109}
        label="x₂ = 0.5"
        active={step === 0}
      />
      <VizNode
        x={220}
        y={95}
        width={125}
        label={`z₁ = ${f(z1)}`}
        sublabel={`w × 1 − 0.5`}
        active={step === 1}
      />
      <VizNode
        x={220}
        y={205}
        width={125}
        label="z₂ = 0.50"
        sublabel="−0.5 × 1 + 2 × 0.5"
        active={step === 1}
      />
      <VizArrow x1={345} y1={124} x2={389} y2={124} active={step === 2} />
      <VizArrow x1={345} y1={234} x2={389} y2={234} active={step === 2} />
      <VizNode
        x={390}
        y={95}
        width={109}
        label={`h₁ = ${f(h1)}`}
        sublabel={z1 <= 0 ? "负值被截断" : "保留正值"}
        active={step === 2}
      />
      <VizNode
        x={390}
        y={205}
        width={109}
        label={`h₂ = ${f(h2)}`}
        sublabel="max(0, z₂)"
        active={step === 2}
      />
      <VizArrow x1={499} y1={124} x2={569} y2={179} active={step === 3} />
      <VizArrow
        x1={499}
        y1={234}
        x2={569}
        y2={179}
        active={step === 3}
        color={orange}
      />
      <VizText x={535} y={126} size={12}>
        × 0.8
      </VizText>
      <VizText x={535} y={250} size={12}>
        × −0.4
      </VizText>
      <VizNode
        x={570}
        y={150}
        width={119}
        label={`ŷ = ${f(output)}`}
        sublabel="0.8h₁ − 0.4h₂"
        active={step === 3}
      />
      <VizText
        x={35}
        y={313}
        size={14}
        fill={teal}
      >{`可调参数 w = ${f(value)}；w ≤ 0.5 时，这条 ReLU 路径输出为 0。`}</VizText>
      <VizText x={35} y={338} size={12}>
        Forward pass：每次拖动重新计算数值；这里没有运行模型训练。
      </VizText>
    </LabCanvas>
  );
}

const huber = (r: number) =>
  Math.abs(r) <= 1 ? 0.5 * r * r : Math.abs(r) - 0.5;
function LossLab({ step, value }: LabProps) {
  const px = (r: number) => 55 + ((r + 3) / 6) * 420;
  const py = (l: number) => 290 - (l / 9) * 225;
  const activeColor = step < 2 ? teal : orange;
  return (
    <LabCanvas
      label={`残差 ${f(value)}，MSE ${f(value * value)}，Huber ${f(huber(value))}`}
    >
      <PlotFrame xlabel="residual r = ŷ − y" ylabel="单样本 loss" />
      <path
        d={path(samples((r) => [px(r), py(r * r)], -3, 3))}
        stroke={teal}
        strokeWidth={step === 1 ? 5 : 3}
        opacity={step === 2 ? 0.35 : 1}
        fill="none"
      />
      <path
        d={path(samples((r) => [px(r), py(huber(r))], -3, 3))}
        stroke={orange}
        strokeWidth={step === 2 ? 5 : 3}
        opacity={step === 1 ? 0.35 : 1}
        fill="none"
      />
      <line
        x1={px(value)}
        y1={65}
        x2={px(value)}
        y2={290}
        stroke={activeColor}
        strokeDasharray="4 4"
      />
      <circle
        cx={px(value)}
        cy={py(value * value)}
        r={7}
        fill={teal}
        style={transition}
      />
      <circle
        cx={px(value)}
        cy={py(huber(value))}
        r={7}
        fill={orange}
        style={transition}
      />
      {[-3, 0, 3].map((r) => (
        <VizText
          key={r}
          x={px(r)}
          y={282}
          size={11}
          anchor={r === -3 ? "start" : r === 3 ? "end" : "middle"}
        >
          {r}
        </VizText>
      ))}
      <Metric y={72} label="Residual 残差" value={f(value)} />
      <Metric
        y={137}
        label="MSE = r² / gradient = 2r"
        value={`${f(value * value)} / ${f(2 * value)}`}
      />
      <Metric
        y={202}
        label="Huber δ=1 / gradient"
        value={`${f(huber(value))} / ${f(Math.max(-1, Math.min(1, value)))}`}
        color={orange}
      />
      <VizText x={55} y={340} size={13}>
        {step === 3
          ? "大残差时 Huber 梯度封顶为 ±1；MSE 梯度随误差继续增大。"
          : "绿：MSE；橙：Huber。两条曲线采用各自标准定义，数值尺度不同。"}
      </VizText>
    </LabCanvas>
  );
}

export function toyBackprop(weight: number) {
  const output = 2 * weight;
  const residual = output - 3;
  return {
    output,
    residual,
    loss: 0.5 * residual ** 2,
    gradient: 2 * residual,
    updated: weight - 0.1 * 2 * residual,
  };
}
function BackpropLab({ step, value }: LabProps) {
  const n = toyBackprop(value);
  return (
    <LabCanvas
      label={`权重 ${f(value)}，梯度 ${f(n.gradient)}，更新后权重 ${f(n.updated)}`}
    >
      <VizText x={36} y={35} size={15} weight={700}>
        x = 2，target y = 3，L = ½(z − 3)²
      </VizText>
      <VizNode
        x={36}
        y={92}
        width={135}
        label={`w = ${f(value)}`}
        sublabel="可学习 parameter"
        active={step === 3}
      />
      <VizArrow x1={172} y1={121} x2={247} y2={121} active={step === 0} />
      <VizText x={209} y={87} size={13} anchor="middle">
        × x
      </VizText>
      <VizNode
        x={248}
        y={92}
        width={135}
        label={`z = ${f(n.output)}`}
        sublabel="z = w × 2"
        active={step === 0}
      />
      <VizArrow x1={384} y1={121} x2={479} y2={121} active={step === 0} />
      <VizNode
        x={480}
        y={92}
        width={195}
        label={`L = ${f(n.loss)}`}
        sublabel={`½ × (${f(n.residual)})²`}
        active={step === 0}
      />
      <VizArrow
        x1={574}
        y1={159}
        x2={574}
        y2={205}
        active={step >= 1}
        color={orange}
      />
      <VizNode
        x={480}
        y={212}
        width={195}
        label={`∂L/∂z = ${f(n.residual)}`}
        sublabel="上游梯度 = z − 3"
        active={step === 1}
        color={orange}
      />
      <VizArrow
        x1={480}
        y1={241}
        x2={385}
        y2={241}
        active={step === 2}
        color={orange}
      />
      <VizNode
        x={248}
        y={212}
        width={135}
        label="∂z/∂w = 2"
        sublabel="局部导数 = x"
        active={step === 2}
        color={orange}
      />
      <VizArrow
        x1={248}
        y1={241}
        x2={172}
        y2={241}
        active={step === 2}
        color={orange}
      />
      <VizNode
        x={36}
        y={212}
        width={135}
        label={`∂L/∂w = ${f(n.gradient)}`}
        sublabel="上游 × 局部"
        active={step === 2}
        color={orange}
      />
      <VizText
        x={36}
        y={314}
        size={16}
        weight={700}
        fill={step === 3 ? teal : muted}
      >{`Optimizer：w′ = w − 0.1 × ∂L/∂w = ${f(n.updated)}`}</VizText>
      <VizText x={36} y={339} size={12}>
        backward 负责算导数；optimizer 才负责更新。拖到 w = 1.5 时梯度为 0。
      </VizText>
    </LabCanvas>
  );
}

// The slider moves in tenths. After three updates even the smallest
// nonzero loss (0.00000288) can be shown exactly with eight decimals.
const gdNumber = (x: number) => String(Number(x.toFixed(8)));
const gdLoss = (x: number) => gdNumber((x * x) / 2);
function gdTrend(eta: number) {
  if (eta < 1) return "始终偏高，逐步靠近";
  if (eta === 1) return "一步到达，之后不动";
  if (eta < 2) return "两侧交替，越走越近";
  if (eta === 2) return "两侧交替，距离不变";
  return "两侧交替，越走越远";
}

function GradientLab({ step, value }: LabProps) {
  const sequence = toyGradientDescent(value);
  const theta = sequence[step];
  const from = sequence[Math.max(0, step - 1)];
  const px = (x: number) => 158 + x * 27;
  const py = (x: number) => 166 - 5.25 * x * x;
  const label = `学习率 ${value}，第 ${step} 次更新后 θ = ${gdNumber(theta)}，Loss = ${gdLoss(theta)}，${gdTrend(value)}`;
  return (
    <div className="gd-trajectory" role="region" aria-label="加价与损失的变化">
      <svg viewBox="0 0 310 200" role="img" aria-label={label}>
        <VizText x={8} y={19} size={14}>
          Loss = ½θ²
        </VizText>
        <VizText x={301} y={19} anchor="end" size={14}>
          加价 θ（元）
        </VizText>
        <path
          d="M23 166H293 M158 36V166"
          stroke="#829bb9"
          strokeDasharray="4 4"
        />
        {[-4, -2, 0, 2, 4].map((x) => (
          <VizText key={x} x={px(x)} y={188} anchor="middle">
            {x}
          </VizText>
        ))}
        <path
          d={path(samples((x) => [px(x), py(x)], -5, 5))}
          stroke={teal}
          fill="none"
          strokeWidth={2.5}
        />
        {sequence.slice(0, step).map((x, i) => (
          <g key={i}>
            {x !== sequence[i + 1] && (
              <VizArrow
                x1={px(x)}
                y1={py(x)}
                x2={px(sequence[i + 1])}
                y2={py(sequence[i + 1])}
                active={i === step - 1}
                color="#bc5513"
              />
            )}
            <circle cx={px(x)} cy={py(x)} r="3.5" fill={teal} />
          </g>
        ))}
        <circle
          className="gd-current"
          cx={px(theta)}
          cy={py(theta)}
          r="6"
          fill="#bf500c"
          stroke="white"
          strokeWidth={1.5}
        />
        <VizText
          x={px(theta)}
          y={py(theta) - 15}
          size={14}
          weight={700}
          anchor="middle"
          fill="#94420b"
        >
          θ{step}
        </VizText>
      </svg>
      <div className="gd-values">
        <strong>
          {step === 0 ? "起点" : `更新 ${step} 次`} · θ = {gdNumber(theta)}
        </strong>
        <p>
          {step === 0
            ? "从报价 5.4 元开始，实付 3 元。"
            : `${gdNumber(from)} − ${value} × ${from < 0 ? `(${gdNumber(from)})` : gdNumber(from)} = ${gdNumber(theta)}`}
        </p>
        <dl>
          <div>
            <dt>当前梯度 g</dt>
            <dd>{gdNumber(theta)}</dd>
          </div>
          <div>
            <dt>当前 Loss</dt>
            <dd>{gdLoss(theta)}</dd>
          </div>
        </dl>
        <p>
          {3 + theta < 0
            ? `报价 ${gdNumber(3 + theta)} 元，已变成负数。这个模型没限制最低价。`
            : `报价 ${gdNumber(3 + theta)} 元，${theta === 0 ? "恰好等于实付。" : `比实付${theta > 0 ? "高" : "低"} ${gdNumber(Math.abs(theta))} 元。`}`}
        </p>
      </div>
    </div>
  );
}

export function toyAdamW(decay: number) {
  let m = 0,
    v = 0,
    weight = 2;
  return [0.2, -0.05, 0.4, -0.1].map((g, i) => {
    m = 0.9 * m + 0.1 * g;
    v = 0.999 * v + 0.001 * g * g;
    const mhat = m / (1 - 0.9 ** (i + 1));
    const vhat = v / (1 - 0.999 ** (i + 1));
    const adaptive = (0.2 * mhat) / (Math.sqrt(vhat) + 1e-8);
    const shrink = 0.2 * decay * weight;
    const before = weight;
    weight -= adaptive + shrink;
    return { g, m, v, mhat, vhat, adaptive, shrink, before, after: weight };
  });
}
function AdamWLab({ step, value }: LabProps) {
  const rows = toyAdamW(value);
  const r = rows[step];
  const reference = toyAdamW(0)[step];
  const comparison = [
    { label: "梯度项", amount: r.adaptive, color: teal },
    { label: "衰减项", amount: r.shrink, color: "#bf500c" },
  ];
  return (
    <div
      className="adam-path"
      role="region"
      aria-label="逐步计算 AdamW 的两个更新项"
    >
      <div>
        <ol aria-label="固定梯度下每步更新后的权重">
          {rows.map((row, i) => (
            <li key={i} aria-current={i === step ? "step" : undefined}>
              <span>第 {i + 1} 步</span>
              <span>g {f(row.g)}</span>
              <b>θ {f(row.after, 4)}</b>
            </li>
          ))}
        </ol>
        <svg
          viewBox="0 0 308 104"
          role="img"
          aria-label={`第 ${step + 1} 步，λ = ${value}。梯度项 ${f(r.adaptive, 4)}，衰减项 ${f(r.shrink, 4)}，更新后权重 ${f(r.after, 4)}`}
        >
          {[0, 0.2, 0.4].map((n) => (
            <g key={n}>
              <path
                d={`M${72 + 400 * n} 8v68`}
                stroke="#b4c5d4"
                strokeDasharray="3 3"
              />
              <VizText x={72 + 400 * n} y={94} anchor="middle" size={14}>
                {n}
              </VizText>
            </g>
          ))}
          {comparison.map(({ label, amount, color }, i) => (
            <g key={label} transform={`translate(0,${i * 34})`}>
              <VizText x={2} y={30} size={16}>
                {label}
              </VizText>
              <rect
                x={72}
                y={15}
                width={amount * 400}
                height={19}
                fill={color}
              />
              <VizText x={305} y={30} anchor="end" size={16} weight={700}>
                {f(amount, 4)}
              </VizText>
            </g>
          ))}
        </svg>
      </div>
      <div className="adam-equation">
        <strong>第 {step + 1} 步 · 原权重减去两项</strong>
        <p>
          {f(r.before, 4)} − {f(r.adaptive, 4)} − {f(r.shrink, 4)} ≈{" "}
          <b>{f(r.after, 4)}</b>
        </p>
        <p>
          从第 1 步就关掉衰减，同一步的权重约为 <b>{f(reference.after, 4)}</b>。
        </p>
        <details>
          <summary>代入这一步的数值</summary>
          <div>用本步梯度 g = {f(r.g)} 更新两个平均数。</div>
          <div>
            m ≈ 0.9 × {f(rows[step - 1]?.m ?? 0, 6)} + 0.1 × ({f(r.g)}) ≈{" "}
            {f(r.m, 6)}
          </div>
          <div>
            v ≈ 0.999 × {f(rows[step - 1]?.v ?? 0, 8)} + 0.001 × ({f(r.g)})² ≈{" "}
            {f(r.v, 8)}
          </div>
          <div>
            m̂ = m ÷ (1 − 0.9<sup>{step + 1}</sup>) ≈ {f(r.mhat, 5)}
          </div>
          <div>
            v̂ = v ÷ (1 − 0.999<sup>{step + 1}</sup>) ≈ {f(r.vhat, 6)}
          </div>
          <div>
            梯度项 ≈ 0.2 × {f(r.mhat, 5)} ÷ (√{f(r.vhat, 6)} + ε)
          </div>
          <div>
            衰减项 ≈ 0.2 × {value} × {f(r.before, 4)}
          </div>
          <small>
            β₁ = 0.9，β₂ = 0.999，ε =
            10⁻⁸。显示值按位取近似，计算使用未舍入的数。
          </small>
        </details>
      </div>
    </div>
  );
}

function ridge(lambda: number) {
  const w = 2 / (1 + lambda);
  const train = (w - 2) ** 2 / 2;
  const penalty = (lambda * w ** 2) / 2;
  const valid = (w - 1) ** 2 / 2;
  return { w, train, penalty, valid };
}

function RegularizationLab({ step, value }: LabProps) {
  const { w, train, penalty, valid } = ridge(value);
  const compare = step === 3;
  const xMax = compare ? 6 : 2.5;
  const yMax = compare ? 1.6 : 2.5;
  const px = (x: number) => 36 + (x * 258) / xMax;
  const py = (y: number) => 191 - (y * 150) / yMax;
  const point = px(compare ? value : w);
  const fit = (x: number) => (x - 2) ** 2 / 2;
  const cost = (x: number) => (value * x * x) / 2;
  const total = (x: number) => fit(x) + cost(x);
  // Stop each path at the top of its fixed plotting area.
  const curve = (
    fn: (x: number) => number,
    color: string,
    end = xMax,
    dash?: string,
  ) => (
    <path
      d={path(samples((x) => [px(x), py(fn(x))], 0, Math.min(xMax, end), 120))}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeDasharray={dash}
    />
  );
  const training = "#275b9b",
    accent = "#a64816",
    sum = "#137366";
  const title = compare ? "各自拟合，比较两单误差" : "误差与惩罚（分）";
  return (
    <div
      className="ridge-path"
      role="region"
      aria-label="单价、训练目标与验证误差"
    >
      <svg
        viewBox="0 0 310 247"
        role="img"
        aria-label={`${title}。λ = ${value}，w* = ${f(w, 3)}，训练误差 ${f(train, 3)}，${compare ? "验证误差 " + f(valid, 3) : step === 0 ? "蓝线最低点在 2" : "惩罚 " + f(penalty, 3)}`}
      >
        <VizText x={35} y={21} size={16} weight={700}>
          {title}
        </VizText>
        {(compare ? [0, 0.4, 0.8, 1.2, 1.6] : [0, 0.5, 1, 1.5, 2, 2.5]).map(
          (y) => (
            <g key={y}>
              <path
                d={`M36 ${py(y)}H294`}
                stroke={y === 0 ? "#748c9b" : "#dbe3e8"}
              />
              <VizText x={29} y={py(y) + 5} anchor="end">
                {y}
              </VizText>
            </g>
          ),
        )}
        {(compare ? [0, 1, 2, 3, 4, 5, 6] : [0, 0.5, 1, 1.5, 2, 2.5]).map(
          (x) => (
            <VizText key={x} x={px(x)} y={213} anchor="middle">
              {x}
            </VizText>
          ),
        )}
        <VizText x={163} y={238} anchor="middle" size={15}>
          {compare ? "限制强度 λ" : "单价 w（元/kg）"}
        </VizText>
        <path
          d={`M${point} 41V191`}
          stroke="#718599"
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        {compare ? (
          <>
            {curve((x) => ridge(x).train, training)}
            {curve((x) => ridge(x).valid, accent, xMax, "6 3")}
            <circle cx={point} cy={py(train)} r={5} fill={training} />
            <rect
              x={point - 5}
              y={py(valid) - 5}
              width={10}
              height={10}
              stroke={accent}
              strokeWidth={2.5}
              fill="none"
            />
          </>
        ) : (
          <>
            {curve(fit, training)}
            {step > 0 &&
              curve(
                cost,
                accent,
                value > 0 ? Math.sqrt((2 * yMax) / value) : xMax,
                "6 3",
              )}
            {step === 2 &&
              curve(
                total,
                sum,
                (2 + Math.sqrt(4 + (1 + value) * (2 * yMax - 4))) / (1 + value),
              )}
            <circle cx={point} cy={py(train)} r={5} fill={training} />
            {step > 0 && (
              <rect
                x={point - 5}
                y={py(penalty) - 5}
                width={10}
                height={10}
                stroke={accent}
                strokeWidth={2.5}
                fill="none"
              />
            )}
            {step === 2 && (
              <circle
                cx={point}
                cy={py(total(w))}
                r={7.5}
                fill="none"
                stroke={sum}
                strokeWidth={3}
              />
            )}
          </>
        )}
      </svg>
      <div>
        <strong>
          λ = {value}　w* ≈ {f(w, 3)}
        </strong>
        <p style={{ color: training }}>● 训练误差　½(w*−2)² ≈ {f(train, 3)}</p>
        {step > 0 && (
          <p style={{ color: accent }}>
            {compare
              ? "□ 验证误差　½(w*−1)² ≈ " + f(valid, 3)
              : "□ 惩罚项　½λ(w*)² ≈ " + f(penalty, 3)}
          </p>
        )}
        {step === 2 && (
          <p style={{ color: sum }}>◎ 两项相加 ≈ {f(train + penalty, 3)}</p>
        )}
        <p>
          {compare
            ? value === 1
              ? "验证单刚好收 1 元，误差为 0。继续增大 λ 就会低估这笔运费。"
              : value > 1
                ? "两张订单都被低估。再加大 λ，两条误差曲线都会升高。"
                : "单价超过 1 元。把 λ 调到 1，看哪条曲线先碰到 0。"
            : step === 0
              ? "蓝线最低点在 2。蓝点标出当前方案的单价，试把 λ 拉到 0。"
              : step === 1
                ? "沿竖线读两个数。蓝线想靠近 2，橙线在 λ 大于 0 时偏好 0。"
                : value === 0
                  ? "λ 为 0，绿线和蓝线重合，最低点仍在 2。"
                  : "绿圈是总目标最低点。增大 λ，单价会向左移动。"}
        </p>
      </div>
    </div>
  );
}

const emData = [-2.8, -2.1, -1.2, 0.5, 1.4, 2.5];
const gaussian = (x: number, mu: number, sigma = 1) =>
  Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
export function toyEM(separation: number) {
  const before = [-separation / 2, separation / 2];
  const responsibilities = emData.map(
    (x) =>
      gaussian(x, before[0]) /
      (gaussian(x, before[0]) + gaussian(x, before[1])),
  );
  const count = responsibilities.reduce((s, r) => s + r, 0);
  const after = [
    emData.reduce((s, x, i) => s + x * responsibilities[i], 0) / count,
    emData.reduce((s, x, i) => s + x * (1 - responsibilities[i]), 0) /
      (emData.length - count),
  ];
  const ll = (means: number[]) =>
    emData.reduce(
      (s, x) =>
        s + Math.log(0.5 * gaussian(x, means[0]) + 0.5 * gaussian(x, means[1])),
      0,
    );
  return {
    before,
    after,
    responsibilities,
    beforeLL: ll(before),
    afterLL: ll(after),
  };
}
function EMLab({ step, value }: LabProps) {
  const n = toyEM(value);
  const means = step >= 2 ? n.after : n.before;
  const px = (x: number) => 55 + ((x + 4) / 8) * 590;
  const py = (y: number) => 180 - y * 250;
  return (
    <LabCanvas label="EM 先计算责任度再更新两个高斯均值">
      <VizText x={34} y={30} size={15} weight={700}>
        Mean-only EM · π₁ = π₂ = ½，σ₁ = σ₂ = 1 固定
      </VizText>
      <line x1={55} y1={180} x2={645} y2={180} stroke="#becdc5" />
      {means.map((mu, k) => (
        <g key={k}>
          <path
            d={path(samples((x) => [px(x), py(gaussian(x, mu))], -4, 4))}
            fill="none"
            stroke={colors[k]}
            strokeWidth={3}
          />
          <VizText
            x={px(mu)}
            y={65}
            size={13}
            anchor="middle"
            fill={colors[k]}
          >{`μ${k + 1}=${f(mu)}`}</VizText>
          {step >= 2 && (
            <VizArrow
              x1={px(n.before[k])}
              y1={200}
              x2={px(n.after[k])}
              y2={200}
              active
              color={colors[k]}
            />
          )}
        </g>
      ))}
      {emData.map((x, i) => (
        <g key={i}>
          <circle cx={px(x)} cy={180} r={6} fill={ink} />
          <VizText x={px(x)} y={224} size={12} anchor="middle">
            {x}
          </VizText>
          {step >= 1 && (
            <>
              <rect
                x={px(x) - 25}
                y={238}
                width={50 * n.responsibilities[i]}
                height={18}
                fill={teal}
              />
              <rect
                x={px(x) - 25 + 50 * n.responsibilities[i]}
                y={238}
                width={50 * (1 - n.responsibilities[i])}
                height={18}
                fill={orange}
              />
              <VizText
                x={px(x)}
                y={277}
                size={11}
                anchor="middle"
              >{`${f(n.responsibilities[i] * 100, 0)}% A`}</VizText>
            </>
          )}
        </g>
      ))}
      <VizText x={55} y={309} size={14} fill={teal}>
        {step === 0
          ? "隐藏变量：每个样本来自 A 还是 B？先给出两个初始均值。"
          : step === 1
            ? "E-step：条形的长度表示 p(component | x)，每个样本总和 = 1。"
            : step === 2
              ? "M-step：用刚才的软权重求 weighted mean，箭头显示均值移动。"
              : `Observed log-likelihood：${f(n.beforeLL)} → ${f(n.afterLL)}（一次 E + M）`}
      </VizText>
      <VizText x={55} y={336} size={12}>
        此处仅更新均值；完整 GMM 的 M-step 还可更新 mixture weights 和
        covariance。
      </VizText>
    </LabCanvas>
  );
}

const neighborPoints = [
  { x: 2.7, y: 2.65, label: 0 },
  { x: 3.45, y: 2.4, label: 1 },
  { x: 3.3, y: 3.05, label: 1 },
  { x: 2.3, y: 2.8, label: 0 },
  { x: 2.3, y: 2.1, label: 0 },
  { x: 4.1, y: 2.6, label: 1 },
  { x: 3.9, y: 3.6, label: 1 },
  { x: 1.6, y: 3.6, label: 0 },
  { x: 1.8, y: 1.5, label: 0 },
];
export function toyKNN(k: number) {
  const ranked = neighborPoints
    .map((p, i) => ({ ...p, i, distance: Math.hypot(p.x - 3, p.y - 2.5) }))
    .sort((a, b) => a.distance - b.distance);
  const selected = ranked.slice(0, k);
  const a = selected.filter((p) => p.label === 0).length;
  return {
    ranked,
    selected,
    votes: [a, k - a],
    prediction: a > k / 2 ? "A" : "B",
  };
}
function KNNLab({ step, value }: LabProps) {
  const k = Math.round(value),
    n = toyKNN(k);
  const px = (x: number) => 50 + x * 60,
    py = (y: number) => 300 - y * 60;
  const selected = new Set(n.selected.map((p) => p.i));
  return (
    <LabCanvas label="kNN 根据欧氏距离选邻居并投票">
      <PlotFrame
        x={50}
        y={55}
        width={395}
        height={245}
        xlabel="feature 1"
        ylabel="feature 2"
      />
      {step >= 2 && (
        <circle
          cx={px(3)}
          cy={py(2.5)}
          r={n.selected[k - 1].distance * 60}
          fill="none"
          stroke={blue}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      )}
      {step >= 1 &&
        n.selected.map((p) => (
          <line
            key={p.i}
            x1={px(3)}
            y1={py(2.5)}
            x2={px(p.x)}
            y2={py(p.y)}
            stroke={colors[p.label]}
            strokeWidth={2}
            strokeDasharray="4 4"
          />
        ))}
      {neighborPoints.map((p, i) => (
        <g key={i}>
          <circle
            cx={px(p.x)}
            cy={py(p.y)}
            r={step >= 2 && selected.has(i) ? 11 : 7}
            fill={colors[p.label]}
            opacity={step >= 2 && !selected.has(i) ? 0.3 : 1}
            stroke={selected.has(i) && step >= 2 ? ink : "none"}
            strokeWidth={2}
            style={transition}
          />
          {step === 1 && selected.has(i) && (
            <VizText x={px(p.x) + 10} y={py(p.y) - 10} size={11}>
              {f(n.ranked.find((q) => q.i === i)!.distance)}
            </VizText>
          )}
        </g>
      ))}
      <path
        d={`M${px(3)},${py(2.5) - 12}l12,12l-12,12l-12,-12Z`}
        fill="white"
        stroke={ink}
        strokeWidth={3}
      />
      <VizText x={px(3) - 15} y={py(2.5) - 20} size={12}>
        Query
      </VizText>
      <Metric x={480} y={70} label="最近 k 个邻居" value={`${k}`} />
      {[0, 1].map((c, i) => (
        <g key={c} opacity={step >= 2 ? 1 : 0.3}>
          <VizText
            x={480}
            y={163 + 55 * i}
            size={13}
          >{`${c === 0 ? "A" : "B"} votes = ${n.votes[c]}`}</VizText>
          <rect
            x={480}
            y={173 + 55 * i}
            width={n.votes[c] * 28}
            height={17}
            rx={4}
            fill={colors[c]}
            style={transition}
          />
        </g>
      ))}
      <VizText
        x={480}
        y={293}
        size={19}
        weight={700}
        fill={step === 3 ? colors[n.prediction === "A" ? 0 : 1] : muted}
      >
        {step === 3 ? `Prediction → ${n.prediction}` : "Uniform voting"}
      </VizText>
      <VizText x={50} y={339} size={12}>
        两轴等比例；虚线圆覆盖最近 k 个邻居。绿色 A，橙色 B，菱形是新样本。
      </VizText>
    </LabCanvas>
  );
}

const clusterPoints: [number, number][] = [
  [1, 1.2],
  [1.2, 1.8],
  [1.6, 1.4],
  [2, 2],
  [2.1, 2.5],
  [3.5, 1],
  [4, 1.4],
  [4.5, 0.8],
  [3.7, 3.5],
  [4.2, 4],
  [4.7, 3.6],
  [1.1, 4],
  [1.6, 4.3],
  [1.9, 3.8],
];
export function toyKMeans(k: number) {
  const initial: [number, number][] = [
    [1, 1],
    [4.5, 3.5],
    [1, 4.5],
    [4.7, 0.8],
  ].slice(0, k) as [number, number][];
  const assign = (centers: [number, number][]) =>
    clusterPoints.map((p) =>
      centers.reduce(
        (best, c, i) =>
          Math.hypot(p[0] - c[0], p[1] - c[1]) <
          Math.hypot(p[0] - centers[best][0], p[1] - centers[best][1])
            ? i
            : best,
        0,
      ),
    );
  const assignments = assign(initial);
  const after = initial.map((c, j) => {
    const points = clusterPoints.filter((_, i) => assignments[i] === j);
    return points.length
      ? ([
          points.reduce((s, p) => s + p[0], 0) / points.length,
          points.reduce((s, p) => s + p[1], 0) / points.length,
        ] as [number, number])
      : c;
  });
  return { initial, assignments, after, finalAssignments: assign(after) };
}
function KMeansLab({ step, value }: LabProps) {
  const n = toyKMeans(Math.round(value));
  const centers = step >= 2 ? n.after : n.initial;
  const memberships = step === 3 ? n.finalAssignments : n.assignments;
  const px = (x: number) => 115 + x * 50,
    py = (y: number) => 305 - y * 50;
  const inertia = clusterPoints.reduce(
    (s, p, i) =>
      s +
      (p[0] - centers[memberships[i]][0]) ** 2 +
      (p[1] - centers[memberships[i]][1]) ** 2,
    0,
  );
  return (
    <LabCanvas label="K-means 的硬分配与质心均值更新">
      <PlotFrame
        x={115}
        y={55}
        width={250}
        height={250}
        xlabel="feature 1"
        ylabel="feature 2"
      />
      {step >= 1 &&
        clusterPoints.map((p, i) => (
          <line
            key={i}
            x1={px(p[0])}
            y1={py(p[1])}
            x2={px(centers[memberships[i]][0])}
            y2={py(centers[memberships[i]][1])}
            stroke={colors[memberships[i]]}
            opacity={0.32}
          />
        ))}
      {clusterPoints.map((p, i) => (
        <circle
          key={i}
          cx={px(p[0])}
          cy={py(p[1])}
          r={6}
          fill={step === 0 ? muted : colors[memberships[i]]}
        />
      ))}
      {centers.map((c, i) => (
        <g key={i}>
          {step >= 2 && (
            <VizArrow
              x1={px(n.initial[i][0])}
              y1={py(n.initial[i][1])}
              x2={px(c[0])}
              y2={py(c[1])}
              active
              color={colors[i]}
            />
          )}
          <path
            d={`M${px(c[0]) - 9},${py(c[1]) - 9}l18,18m0,-18l-18,18`}
            stroke={colors[i]}
            strokeWidth={4}
            style={transition}
          />
          <VizText
            x={px(c[0]) + 11}
            y={py(c[1]) - 12}
            size={12}
            fill={colors[i]}
          >{`μ${i + 1}`}</VizText>
        </g>
      ))}
      <Metric y={70} label="Clusters K" value={`${Math.round(value)}`} />
      <Metric
        y={144}
        label="Inertia · Σ distance²"
        value={f(inertia)}
        color={orange}
      />
      <VizText x={510} y={234} size={13}>
        ● 样本 samples
      </VizText>
      <VizText x={510} y={260} size={13}>
        × 均值 centroids
      </VizText>
      <VizText x={510} y={287} size={12}>
        一个点只属于一个簇
      </VizText>
      <VizText x={45} y={340} size={12}>
        两轴等比例；一次 assign → update → reassign，不代表已收敛。
      </VizText>
    </LabCanvas>
  );
}

function GMMLab({ step, value }: LabProps) {
  const sigma = value,
    query = 0.5;
  const a = 0.45 * gaussian(query, -1.2, sigma),
    b = 0.55 * gaussian(query, 1.4, 0.8);
  const r = a / (a + b);
  const px = (x: number) => 55 + ((x + 4) / 8) * 420;
  const py = (y: number) => 285 - y * 245;
  return (
    <LabCanvas label="GMM 把高斯密度相加并按贝叶斯公式计算软归属">
      <PlotFrame xlabel="x" ylabel="probability density" />
      <path
        d={path(
          samples((x) => [px(x), py(0.45 * gaussian(x, -1.2, sigma))], -4, 4),
        )}
        stroke={teal}
        strokeWidth={3}
        fill="none"
      />
      <path
        d={path(
          samples((x) => [px(x), py(0.55 * gaussian(x, 1.4, 0.8))], -4, 4),
        )}
        stroke={orange}
        strokeWidth={3}
        fill="none"
      />
      {step >= 1 && (
        <path
          d={path(
            samples(
              (x) => [
                px(x),
                py(
                  0.45 * gaussian(x, -1.2, sigma) +
                    0.55 * gaussian(x, 1.4, 0.8),
                ),
              ],
              -4,
              4,
            ),
          )}
          stroke={ink}
          strokeWidth={3}
          fill="none"
          strokeDasharray="5 3"
        />
      )}
      {step >= 2 && (
        <>
          <line
            x1={px(query)}
            y1={70}
            x2={px(query)}
            y2={290}
            stroke={blue}
            strokeDasharray="4 4"
          />
          <circle cx={px(query)} cy={py(a + b)} r={7} fill={blue} />
          <VizText x={px(query)} y={316} size={12} anchor="middle">
            x = 0.5
          </VizText>
        </>
      )}
      <Metric y={70} label="Component A · σ₁" value={f(sigma)} />
      <Metric
        y={136}
        label="p(x=0.5) · density"
        value={f(a + b, 3)}
        color={ink}
      />
      <g opacity={step === 3 ? 1 : 0.3}>
        <VizText x={510} y={223} size={12}>
          posterior responsibility
        </VizText>
        <rect x={510} y={237} width={170 * r} height={24} fill={teal} />
        <rect
          x={510 + 170 * r}
          y={237}
          width={170 * (1 - r)}
          height={24}
          fill={orange}
        />
        <VizText
          x={510}
          y={286}
          size={13}
        >{`A ${f(r * 100, 1)}% · B ${f((1 - r) * 100, 1)}%`}</VizText>
      </g>
      <VizText x={55} y={340} size={12}>
        实线是 πₖNₖ(x)，虚线是总密度；density 与 posterior probability
        的含义不同。
      </VizText>
    </LabCanvas>
  );
}

const pcaData: [number, number][] = [
  [-2.6, -1],
  [-2, -1.6],
  [-1.4, -0.3],
  [-0.8, -0.9],
  [0.8, 0.9],
  [1.4, 0.3],
  [2, 1.6],
  [2.6, 1],
];
export function toyPCA(angle: number) {
  const radians = (angle * Math.PI) / 180;
  const u: [number, number] = [Math.cos(radians), Math.sin(radians)];
  const projections = pcaData.map((p) => p[0] * u[0] + p[1] * u[1]);
  const sxx = pcaData.reduce((s, p) => s + p[0] ** 2, 0) / pcaData.length;
  const syy = pcaData.reduce((s, p) => s + p[1] ** 2, 0) / pcaData.length;
  const sxy = pcaData.reduce((s, p) => s + p[0] * p[1], 0) / pcaData.length;
  return {
    u,
    projections,
    variance: projections.reduce((s, x) => s + x * x, 0) / pcaData.length,
    totalVariance: sxx + syy,
    bestAngle: (0.5 * Math.atan2(2 * sxy, sxx - syy) * 180) / Math.PI,
  };
}
function PCALab({ step, value }: LabProps) {
  const n = toyPCA(value),
    axisLength = Math.min(
      3.3,
      2.2 / Math.max(0.01, Math.abs(Math.sin((value * Math.PI) / 180))),
    ),
    px = (x: number) => 265 + x * 61,
    py = (y: number) => 175 - y * 61;
  return (
    <LabCanvas label="转动投影轴观察 PCA 最大方差方向">
      <line x1={60} y1={175} x2={470} y2={175} stroke="#d9e3dc" />
      <line x1={265} y1={35} x2={265} y2={315} stroke="#d9e3dc" />
      <VizText x={58} y={32} size={13}>
        Centered point cloud · 均值 (0, 0)
      </VizText>
      {step >= 1 && (
        <line
          x1={px(-axisLength * n.u[0])}
          y1={py(-axisLength * n.u[1])}
          x2={px(axisLength * n.u[0])}
          y2={py(axisLength * n.u[1])}
          stroke={teal}
          strokeWidth={3}
          style={transition}
        />
      )}
      {pcaData.map((p, i) => (
        <g key={i}>
          {step >= 2 && (
            <>
              <line
                x1={px(p[0])}
                y1={py(p[1])}
                x2={px(n.projections[i] * n.u[0])}
                y2={py(n.projections[i] * n.u[1])}
                stroke={orange}
                strokeDasharray="3 4"
              />
              <circle
                cx={px(n.projections[i] * n.u[0])}
                cy={py(n.projections[i] * n.u[1])}
                r={5}
                fill={orange}
                style={transition}
              />
            </>
          )}
          <circle cx={px(p[0])} cy={py(p[1])} r={7} fill={blue} />
        </g>
      ))}
      <Metric y={60} label="Projection axis θ" value={`${f(value, 0)}°`} />
      <Metric
        y={128}
        label="Projected variance"
        value={f(n.variance, 3)}
        color={orange}
      />
      <Metric
        y={196}
        label="Retained / total variance"
        value={`${f((n.variance / n.totalVariance) * 100, 1)}%`}
      />
      <VizText
        x={510}
        y={282}
        size={13}
        weight={700}
      >{`PCA 最优角 ≈ ${f(n.bestAngle, 1)}°`}</VizText>
      <VizText x={55} y={340} size={12}>
        橙色是正交投影，虚线是重建误差；PCA 选择最大方差方向，不使用类别标签。
      </VizText>
    </LabCanvas>
  );
}

const svmData = [-2, -1.4, -0.8, -0.3, 0.3, 0.8, 1.4, 2].map((x, i) => ({
  x,
  y: [-1, -1, -1, 1, -1, 1, 1, 1][i],
}));
export function toySVM(c: number) {
  let bestW = 0,
    bestLoss = Infinity;
  for (let i = 0; i <= 4000; i++) {
    const w = i / 1000;
    const hinge = svmData.reduce(
      (s, p) => s + Math.max(0, 1 - p.y * w * p.x),
      0,
    );
    const objective = 0.5 * w * w + c * hinge;
    if (objective < bestLoss) {
      bestW = w;
      bestLoss = objective;
    }
  }
  return {
    w: bestW,
    objective: bestLoss,
    hinge: svmData.map((p) => Math.max(0, 1 - p.y * bestW * p.x)),
  };
}
function SVMLab({ step, value }: LabProps) {
  const n = toySVM(value),
    px = (x: number) => 265 + x * 84;
  const margin = Math.min(2.5, 1 / Math.max(n.w, 0.001));
  return (
    <LabCanvas label="软间隔 SVM 的 C 改变拟合权重与间隔宽度">
      <VizText x={45} y={33} size={14}>
        1D linear SVM · f(x)=wx，固定 b=0
      </VizText>
      {step >= 1 && (
        <rect
          x={px(-margin)}
          y={58}
          width={margin * 168}
          height={231}
          fill="#e3efe8"
          style={transition}
        />
      )}
      <line
        x1={px(0)}
        y1={55}
        x2={px(0)}
        y2={294}
        stroke={ink}
        strokeWidth={3}
      />
      {step >= 1 &&
        [-1, 1].map((sign) => (
          <line
            key={sign}
            x1={px(sign * margin)}
            y1={55}
            x2={px(sign * margin)}
            y2={294}
            stroke={teal}
            strokeDasharray="5 5"
            style={transition}
          />
        ))}
      {svmData.map((p, i) => (
        <g key={i}>
          <circle
            cx={px(p.x)}
            cy={105 + (i % 3) * 57}
            r={10}
            fill={p.y < 0 ? orange : teal}
            stroke={step >= 2 && n.hinge[i] > 0 ? ink : "white"}
            strokeWidth={step >= 2 && n.hinge[i] > 0 ? 3 : 2}
          />
          <VizText x={px(p.x)} y={132 + (i % 3) * 57} size={11} anchor="middle">
            {step >= 2 ? `ξ=${f(n.hinge[i], 1)}` : `y=${p.y}`}
          </VizText>
        </g>
      ))}
      <VizText x={265} y={317} size={12} anchor="middle">
        x=0 · decision boundary
      </VizText>
      <Metric y={68} label="惩罚权重 C" value={f(value)} />
      <Metric y={136} label="拟合的 w（网格求解）" value={f(n.w, 3)} />
      <Metric
        y={205}
        label="Margin width = 2/|w|"
        value={f(2 / Math.max(n.w, 0.001), 2)}
        color={orange}
      />
      <VizText x={45} y={340} size={12}>
        点的高度只为排版；黑圈标出 hinge ＞ 0 的样本，ξ=max(0,1−ywx)。
      </VizText>
    </LabCanvas>
  );
}

function LogisticLab({ step, value }: LabProps) {
  const query = 1.2,
    z = value * query - 1,
    p = toySigmoid(z);
  const px = (x: number) => 55 + ((x + 3) / 6) * 420,
    py = (y: number) => 290 - y * 225;
  return (
    <LabCanvas label="Logistic regression 将线性分数变成概率并计算交叉熵">
      <PlotFrame xlabel="feature x" ylabel="p(y=1 | x)" />
      <line
        x1={55}
        y1={py(0.5)}
        x2={475}
        y2={py(0.5)}
        stroke={orange}
        strokeDasharray="5 5"
      />
      <VizText x={57} y={py(0.5) - 9} size={11}>
        threshold 0.5
      </VizText>
      <path
        d={path(samples((x) => [px(x), py(toySigmoid(value * x - 1))], -3, 3))}
        fill="none"
        stroke={teal}
        strokeWidth={4}
      />
      <circle
        cx={px(query)}
        cy={py(p)}
        r={8}
        fill={orange}
        style={transition}
      />
      <line
        x1={px(query)}
        y1={py(p)}
        x2={px(query)}
        y2={290}
        stroke={orange}
        strokeDasharray="4 4"
      />
      <VizText x={px(query)} y={316} size={12} anchor="middle">
        x=1.2, y=1
      </VizText>
      <Metric
        y={65}
        label="Linear logit z = wx − 1"
        value={f(z)}
        color={step === 0 ? orange : teal}
      />
      <Metric
        y={132}
        label="Sigmoid p = 1/(1+e⁻ᶻ)"
        value={`${f(p * 100, 1)}%`}
      />
      <Metric
        y={200}
        label="BCE(y=1) = −log p"
        value={f(-Math.log(p), 3)}
        color={orange}
      />
      <VizText
        x={510}
        y={287}
        size={13}
      >{`∂L/∂w = (p−1)x = ${f((p - 1) * query, 3)}`}</VizText>
      <VizText x={55} y={340} size={12}>
        {step === 3
          ? "此样本梯度为负：梯度下降会增大 w，提升这个正样本的概率。"
          : "w 同时改变 S 曲线陡峭程度与边界 x=1/w；阈值选择与概率训练是不同步骤。"}
      </VizText>
    </LabCanvas>
  );
}

export const foundationsClassicalLabs: Record<string, LabDefinition> = {
  "neural-networks": {
    title: "从一个权重到整个网络",
    englishTitle: "MLP forward pass",
    steps: [
      {
        title: "输入 Input",
        explanation:
          "这里换成两个输入 x₁=1、x₂=0.5。中间一层有两个 neuron，各自把输入乘上权重再求和。滑块只控制上面一条连接。",
      },
      {
        title: "线性组合 Affine",
        explanation:
          "第一条路径计算 z₁=w×1−0.5；另一神经元计算 z₂=−0.5×1+2×0.5。拖动 w 会改变 z₁。",
      },
      {
        title: "非线性 Activation",
        explanation:
          "ReLU(z)=max(0,z)。当 w≤0.5，第一条路径被截为零；非线性让多层网络能表达比单层线性变换更复杂的函数。",
      },
      {
        title: "输出 Prediction",
        explanation:
          "输出层算 ŷ=0.8h₁−0.4h₂。回归任务可直接使用这个数；分类任务通常让输出 logits 进入相应 loss。",
      },
    ],
    parameter: {
      label: "第一条连接的权重 w",
      min: -1,
      max: 3,
      step: 0.1,
      initial: 1,
      hint: "换成两个输入，先看第一条路径。把 w 从 1 降到 0.5，再往下拖，预测还会变吗？",
    },
    note: "所有数值来自显示的 toy network。其余权重固定，仅展示 forward pass；真实训练要同时计算梯度和更新参数。",
    readout: (w) => {
      const n = toyNetwork(w);
      return [
        { label: "第一路加权 z₁", value: f(n.z1) },
        { label: "ReLU 后 h₁", value: f(n.h1) },
        { label: "另一路 h₂", value: f(n.h2) },
        { label: "预测 ŷ", value: f(n.output) },
      ];
    },
    render: NetworkLab,
  },
  "loss-functions": {
    title: "同一个错误，两种惩罚方式",
    englishTitle: "MSE versus Huber",
    steps: [
      {
        title: "量化误差 Residual",
        explanation:
          "先计算残差 r=ŷ−y。正负表示预测偏高或偏低，绝对值表示离目标多远。",
      },
      {
        title: "平方惩罚 MSE",
        explanation:
          "这里单样本 MSE=r²，梯度为 2r。误差放大一倍，损失放大四倍；大离群误差可能主导更新。",
      },
      {
        title: "稳健惩罚 Huber",
        explanation:
          "δ=1 时，|r|≤1 用 ½r²，超过后用 |r|−½。外侧梯度为 ±1，从平方增长转为线性增长。",
      },
      {
        title: "比较 Gradient",
        explanation:
          "观察数值梯度决定更新力度。Huber 可降低离群残差的影响，但是否更适合任务仍要看独立验证指标。",
      },
    ],
    parameter: {
      label: "预测残差 r = ŷ − y",
      min: -3,
      max: 3,
      step: 0.1,
      initial: -1,
      hint: "实付 3 元。比较 r = −1 和 +1 时的预测，再拖到 +2，哪种损失增加得更快？",
    },
    note: "此处聚焦回归损失；MSE 与 Huber 的标准定义系数不同，不能单凭 loss 数值大小判断谁更好。",
    readout: (r) => [
      { label: "预测运费", value: f(3 + r) + " 元" },
      {
        label: "与实付相比",
        value:
          r === 0
            ? "刚好"
            : (r > 0 ? "多算 " : "少算 ") + f(Math.abs(r)) + " 元",
      },
      { label: "MSE", value: f(r * r) },
      { label: "Huber", value: f(huber(r), 3) },
    ],
    render: LossLab,
  },
  backpropagation: {
    title: "把链式法则变成一条反向路径",
    englishTitle: "Backpropagation chain rule",
    steps: [
      {
        title: "前向 Forward",
        explanation:
          "保存中间量 z=2w，再得到标量损失 L=½(z−3)²。图中每个节点都能手算核对。",
      },
      {
        title: "上游梯度 Upstream",
        explanation:
          "从 loss 开始求 ∂L/∂z=z−3：输出增加一点会让 loss 增加多少？梯度可以为正、负或零。",
      },
      {
        title: "局部相乘 Chain rule",
        explanation:
          "乘法节点的局部导数 ∂z/∂w=x=2。链式法则把两段相乘，得到 ∂L/∂w=(z−3)×2。",
      },
      {
        title: "参数更新 Optimizer",
        explanation:
          "用学习率 0.1 做 w′=w−0.1∂L/∂w。backprop 给梯度，optimizer 使用梯度更新；两者是不同操作。",
      },
    ],
    parameter: {
      label: "当前权重 w",
      min: 0,
      max: 2.5,
      step: 0.1,
      initial: 1,
      hint: "从 w = 1 开始，试试更新后的 1.2，再调到 1.5。何时梯度变成 0？",
    },
    note: "一条计算路径的局部导数相乘；复杂计算图里多条汇入路径的梯度还需要相加。",
    readout: (w) => {
      const n = toyBackprop(w);
      const next = toyBackprop(n.updated);
      return [
        { label: "预测 → 更新后", value: f(n.output) + " → " + f(next.output) },
        { label: "损失 → 更新后", value: f(n.loss) + " → " + f(next.loss, 4) },
        { label: "梯度 ∂L/∂w", value: f(n.gradient) },
        { label: "更新后 w′", value: f(n.updated) },
      ];
    },
    render: BackpropLab,
  },
  "gradient-descent": {
    title: "学习率怎样改变报价？",
    englishTitle: "Learning-rate trajectories",
    steps: [
      {
        title: "初始位置 θ₀",
        explanation:
          "还没有移动。上方读数先给出三步的结果，点下一步看第一次更新。横轴的 0 对应报价刚好 3 元。",
      },
      {
        title: "第一次更新",
        explanation:
          "从加价中减去学习率乘梯度。这里 g = θ，所以每走一步，相当于把 θ 乘以 (1 − η)。",
      },
      {
        title: "重算局部梯度",
        explanation:
          "重新计算 g。报价偏低时 g 为负，减去一个负数会让报价回升。若已经到了谷底，梯度为 0，参数就不再改变。",
      },
      {
        title: "检查稳定性",
        explanation:
          "检查倍数 |1 − η|。小于 1 就越走越近，等于 1 时距离不变，大于 1 就越走越远。对这条曲线，0 < η < 2 收敛，η = 2 等幅振荡，η > 2 发散。",
      },
    ],
    parameter: {
      label: "Learning rate η",
      min: 0.1,
      max: 2.2,
      step: 0.1,
      initial: 0.5,
      hint: "从 0.5 调到 1.5。第一次落点不同，Loss 会变吗？再试 1、2 和 2.2。",
    },
    note: "这里用一笔模拟订单精确算梯度。曲线的陡峭程度改变，稳定的学习率范围也会变。别把 2 当作其他模型的上限。",
    readout: (eta) => {
      const [, first, , last] = toyGradientDescent(eta);
      return [
        { label: "一步后 θ₁", value: gdNumber(first) },
        { label: "一步后 Loss", value: gdLoss(first) },
        { label: "三步后 Loss", value: gdLoss(last) },
        { label: "距离变化", value: gdTrend(eta) },
      ];
    },
    render: GradientLab,
  },
  adamw: {
    title: "权重的变化来自哪两项？",
    englishTitle: "AdamW update decomposition",
    steps: [
      {
        title: "第一次更新",
        explanation:
          "θ 从 2 开始。第一步校正后 m̂ = 0.2，v̂ = 0.04。算梯度项时先给 v̂ 开平方，得到 0.2。拖动 λ，观察哪根条的长度会变。",
      },
      {
        title: "梯度反向",
        explanation:
          "当前 g = −0.05。上一步留下的 0.9 × 0.02 仍大于这一次反向的 0.005，所以 m = 0.013 仍为正。即使 λ = 0，权重也会继续减小。",
      },
      {
        title: "分开算衰减",
        explanation:
          "衰减项等于 ηλθ，乘的是这一步开始时的权重。固定梯度后，改变 λ 只会改变橙色衰减项和权重轨迹，绿色梯度项保持不变。",
      },
      {
        title: "看累积差距",
        explanation:
          "对照值从第一步就令 λ = 0。最终差距包含之前各步的衰减，不能只看最后一根橙色条。要判断哪条轨迹更好，还得比较验证结果。",
      },
    ],
    parameter: {
      label: "Weight Decay λ",
      min: 0,
      max: 1,
      step: 0.05,
      initial: 0.1,
      hint: "学习率固定为 0.2。先把 λ 从 0.1 拉到 0，再看权重和对照值是否相同。",
    },
    note: "四个梯度是预设的教学数据。真实梯度随权重和样本改变，学习率也应按任务选择。",
    readoutHeading: "当前这一步 · 两项都从原权重中减去",
    readout: (decay, step = 0) => {
      const r = toyAdamW(decay)[step];
      return [
        { label: "梯度项", value: f(r.adaptive, 4) },
        { label: "衰减项", value: f(r.shrink, 4) },
        { label: "只算衰减的比例", value: Math.round(20 * decay) + "%" },
        { label: "更新后 θ", value: f(r.after, 4) },
      ];
    },
    render: AdamWLab,
  },
  regularization: {
    title: "限制单价，能让新订单算得更准吗？",
    englishTitle: "L2 Regularization · Ridge",
    steps: [
      {
        title: "先看训练单",
        explanation:
          "横轴是单价 w，纵轴是误差。蓝线按 ½(w−2)² 计分。每改一次 λ，蓝点就标出新方案在训练单上的误差。",
      },
      {
        title: "加上 L2 penalty",
        explanation:
          "橙色虚线按 ½λw² 计分。横轴仍是单价，固定 λ 时单价翻倍，惩罚变成四倍。图只画到 2.5 分。",
      },
      {
        title: "求总目标最低点",
        explanation:
          "每个单价下把蓝线和橙线的高度相加，得到绿线。令斜率 (w−2)+λw 等于 0，解得 w* = 2/(1+λ)。",
      },
      {
        title: "拿新订单检验",
        explanation:
          "横轴现在是 λ。每个 λ 对应一个训练得到的 w*。橙色虚线改为验证误差，两条线都不计惩罚。",
      },
    ],
    parameter: {
      label: "L2 强度 λ",
      min: 0,
      max: 6,
      step: 0.1,
      initial: 1,
      hint: "试试 0、1、5。看第 4 步的验证误差在哪里最低。",
    },
    note: "两张 1 kg 的模拟订单分别实收 2 元、1 元。这里求的是 Ridge 的最优解，AdamW 的独立衰减、Dropout 和 Early Stopping 机制各不相同。",
    readoutHeading: "同一单价 · 比较时去掉惩罚项",
    readout: (value) => {
      const { w, train, valid } = ridge(value);
      return [
        { label: "最优单价 w*", value: f(w, 3) },
        { label: "保留比例 w*/2", value: f((100 * w) / 2, 1) + "%" },
        { label: "训练误差", value: f(train, 3) },
        { label: "验证误差", value: f(valid, 3) },
      ];
    },
    render: RegularizationLab,
  },
  "expectation-maximization": {
    title: "先软分配，再更新解释数据的均值",
    englishTitle: "One exact EM iteration",
    steps: [
      {
        title: "初始化 Latent model",
        explanation:
          "六个观测没有类别。先放两个高斯均值，混合权重各 ½、方差均为 1；滑杆改变初始均值间距。",
      },
      {
        title: "E-step 责任度",
        explanation:
          "用当前参数计算 rᵢ₁=N(xᵢ|μ₁)/(N₁+N₂)，rᵢ₂=1−rᵢ₁。它们是条件概率，不是硬标签。",
      },
      {
        title: "M-step 加权均值",
        explanation:
          "保持 E-step 的责任度固定，再算 μₖ′=Σrᵢₖxᵢ/Σrᵢₖ。每个点按软归属程度贡献均值。",
      },
      {
        title: "比较 Likelihood",
        explanation:
          "显示更新前后的 observed log-likelihood。此 toy model 做精确 E/M 更新，似然不会下降；这不保证全局最优。",
      },
    ],
    parameter: {
      label: "初始均值间距 |μ₂−μ₁|",
      min: 0.5,
      max: 5,
      step: 0.1,
      initial: 2,
      hint: "中心靠近时责任度更模糊；拉开后边缘点的归属更明确。",
    },
    note: "这是固定方差与混合权重的 mean-only EM。一轮后还未必收敛；完整 GMM 通常同时更新均值、协方差与权重。",
    render: EMLab,
  },
  knn: {
    title: "谁是近邻，谁决定投票",
    englishTitle: "kNN distances and voting",
    steps: [
      {
        title: "保存参考样本",
        explanation:
          "圆点是已知标签的参考数据；菱形是新 query。kNN 需要有意义的特征尺度，不会自动学习语义距离。",
      },
      {
        title: "计算与排序距离",
        explanation:
          "用数据坐标的 Euclidean distance 排序。连线旁显示被选邻居的真实距离，距离越短，排名越靠前。",
      },
      {
        title: "选择 k 个邻居",
        explanation:
          "边框与连线标出最近 k 个点，uniform voting 每点一票。调大 k 会纳入较远的样本。",
      },
      {
        title: "多数投票分类",
        explanation:
          "A/B 条形是当前票数，多数类成为预测。此例使用奇数 k 避免二类平票；实际应在验证集比较 k 与加权方式。",
      },
    ],
    parameter: {
      label: "邻居数量 k",
      min: 1,
      max: 9,
      step: 2,
      initial: 3,
      hint: "试 1、3、5：新增邻居能改变多数票与预测类别。",
    },
    note: "九个固定样本、两个特征、无距离加权；两轴等比例绘制，圆半径由第 k 个邻居的欧氏距离决定。",
    render: KNNLab,
  },
  "k-means": {
    title: "交替移动分配与质心",
    englishTitle: "K-means assignment and update",
    steps: [
      {
        title: "初始化 K 个中心",
        explanation:
          "叉号是确定性的初始质心，圆点是无标签样本。K 决定允许多少个簇，不能由算法自动解释为真实类别数。",
      },
      {
        title: "Assign 最近中心",
        explanation:
          "每个样本归给欧氏距离最近的中心，连线显示硬分配。目标是样本到所属质心的平方距离之和。",
      },
      {
        title: "Update 组内均值",
        explanation:
          "固定刚才的分配，把每个质心移到组内样本均值。箭头显示实际位移，inertia 用新质心重新计算。",
      },
      {
        title: "Reassign 再分配",
        explanation:
          "用新质心重新寻找最近中心，部分成员可能换组。真实训练重复 assign/update 到收敛，并比较多次初始化。",
      },
    ],
    parameter: {
      label: "簇数量 K",
      min: 2,
      max: 4,
      step: 1,
      initial: 3,
      hint: "比较同一批数据分成 2、3、4 组时的粒度与 inertia。",
    },
    note: "只展示一轮 Lloyd 迭代，固定初始化便于复现；没有宣称已得到收敛解或全局最优。",
    render: KMeansLab,
  },
  "gaussian-mixture-model": {
    title: "密度相加，归属归一化",
    englishTitle: "GMM density and posterior",
    steps: [
      {
        title: "两个高斯 Components",
        explanation:
          "绿 A：μ=−1.2，π=0.45；橙 B：μ=1.4，π=0.55，σ=0.8。滑杆改变 A 的标准差，曲线变宽且峰变低。",
      },
      {
        title: "混合密度 Mixture",
        explanation:
          "虚线是 p(x)=π₁N₁(x)+π₂N₂(x)。这是密度曲线；单个横坐标处的密度值不是落在该点的概率。",
      },
      {
        title: "查询一个样本",
        explanation:
          "固定 x=0.5，分别计算两个加权密度。两者之和给出模型在此位置的总密度。",
      },
      {
        title: "软归属 Posterior",
        explanation:
          "把 A 的加权密度除以总密度，就得到 p(A|x)；B 同理，归属概率和为 1。概率受均值、方差和混合权重共同影响。",
      },
    ],
    parameter: {
      label: "Component A 标准差 σ₁",
      min: 0.4,
      max: 2,
      step: 0.1,
      initial: 1,
      hint: "观察 A 变宽后，x=0.5 的 posterior 如何变化。",
    },
    note: "此实验考察给定参数的 GMM inference，没有拟合数据。EM 的参数学习过程在独立动效中展示。",
    render: GMMLab,
  },
  pca: {
    title: "旋转一根轴，留下最多变化",
    englishTitle: "PCA projection and variance",
    steps: [
      {
        title: "中心化 Center",
        explanation:
          "蓝色样本已减去训练均值，此例均值恰为 (0,0)。量纲不一致时还要考虑训练集内标准化。",
      },
      {
        title: "选择一个方向",
        explanation:
          "绿色单位方向 u=(cosθ,sinθ)。滑动角度改变候选一维子空间；PCA 会从所有方向中寻找最优方向。",
      },
      {
        title: "投影 Project",
        explanation:
          "每点的一维坐标 z=x·u，橙点是重建 zu。虚线垂直于投影轴，长度反映丢失的信息。",
      },
      {
        title: "最大化 Variance",
        explanation:
          "看投影方差占总方差的比例。图中最优角由协方差矩阵求得；一维最大方差方向同时最小化平方重建误差。",
      },
    ],
    parameter: {
      label: "投影方向 θ",
      min: -80,
      max: 80,
      step: 1,
      initial: 25,
      unit: "°",
      hint: "把方向转到接近显示的 PCA 最优角，再与垂直方向比较。",
    },
    note: "八个中心化样本、二维压缩到一维。方差按 n 归一化；解释方差高不保证保留预测标签需要的信号。",
    render: PCALab,
  },
  svm: {
    title: "C 如何改变软间隔的取舍",
    englishTitle: "Soft-margin SVM trade-off",
    steps: [
      {
        title: "线性判别 Score",
        explanation:
          "横坐标是唯一输入特征，高度仅为排版。标签为 ±1，决策分数 f(x)=wx，边界在 x=0。中心附近故意放了两个反常标签。",
      },
      {
        title: "最大化 Margin",
        explanation:
          "间隔边界满足 wx=±1，总宽度为 2/|w|。减小 w 可扩大间隔，但会让更多样本落入间隔或被分错。",
      },
      {
        title: "计算 Hinge penalty",
        explanation:
          "每个点 ξ=max(0,1−ywx)。黑圈表示 ξ>0；分对但落在间隔内的点同样产生 hinge loss。",
      },
      {
        title: "用 C 权衡",
        explanation:
          "对称数据固定 b=0，数值搜索最小化 ½w²+CΣξ。大 C 提高违反间隔的代价；滑杆实时重新求解 w，而非仅改变示意线宽。",
      },
    ],
    parameter: {
      label: "Hinge 惩罚系数 C",
      min: 0.1,
      max: 5,
      step: 0.1,
      initial: 1,
      hint: "从 C=0.1 往上拖，观察实际最优 w 与 margin 的变化。",
    },
    note: "一维线性 soft-margin 示例；w∈[0,4] 以 0.001 网格搜索近似求解。黑圈只标 hinge>0，不等同于完整支持向量集合。",
    render: SVMLab,
  },
  "logistic-regression": {
    title: "从线性分数到概率与梯度",
    englishTitle: "Logistic regression and BCE",
    steps: [
      {
        title: "线性 Logit",
        explanation:
          "先算 z=wx+b，这里 b=−1、查询 x=1.2。z 可以是任意实数，尚不是概率。",
      },
      {
        title: "Sigmoid 概率",
        explanation:
          "用 sigmoid(z) 把实数映射到 (0,1)。调 w 改变曲线；p=0.5 对应 z=0，边界 x=1/w。",
      },
      {
        title: "交叉熵 BCE",
        explanation:
          "查询点标签 y=1，所以 loss=−log p。预测概率越接近 0，正标签受到的惩罚越大。",
      },
      {
        title: "梯度 Update direction",
        explanation:
          "BCE 对 logit 的梯度是 p−y，再乘局部导数 x，得到 ∂L/∂w=(p−y)x。此正样本会推动 w 增大。",
      },
    ],
    parameter: {
      label: "权重 w",
      min: 0.2,
      max: 4,
      step: 0.1,
      initial: 1,
      hint: "比较 w 较小时的犹豫概率与 w 增大后的高置信度。",
    },
    note: "单样本梯度帮助理解计算；实际训练对多个样本求平均，还要验证概率校准与分类阈值。",
    render: LogisticLab,
  },
};
