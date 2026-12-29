import type { LabDefinition, LabProps } from "./types";
import { LabCanvas, VizArrow, VizNode, VizText } from "./LabCanvas";

const blue = "#245fbd",
  teal = "#087f85",
  orange = "#b36425",
  muted = "#60708b";
export function stableSoftmax(logits: number[], temperature = 1) {
  const peak = Math.max(...logits);
  const exps = logits.map((x) => Math.exp((x - peak) / temperature));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((x) => x / sum);
}
export function gaussianKL(mu: number, sigma: number) {
  return 0.5 * (mu * mu + sigma * sigma - 1 - Math.log(sigma * sigma));
}
function plotLine(
  fn: (x: number) => number,
  left: number,
  bottom: number,
  width: number,
  height: number,
) {
  return Array.from(
    { length: 81 },
    (_, i) =>
      `${i ? "L" : "M"}${left + (i * width) / 80},${bottom - height * fn(-3 + (i * 6) / 80)}`,
  ).join(" ");
}

function VAE({ step, value }: LabProps) {
  const mu = 0.8,
    sigma = value,
    epsilon = 0.6,
    z = mu + sigma * epsilon;
  return (
    <LabCanvas
      label={`VAE 重参数化：均值0.8，标准差${sigma.toFixed(2)}，固定噪声0.6，z=${z.toFixed(2)}，KL=${gaussianKL(mu, sigma).toFixed(3)}`}
    >
      <VizText x={25} y={30} size={17} weight={700}>
        VAE · 从一个点，到一个分布
      </VizText>
      <VizNode
        x={25}
        y={58}
        width={120}
        label="输入 x"
        sublabel="Encoder"
        active={step === 0}
      />
      <VizArrow x1={150} y1={86} x2={198} y2={86} active={step === 0} />
      <VizNode
        x={205}
        y={58}
        width={190}
        label={`μ = 0.8 · σ = ${sigma.toFixed(2)}`}
        sublabel="qφ(z | x) = N(μ, σ²)"
        active={step === 1}
      />
      <VizArrow x1={400} y1={86} x2={448} y2={86} active={step >= 2} />
      <VizNode
        x={455}
        y={58}
        width={235}
        label={`z = μ + σε = ${z.toFixed(2)}`}
        sublabel="固定 ε = 0.6 · 便于比较"
        active={step === 2}
      />
      <line x1={55} y1={270} x2={405} y2={270} stroke="#a5b7cc" />
      <path
        d={plotLine(
          (x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI),
          55,
          270,
          350,
          100,
        )}
        fill="none"
        stroke="#9bacbe"
        strokeWidth={3}
        strokeDasharray="5 4"
      />
      <path
        d={plotLine(
          (x) =>
            Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) /
            (sigma * Math.sqrt(2 * Math.PI)),
          55,
          270,
          350,
          100,
        )}
        fill="none"
        stroke={blue}
        strokeWidth={3}
      />
      <circle cx={55 + ((z + 3) * 350) / 6} cy={270} r={7} fill={teal} />
      <VizText x={70} y={300} fill={blue}>
        蓝：q(z|x)　灰虚线：标准正态 prior
      </VizText>
      <VizNode
        x={455}
        y={152}
        width={235}
        label="Decoder → x̂"
        sublabel="重建原始输入"
        active={step === 3}
      />
      <VizText x={463} y={250} fill={teal} weight={700}>
        KL(q ∥ p) = {gaussianKL(mu, sigma).toFixed(3)}
      </VizText>
      <VizText x={463} y={279} size={13}>
        训练同时权衡重建项与 KL 项
      </VizText>
      <VizText x={25} y={337} size={13} fill={muted}>
        改变 σ 会改变采样分布与 KL；示意中 μ 和 ε 固定，未训练解码器。
      </VizText>
    </LabCanvas>
  );
}

export function ganToy(generator: number) {
  const real = 2,
    score = (x: number) => 1 / (1 + Math.exp(-x));
  const fakeProbability = score(generator),
    realProbability = score(real);
  return {
    fakeProbability,
    realProbability,
    discriminatorLoss:
      -Math.log(realProbability) - Math.log(1 - fakeProbability),
    generatorLoss: -Math.log(fakeProbability),
    generatorGradient: fakeProbability - 1,
  };
}
function GAN({ step, value }: LabProps) {
  const m = ganToy(value);
  return (
    <LabCanvas
      label={`GAN 教学样本：生成值${value.toFixed(1)}，判别器D(x)=sigmoid(x)，D(fake)=${m.fakeProbability.toFixed(3)}`}
    >
      <VizText x={25} y={30} size={17} weight={700}>
        GAN · 同一个分数，两种优化目标
      </VizText>
      <VizNode
        x={30}
        y={65}
        width={160}
        label="真实样本 x = 2"
        sublabel="来自 data"
        active={step === 0}
        color={teal}
      />
      <VizNode
        x={30}
        y={159}
        width={160}
        label={`G(z) = ${value.toFixed(1)}`}
        sublabel="拖动生成器的输出"
        active={step === 0}
      />
      <VizArrow
        x1={198}
        y1={94}
        x2={280}
        y2={137}
        active={step === 1}
        color={teal}
      />
      <VizArrow x1={198} y1={188} x2={280} y2={155} active={step === 1} />
      <VizNode
        x={288}
        y={111}
        width={145}
        height={80}
        label="D(x) = sigmoid(x)"
        sublabel="本例固定判别器"
        active={step === 1}
      />
      <VizArrow x1={439} y1={150} x2={485} y2={150} active={step >= 1} />
      <VizText x={500} y={105} fill={teal}>
        D(real) = {m.realProbability.toFixed(3)}
      </VizText>
      <VizText x={500} y={145} fill={blue}>
        D(fake) = {m.fakeProbability.toFixed(3)}
      </VizText>
      <rect x={495} y={164} width={170} height={15} fill="#e0e8f2" rx={4} />
      <rect
        x={495}
        y={164}
        width={170 * m.fakeProbability}
        height={15}
        fill={blue}
        rx={4}
      />
      <VizNode
        x={30}
        y={258}
        width={310}
        label={`D loss = ${m.discriminatorLoss.toFixed(3)}`}
        sublabel="−log D(real) − log(1 − D(fake))"
        active={step === 2}
        color={teal}
      />
      <VizNode
        x={365}
        y={258}
        width={325}
        label={`G loss = ${m.generatorLoss.toFixed(3)}`}
        sublabel="Non-saturating · −log D(fake)"
        active={step === 3}
      />
      <VizText x={25} y={342} size={13} fill={muted}>
        训练 D 时冻结 G；训练 G 时梯度经过 D 回到 G。本图计算一次前向损失。
      </VizText>
    </LabCanvas>
  );
}

const clipScores = [
  [0.85, 0.1, 0.3],
  [0.12, 0.8, 0.2],
  [0.2, 0.22, 0.75],
];
function Clip({ step, value }: LabProps) {
  const probabilities = stableSoftmax(clipScores[0], value);
  return (
    <LabCanvas
      label={`CLIP 图片文字相似度矩阵，temperature=${value.toFixed(2)}，第一张图配对文本概率${probabilities[0].toFixed(3)}`}
    >
      <VizText x={25} y={30} size={17} weight={700}>
        CLIP · 图像和文字在同一个空间相遇
      </VizText>
      <VizNode
        x={25}
        y={60}
        width={165}
        label="图片 → 图像编码器"
        sublabel="image embeddings"
        active={step === 0}
      />
      <VizNode
        x={25}
        y={155}
        width={165}
        label="文本 → 文本编码器"
        sublabel="text embeddings"
        active={step === 1}
        color={teal}
      />
      <VizArrow x1={198} y1={90} x2={263} y2={148} active={step === 2} />
      <VizArrow
        x1={198}
        y1={185}
        x2={263}
        y2={168}
        active={step === 2}
        color={teal}
      />
      <VizText x={290} y={59} size={13}>
        cosine similarity · 合成数值
      </VizText>
      {clipScores.flatMap((row, i) =>
        row.map((s, j) => (
          <g key={`${i}-${j}`}>
            <rect
              x={289 + j * 53}
              y={78 + i * 53}
              width={48}
              height={48}
              fill={
                i === j
                  ? `rgba(8,127,133,${0.25 + s * 0.55})`
                  : `rgba(36,95,189,${s * 0.7})`
              }
              stroke={i === j ? teal : "#d1dfed"}
              strokeWidth={step >= 2 && i === j ? 3 : 1}
            />
            <VizText
              x={313 + j * 53}
              y={107 + i * 53}
              anchor="middle"
              weight={700}
            >
              {s.toFixed(2)}
            </VizText>
          </g>
        )),
      )}
      <VizText x={486} y={89} weight={700}>
        第 1 张图 → 文本概率
      </VizText>
      {probabilities.map((p, i) => (
        <g key={i}>
          <VizText x={485} y={122 + i * 45} size={12}>
            {["匹配描述", "不匹配 A", "不匹配 B"][i]}
          </VizText>
          <rect
            x={487}
            y={129 + i * 45}
            width={150}
            height={11}
            fill="#e1eaf4"
          />
          <rect
            x={487}
            y={129 + i * 45}
            width={p * 150}
            height={11}
            fill={i === 0 ? teal : blue}
          />
          <VizText x={675} y={139 + i * 45} anchor="end" size={12}>
            {p.toFixed(2)}
          </VizText>
        </g>
      ))}
      <VizText x={33} y={275} fill={teal} weight={700}>
        配对位于对角线；训练同时优化 image→text 和 text→image。
      </VizText>
      <VizText x={33} y={310}>
        行 softmax(S/τ) · τ = {value.toFixed(2)} · 第 1 行 loss ={" "}
        {(-Math.log(probabilities[0])).toFixed(3)}
      </VizText>
      <VizText x={25} y={340} size={13} fill={muted}>
        温度改变概率分布，保持本例相似度及排序不变；高分不等于已校准的真实概率。
      </VizText>
    </LabCanvas>
  );
}

const machines = [
  { id: "A", day: 15, group: "训练" },
  { id: "B", day: 45, group: "验证" },
  { id: "C", day: 100, group: "测试" },
];
function cohortLabels(horizon: number) {
  return machines.map(({ day }) => Number(day <= horizon));
}
function Cohort({ step, value }: LabProps) {
  const x = (day: number) => 102 + day * 1.54;
  const labels = cohortLabels(value);
  const count = labels.reduce((a, b) => a + b, 0);
  const comments = [
    "D 只有 5 天历史，未达到 60 天的要求。改变 H 不会让 D 入组。",
    "蓝色是可回看的时间。第 −2 天的记录若到第 1 天才上传，仍然不能用。",
    value === 45
      ? "B 在最后一天发生故障。右端点计入，B 的标签是 1。"
      : value < 45
        ? "B 的故障还在窗口外。把 H 增加到 45 天再看。"
        : value < 100
          ? "B 已在窗口内。第 100 天才故障的 C 仍然记 0。"
          : "三台都在窗口内。这时没有阴性，无法检验区分正负的能力。",
    "示意按设备分组。同一台设备的所有记录留在同一组。每组一台仅供读图，不能估计模型性能。",
  ];
  return (
    <div className="cohort-time" role="region" aria-label="预测窗口与设备标签">
      <svg
        viewBox="0 0 316 231"
        role="img"
        aria-label={`第 0 天预测，回看 60 天，等待 0 天，观察 ${value} 天。A、B、C 标签分别是 ${labels.join("、")}。`}
      >
        <rect
          x={x(-60)}
          y="43"
          width={x(0) - x(-60)}
          height="141"
          fill={step === 1 ? "#c8defa" : "#e6effb"}
        />
        <rect
          x={x(0)}
          y="43"
          width={x(value) - x(0)}
          height="141"
          fill="#d3eee8"
          className="cohort-band"
        />
        <VizText x={9} y={24} size={15} fill={blue}>
          历史 60 天
        </VizText>
        <VizText x={111} y={24} size={15} fill="#11635a">
          故障窗口 (0, {value}] 天
        </VizText>
        <path
          d={`M${x(value)} 38V45 M${x(value)} 72V91 M${x(value)} 118V137 M${x(value)} 164V189`}
          stroke="#137568"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <path d="M102 35V189" stroke="#984116" strokeWidth={2.5} />
        {machines.map(({ id, day, group }, i) => {
          const y = 76 + 46 * i,
            hit = labels[i] === 1;
          return (
            <g key={id}>
              <VizText x={17} y={y + 5} weight={700} size={16}>
                {id} · {step === 3 ? group : `${day} 天`}
              </VizText>
              <path d={`M102 ${y} H${x(120)}`} stroke="#8ca4b4" />
              <circle
                cx={x(day)}
                cy={y}
                r={7}
                stroke={hit ? "#11635a" : "#596e86"}
                strokeWidth="2.5"
                fill={hit ? "#11635a" : "white"}
              />
              <VizText
                x={x(day)}
                y={y - 12}
                anchor="middle"
                weight={700}
                size={16}
              >
                {step === 3 ? `${day} 天` : labels[i]}
              </VizText>
            </g>
          );
        })}
        {[-60, 0, 30, 60, 90, 120].map((t) => (
          <VizText
            key={t}
            x={x(t)}
            y={205}
            anchor={t === -60 ? "start" : "middle"}
            size={14}
          >
            {t}
          </VizText>
        ))}
        <VizText x={102} y={226} fill="#984116" anchor="middle" weight={700}>
          预测日
        </VizText>
        <VizText x={300} y={226} anchor="end">
          天
        </VizText>
      </svg>
      <div>
        <strong>窗口内故障 {count} / 3 台</strong>
        <p>圆点标出故障日。实心计入，空心不计。绿色区域从预测日之后开始。</p>
        <p>{comments[step]}</p>
      </div>
    </div>
  );
}

const records = [
  { name: "既往记录", day: -40 },
  { name: "基线检查", day: -10 },
  { name: "治疗反应", day: 5 },
  { name: "出院编码", day: 30 },
];
function auditTimes(cutoff: number) {
  return records.map(
    (r) =>
      ({
        ...r,
        state: r.day > cutoff ? "未纳入" : r.day > 0 ? "泄漏" : "可用",
      }) as const,
  );
}

function Leakage({ step, value }: LabProps) {
  const rows = auditTimes(value);
  const x = (day: number) => 99 + (day + 40) * 1.99;
  const colors = { 未纳入: "#57697f", 泄漏: "#a14315", 可用: "#146656" };
  const alerts = rows.filter((r) => r.state === "泄漏");
  const guide = [
    "四个点是报告首次可读的日期。蓝色虚线是查询截止日，橙色底纹是做预测时还看不到的未来。",
    alerts.length
      ? alerts.map((r) => r.name).join("和") +
        "在预测时还不可用。把截止日退回 0。"
      : "这次没有选入未来信息。仍要核对数据库有没有事后补写的字段。",
    "再看预处理。训练集的 2、4 给出均值 3。混入测试值 12 后均值变成 6，即使没看标签也用到了测试数据。",
    "最后按对象查重。若要预测新患者，同一人的历史和复诊不能分到训练和测试两边。",
  ];
  return (
    <div
      className="cohort-time"
      role="region"
      aria-label="比较四条记录的可用日期与截止日"
    >
      <svg
        viewBox="0 0 316 219"
        role="img"
        aria-label={`预测日 0，截止日 ${value}。${rows.map((r) => r.name + "在第" + r.day + "天" + r.state).join("，")}`}
      >
        <rect
          x={x(0)}
          y="45"
          width={x(30) - x(0)}
          height="158"
          fill="#fff0df"
        />
        <VizText x={7} y={17} weight={700}>
          首次可用日
        </VizText>
        <VizText x={x(0)} y={17} anchor="middle" fill="#963f19">
          预测日
        </VizText>
        {[-40, -20, 0, 15, 30].map((day) => (
          <VizText key={day} x={x(day)} y={37} anchor="middle">
            {day}
          </VizText>
        ))}
        <path d={`M${x(0)} 43V203`} stroke="#af5626" strokeWidth={2.5} />
        <path
          d={`M${x(value)} 43V203`}
          stroke={blue}
          strokeWidth={2.5}
          strokeDasharray="5 3"
        />
        {rows.map(({ name, day, state }, i) => {
          const y = 65 + 40 * i;
          return (
            <g key={day}>
              <VizText x={6} y={y + 5} size={15}>
                {name}
              </VizText>
              <path d={`M99 ${y}H${x(30)}`} stroke="#abc0cd" />
              <circle
                cx={x(day)}
                cy={y}
                r={6}
                stroke={colors[state]}
                strokeWidth="2"
                fill={state === "未纳入" ? "white" : colors[state]}
              />
              <VizText
                x={308}
                y={y + 5}
                anchor="end"
                fill={colors[state]}
                weight={700}
                size={15}
              >
                {state}
              </VizText>
            </g>
          );
        })}
      </svg>
      <div>
        <strong>截止日 {value} 天 · 预测日始终为 0</strong>
        <p>{guide[step]}</p>
        <p>填实的点已纳入，空心点尚未纳入。截止日当天也算。</p>
      </div>
    </div>
  );
}

const calibrationLogits = [1.8, 0.6, -0.3];
function Calibration({ step, value }: LabProps) {
  const logits = calibrationLogits,
    probs = stableSoftmax(logits, value),
    original = stableSoftmax(logits);
  return (
    <LabCanvas
      label={`Temperature scaling：温度${value.toFixed(2)}，最大概率由${original[0].toFixed(3)}变为${probs[0].toFixed(3)}，最高类别不变。`}
    >
      <VizText x={25} y={30} size={17} weight={700}>
        Calibration · 同一个样本内，类别顺序不变
      </VizText>
      <VizNode
        x={35}
        y={59}
        width={170}
        label="冻结原模型"
        sublabel="logits [1.8, 0.6, −0.3]"
        active={step === 0}
      />
      <VizArrow x1={211} y1={89} x2={266} y2={89} active={step === 1} />
      <VizNode
        x={274}
        y={59}
        width={170}
        label={`logits / T · T=${value.toFixed(2)}`}
        sublabel="T > 0"
        active={step === 1}
      />
      <VizArrow x1={450} y1={89} x2={505} y2={89} active={step === 2} />
      <VizNode
        x={512}
        y={59}
        width={170}
        label="softmax → 概率"
        sublabel="仍预测类别 A"
        active={step === 2}
      />
      {probs.map((p, i) => (
        <g key={i}>
          <rect
            x={110 + i * 210}
            y={270 - original[i] * 140}
            width={45}
            height={original[i] * 140}
            rx={4}
            fill="#acbad0"
          />
          <rect
            x={162 + i * 210}
            y={270 - p * 140}
            width={45}
            height={p * 140}
            rx={4}
            fill={blue}
          />
          <VizText
            x={133 + i * 210}
            y={258 - original[i] * 140}
            anchor="middle"
            size={13}
          >
            {original[i].toFixed(2)}
          </VizText>
          <VizText
            x={184 + i * 210}
            y={258 - p * 140}
            anchor="middle"
            size={13}
            fill={blue}
          >
            {p.toFixed(2)}
          </VizText>
          <VizText x={158 + i * 210} y={295} anchor="middle">
            类别 {"ABC"[i]}
          </VizText>
        </g>
      ))}
      <VizText x={40} y={323} fill={muted} size={13}>
        灰色：原始 T=1　蓝色：当前 T　·　只展示一个样本的输出
      </VizText>
      <VizText x={40} y={345} size={13} fill={step === 3 ? orange : muted}>
        用单独的校准集选 T，再用独立测试集检查概率是否更可靠。
      </VizText>
    </LabCanvas>
  );
}

export const generativeDataLabs: Record<string, LabDefinition> = {
  "autoencoder-vae": {
    title: "VAE 的随机性从哪里来？",
    englishTitle: "VAE · Reparameterization",
    parameter: {
      label: "潜变量标准差 σ",
      min: 0.3,
      max: 1.6,
      step: 0.1,
      initial: 0.8,
      hint: "固定均值 μ=0.8 与同一 ε=0.6，只改变分布的宽度。",
    },
    render: VAE,
    steps: [
      {
        title: "编码成分布参数",
        explanation:
          "VAE encoder 输出 μ 和 σ（常输出 log variance），描述近似后验 qφ(z|x)，不同于普通自编码器的单一编码。",
      },
      {
        title: "观察分布的宽度",
        explanation:
          "σ 较大时同一输入可产生更分散的潜变量；蓝色曲线是 q，灰色是标准正态先验。",
      },
      {
        title: "重参数化采样",
        explanation:
          "把随机性写成 ε∼N(0,I)，计算 z=μ+σε，让梯度能沿 μ、σ 传播。本图固定 ε，便于比较参数。",
      },
      {
        title: "重建加 KL 约束",
        explanation:
          "decoder 根据 z 重建 x；负 ELBO 包含重建项和 KL(q∥p)。图中只计算一维高斯 KL，没有展示训练效果。",
      },
    ],
    note: "一维高斯教学模型；曲线与 KL 是实际公式计算，重建图像未进行模型推理。",
  },
  gan: {
    title: "生成器和判别器怎样互相学习？",
    englishTitle: "GAN · Adversarial objectives",
    parameter: {
      label: "生成器输出 G(z)",
      min: -3,
      max: 3,
      step: 0.1,
      initial: -1,
      hint: "固定 D(x)=sigmoid(x)，查看同一个生成值怎样改变 D 与 G 的损失。",
    },
    render: GAN,
    steps: [
      {
        title: "准备真实和生成样本",
        explanation:
          "真实数据来自 data distribution，生成器把噪声 z 映射为 G(z)。这里用一维数值表示一个样本。",
      },
      {
        title: "判别器打分",
        explanation:
          "D 输出样本来自真实数据的分数。本例固定 D(x)=sigmoid(x)，拖动 G(z) 会即时改变 D(fake)。",
      },
      {
        title: "更新判别器",
        explanation:
          "固定 G，最小化 −log D(real)−log(1−D(fake))，分别提高真实分数、降低生成分数。",
      },
      {
        title: "更新生成器",
        explanation:
          "固定 D 的参数，梯度经过 D 回传给 G。图中用常见 non-saturating loss −log D(G(z))；真实训练交替更新二者。",
      },
    ],
    note: "这是固定判别器的一次损失计算；降低这一个样本的 G loss 不代表生成分布已逼近真实分布。",
  },
  clip: {
    title: "图像和文字怎样学会匹配？",
    englishTitle: "CLIP · Cross-modal similarity",
    parameter: {
      label: "温度 τ",
      min: 0.05,
      max: 1,
      step: 0.05,
      initial: 0.2,
      hint: "降低 τ 会让同一组相似度的 softmax 更尖锐，观察正例概率和负例竞争。",
    },
    render: Clip,
    steps: [
      {
        title: "分别编码图像和文字",
        explanation:
          "图像编码器读取图片，文本编码器读取描述。先把两类表示投影到同一维度并归一化。",
      },
      {
        title: "构建相似度矩阵",
        explanation:
          "batch 中每张图与每段文字计算余弦相似度。本例的对角线是已知配对，非对角线作为其他候选。",
      },
      {
        title: "按温度计算分布",
        explanation:
          "对相似度除以温度后做 softmax；较低温度让分布更集中。图中展示第一张图对所有文字的概率。",
      },
      {
        title: "双向对比，再迁移",
        explanation:
          "训练通常平均图→文和文→图的交叉熵。零样本分类时，把候选类别写成文本，再比较相似度；模型不在这一步更新。",
      },
    ],
    note: "合成相似度用于演示；高相似度和尖锐 softmax 都不保证下游正确率或概率校准。",
  },
  "cohort-design": {
    title: "预测窗口怎样改变学习任务？",
    englishTitle: "Cohort · Index date and windows",
    parameter: {
      label: "结局观察期 horizon",
      min: 15,
      max: 120,
      step: 15,
      initial: 60,
      unit: "天",
      hint: "拖动预测日之后的观察窗口，看哪些已记录事件被计入标签。",
    },
    readoutHeading: "标签 · 1 表示窗口内发生故障",
    readout: (value) =>
      machines.map(({ id, day }, i) => ({
        label: id + " · 第 " + day + " 天",
        value: String(cohortLabels(value)[i]),
      })),
    render: Cohort,
    steps: [
      {
        title: "按规则入组",
        explanation:
          "A、B、C 都有 60 天历史。D 历史不足，不能仅凭未来是否故障来决定纳入它。",
      },
      {
        title: "固定预测日",
        explanation:
          "第 0 天做决定。特征取第 −60 至 −1 天发生、到第 0 天已经获知的信息。",
      },
      {
        title: "观察故障日",
        explanation:
          "这里 Gap 为 0。第 0 天不算，最后一天算。观察时间越长，问题本身也随之改变。",
      },
      {
        title: "按设备切分",
        explanation:
          "同一设备不能跨组。真实评估还需要更多设备，并根据目标场景做时间或地点验证。",
      },
    ],
    note: "合成设备时间线。下面的手算沙盒独立使用 8 次虚构就诊，初始 H 为 30 天，Gap 同样为 0。留意其中未完整随访的记录。",
  },
  "data-leakage": {
    title: "未来信息是怎样混进训练的？",
    englishTitle: "Data leakage · Availability timeline",
    parameter: {
      label: "特征截断时间 cutoff",
      min: -40,
      max: 30,
      step: 5,
      initial: 0,
      unit: "天",
      hint: "预测发生在第 0 天；把 cutoff 移到右边，观察未来信息何时被误纳入。",
    },
    readoutHeading: "按可用日筛选 · 只检查时间泄漏",
    readout: (value) => {
      const rows = auditTimes(value);
      const n = (state: string) => rows.filter((r) => r.state === state).length;
      return [
        { label: "已纳入", value: String(4 - n("未纳入")) },
        { label: "其中可用", value: String(n("可用")) },
        { label: "其中泄漏", value: String(n("泄漏")) },
      ];
    },
    render: Leakage,
    steps: [
      {
        title: "列出信息可用时间",
        explanation:
          "为每个候选特征记录实际可得时间，而不只看数据库写入日期。这里列出既往记录、基线检查、治疗反应和出院编码。",
      },
      {
        title: "排除未来信号",
        explanation:
          "对于第 0 天的预测，治疗反应和出院信息属于未来。选入橙色区域里的记录就会泄漏。",
      },
      {
        title: "训练范围内拟合",
        explanation:
          "scaler、imputer、feature selector 都只在训练集 fit，在验证/测试集 transform；交叉验证每折都要重新 fit。",
      },
      {
        title: "重新检查泛化",
        explanation:
          "修正时点后，还要排查同一实体重复、标签代理及调参用到测试集。用隔离的测试数据重新评估。",
      },
    ],
    note: "计数只检查本图的时间可用性；没有泄漏时点不等于整个数据流程已无泄漏。",
  },
  "calibration-uncertainty": {
    title: "调低信心，预测类别会变吗？",
    englishTitle: "Calibration · Temperature scaling",
    parameter: {
      label: "温度 T",
      min: 0.5,
      max: 3,
      step: 0.1,
      initial: 1,
      hint: "T 越大，三类概率越接近。同一个样本内，类别 A 始终排第一。",
    },
    readoutHeading: "单条预测 · 先用原始分数除以 T，再经 Softmax 得到概率",
    readout: (value) => {
      const probabilities = stableSoftmax(calibrationLogits, value);
      return probabilities.map((p, i) => ({
        label: `类别 ${"ABC"[i]} · 分数 ${(calibrationLogits[i] / value).toFixed(2)}`,
        value: (100 * p).toFixed(2) + "%",
      }));
    },
    render: Calibration,
    steps: [
      {
        title: "冻结模型的 logits",
        explanation:
          "Logits 是转成概率前的原始分数。新例子中 A、B、C 分别为 1.8、0.6、−0.3。T = 1 时不缩放，A 的概率约为 70%。",
      },
      {
        title: "用正温度缩放",
        explanation:
          "三项都除以 T。例如 T = 2 时，分数变为 0.9、0.3、−0.15。Softmax 先对每项取指数，再除以三项指数的总和。",
      },
      {
        title: "比较概率变化",
        explanation:
          "灰柱是 T = 1 的原始概率，蓝柱是当前值。T = 0.5 时 A 约占 90%，T = 2 时约占 53%。若真实类别是 B，两次都没猜对。",
      },
      {
        title: "独立验证校准",
        explanation:
          "在单独的校准集上选温度，固定后再拿独立测试集重画可靠性图。检查高信心的样本是否真的经常答对，也要分时段复查。",
      },
    ],
    note: "单条预测能展示信心怎样变化。要判断校准是否改善，还需要一批带真实标签的独立样本。",
  },
};
