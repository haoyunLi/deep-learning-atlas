import {
  type CompleteLabMap,
  metric,
  line,
  matrix,
  fmt,
  sigmoid,
  softmax,
  mean,
  sum,
} from "./types";
import { make, control, stage, binaryEntropy, sq, range } from "./mlHelpers";
export const mlTrainingLabs: CompleteLabMap = {
  "learning-paradigms": make(
    "learning-paradigms",
    "这次走的路线，下次还会选吗？",
    "只剩两条路线，这次选了路线 1。模型的原始分数 θ 从 0.5 起步，步长固定为 0.1。A 衡量这次选择比当前策略在同一情境下的平均表现好多少。",
    control(
      "相对表现 Advantage A",
      -2,
      2,
      0.25,
      1,
      "正数表示好于预期，负数表示低于预期。离 0 越远，这一次更新越大。",
    ),
    (a) => {
      const p = sigmoid(0.5),
        gs = p - 1,
        gc = 1,
        gr = -a * (1 - p),
        updates = [0.5 - 0.1 * gs, 0.5 - 0.1 * gc, 0.5 - 0.1 * gr];
      const before = fmt(p * 100, 2) + "%";
      const after = fmt(sigmoid(updates[2]) * 100, 2) + "%";
      return {
        interpretation:
          a === 0
            ? `表现符合预期。θ 仍为 0.5，再选路线 1 的概率保持在 ${before}。`
            : `θ 从 0.5 ${a > 0 ? "升" : "降"}至 ${fmt(updates[2])}。再选路线 1 的概率从 ${before} ${a > 0 ? "升" : "降"}至 ${after}。`,
        stages: [
          stage(
            "共享输出",
            "先把两个选择的分数设为 0.5 和 0。用上节的 Softmax 算路线 1 的概率，化简后就是 Sigmoid。三种更新共用这个起点。",
            `p = exp(0.5) / (exp(0.5) + 1) = σ(0.5) ≈ ${fmt(p)}`,
            ["P(action=1)", "P(action=0)"],
            [p, 1 - p],
            "probability",
          ),
          stage(
            "定义反馈",
            "有监督学习直接给出标签 1。一致性训练希望同一订单两种表示的分数差为 0，本例分数设为 θ 和 −θ。RL 只知道所选动作相对预期的好坏。",
            `y = 1，L_cons = (θ − (−θ))² / 4 = θ²，A = ${a}`,
            ["标签 y", "目标分差", "Advantage"],
            [1, 0, a],
            "signal",
          ),
          stage(
            "计算梯度",
            "有监督用交叉熵，一致性用平方损失。RL 这次只针对选过的路线 1，计算 −A × ln(p) 的梯度。A 取 0 时，只有 RL 的梯度会变为 0。",
            `gSL = p−1 ≈ ${fmt(gs)}，gCons = 2θ = 1，gRL = −(${a}) × (1−p) ≈ ${fmt(gr)}`,
            ["Supervised", "Consistency", "Policy gradient"],
            [gs, gc, gr],
            "gradient",
          ),
          stage(
            "执行一次更新",
            "从原分数减去步长乘梯度。对比三根蓝条，只有 RL 使用了滑块上的 A。橙色轮廓是你保留的参数对照。",
            `θ_new = θ − 0.1 × g。RL 这一项为 0.5 − 0.1 × (${fmt(gr)}) ≈ ${fmt(updates[2])}`,
            ["Supervised θ", "Consistency θ", "RL θ"],
            updates,
            "parameter",
          ),
        ],
        outcomes: [
          metric("RL updated θ", updates[2]),
          metric("RL gradient", gr),
        ],
      };
    },
    {
      use: [
        "模仿过去的选择用历史标签。改进实际派送效果需要看行动之后的结果。",
        "如果同一模型同时学习多个目标，分别记录每项损失的单位和量级。",
      ],
      tune: [
        "先固定步长，比较 A = +1、0、−1 的更新方向，再考虑调整步长。",
        "如果辅助任务主导更新，检查每项梯度的大小。不同单位的损失值不能直接比较。",
      ],
      fail: [
        [
          "Loss 降低但任务变差",
          "两种视图是否保留了相同的订单含义。",
          "换一种数据变换或降低一致性损失的权重，在独立验证集上复查。",
        ],
        [
          "RL 更新方向反了",
          "A 的参照值和正负号，以及是否取了实际选择那条路线的对数概率。",
          "按第 3 步的公式，分别代入 A = +1 和 −1 手算。",
        ],
      ],
      limit: "模拟一次更新，用来比较三种反馈的方向。梯度大小不能给方法排名。",
    },
  ),
  "model-evaluation": make(
    "model-evaluation",
    "改变阈值后，谁会收到迟到提醒？",
    "四笔模拟验证订单。实际迟到记为 1，发出提醒也记为 1。",
    control(
      "Decision threshold",
      0.1,
      0.9,
      0.1,
      0.5,
      "分数 ≥ 阈值就提醒。试试恰好等于 0.7 的第 3 单。",
    ),
    (t) => {
      const ys = [1, 1, 0, 0],
        ps = [0.9, 0.6, 0.7, 0.2],
        pred = ps.map((p) => +(p >= t));
      const counts = { TP: 0, FP: 0, FN: 0, TN: 0 };
      const decisions = ys.map((actual, i) => {
        const predicted = pred[i];
        const outcome: keyof typeof counts = actual
          ? predicted
            ? "TP"
            : "FN"
          : predicted
            ? "FP"
            : "TN";
        counts[outcome]++;
        return { score: ps[i], actual, predicted, outcome };
      });
      const { TP: tp, FP: fp, FN: fn, TN: tn } = counts;
      const acc = (tp + tn) / 4,
        f1 = (2 * tp) / (2 * tp + fp + fn);
      return {
        decisions,
        interpretation: `猜对 ${tp + tn}/4 单。误报 ${fp} 次，漏报 ${fn} 次。误报每次 1 元，漏报每次 5 元，共损失 ${fp + 5 * fn} 元。`,
        stages: [
          stage(
            "固定分数",
            "四单的分数保持不变。s1 到 s4 按订单原来的顺序排列。",
            "scores=[.9,.6,.7,.2]",
            ["s1", "s2", "s3", "s4"],
            ps,
            "score",
          ),
          stage(
            "按阈值提醒",
            "每单分数和阈值比一次。达到阈值记 1，未达到记 0。",
            `阈值 ${fmt(t, 1)} → 提醒 [${pred.join(", ")}]`,
            ["s1", "s2", "s3", "s4"],
            pred,
            "class",
          ),
          stage(
            "按真值计数",
            "行看实际，列看提醒。右上是误报 FP，左下是漏报 FN，另外两格都猜对了。",
            `TN ${tn} + FP ${fp} + FN ${fn} + TP ${tp} = 4`,
            ["TP", "FP", "FN", "TN"],
            [tp, fp, fn, tn],
            "samples",
            matrix(
              ["准时 0", "迟到 1"],
              ["不提醒 0", "提醒 1"],
              [
                [tn, fp],
                [fn, tp],
              ],
              "samples",
            ),
          ),
          stage(
            "计算指标",
            "Accuracy 看全部订单。Recall 只问两笔迟到的订单提醒了几笔。F1 综合 Precision 与 Recall，不计 TN。",
            `Accuracy = (${tp} + ${tn})/4，F1 = ${2 * tp}/(${2 * tp} + ${fp} + ${fn})`,
            ["Accuracy", "Precision", "Recall", "F1"],
            [acc, tp / (tp + fp), tp / 2, f1],
            "fraction",
          ),
        ],
        outcomes: [metric("Accuracy", acc), metric("F1", f1)],
      };
    },
    {
      use: [
        "先固定泛化单位及错误成本，再选择指标与 threshold。",
        "用于核查“更高 Accuracy”是否掩盖了少数类漏检。",
      ],
      tune: [
        "用接近部署场景的验证集，比较各个阈值下的错误数和代价。",
        "误报成本高时提高 threshold，但同步记录 Recall 和绝对漏报数。",
      ],
      fail: [
        [
          "Test 指标随调参不断变好",
          "检查 test 是否参与 threshold 或 feature selection。",
          "重新保留未使用的 evaluation set。",
        ],
        [
          "总体分数高但某 donor 很差",
          "逐 donor 画 confusion matrix，检查支持范围。",
          "使用 group split 并报告分组结果与样本量。",
        ],
      ],
      limit: "四样本算术不能估计真实泛化误差或置信区间。",
    },
  ),
  "domain-shift": make(
    "domain-shift",
    "远程订单多了，每千单会多错几单？",
    "旧城区远程订单占 20%，每千单预计错 160 单。只改变新城区的远程占比。",
    control(
      "远程占比 w · Target B",
      0,
      1,
      0.05,
      0.5,
      "每一格是 5%，相当于把 50 单从一组移到另一组。",
    ),
    (w) => {
      const mass = [1 - w, w];
      const rates = [0.1, 0.4];
      const errors = mass.map((fraction, i) => fraction * rates[i]);
      const risk = sum(errors);
      const source = 0.8 * rates[0] + 0.2 * rates[1];
      const missed = Math.round(risk * 1000);
      const change = missed - Math.round(source * 1000);
      const difference =
        change === 0
          ? "与旧城区持平。"
          : `比旧城区${change > 0 ? "多" : "少"}错 ${Math.abs(change)} 单，错误率${change > 0 ? "高" : "低"} ${Math.abs(change) / 10} 个百分点。`;
      return {
        errorGroups: ["A 近程", "B 远程"].map((label, i) => ({
          label,
          orders: Math.round(1000 * mass[i]),
          rate: rates[i],
          missed: Math.round(1000 * errors[i]),
        })),
        interpretation: `远程占 ${Math.round(w * 100)}%，每千单预计错 ${missed} 单（${missed / 10}%）。${difference}`,
        stages: [
          stage(
            "分配订单",
            "w 是新城区远程订单的占比。两组合计仍是 1,000 单。",
            `A = 1 − ${fmt(w)} = ${fmt(1 - w)}，B = ${fmt(w)}`,
            ["A 近程", "B 远程"],
            mass,
            "订单占比",
          ),
          stage(
            "固定组内错误率",
            "近程每 100 单预计错 10 单，远程每 100 单错 40 单。这一步的图应保持不动。即使某组没有订单，也保留该组的假设值。",
            "rA = 0.1，rB = 0.4",
            ["A 近程", "B 远程"],
            rates,
            "组内错误率",
          ),
          stage(
            "算各组贡献",
            "各组占比乘以组内错误率，得到该组错单占全部订单的比例。现在两根柱子可以直接相加。",
            `${fmt(1 - w)} × 0.1 + ${fmt(w)} × 0.4 = ${fmt(errors[0])} + ${fmt(errors[1])} = ${fmt(risk)}`,
            ["A 近程", "B 远程"],
            errors,
            "占全部订单的比例",
          ),
          stage(
            "比较两个城区",
            "旧城区固定为 16%。新城区的错误率减去 16% 得到较旧城区的变化。图中对照来自你固定的滑块位置。",
            `Risk = ${missed} / 1000 = ${fmt(risk)}，较旧城区 ${fmt(risk - source)}`,
            ["旧城区", "新城区"],
            [source, risk],
            "总体错误率",
          ),
        ],
        outcomes: [
          metric("新城区错误率", risk),
          metric("较旧城区变化", risk - source),
        ],
      };
    },
    {
      use: [
        "部署人群与验证 Cohort 构成不同时，按时间、设备或站点分别计算错误率。",
        "先假设组内错误率稳定，用新占比估算总体错误率，再和新样本的实测值比较。",
      ],
      tune: [
        "先按业务问题选少量分组，同时报告每组样本数。小组的错误率容易受偶然事件影响。",
        "若重加权后仍解释不了变化，检查 P(Y|X) 和标签流程而非继续调 weights。",
      ],
      fail: [
        [
          "总体下降但各组没降",
          "核对各组占比和加权公式。",
          "同时发布 standardized 与 observed-population 指标。",
        ],
        [
          "缺少目标标签却声称性能没变",
          "无标签 drift 不能验证 conditional risk。",
          "抽取代表性标注或推迟性能结论。",
        ],
      ],
      limit: "本例只改变分组比例，真实数据中的组内错误率也可能改变。",
    },
  ),
  "external-validation": make(
    "external-validation",
    "迟到少了，为什么误报反而多了？",
    "每次看 1,000 单。假设迟到单中有 80% 收到提醒，准时单中也有 10% 收到提醒。",
    control(
      "实际迟到率 · Prevalence",
      0.05,
      0.95,
      0.05,
      0.2,
      "向右一格，换到迟到单多 50、准时单少 50 的一批订单。提醒阈值保持不变。",
    ),
    (r) => {
      // At the 5-point slider ticks all expected counts are whole orders.
      const late = Math.round(1000 * r),
        onTime = 1000 - late;
      const tp = (late * 8) / 10,
        fp = onTime / 10,
        fn = late - tp,
        tn = onTime - fp;
      const total = tp + fp,
        ppv = tp / total;
      return {
        alerts: { tp, fp, fn, tn },
        interpretation: `PPV = ${tp} / ${total} ≈ ${fmt(100 * ppv, 1)}%。${fp > tp ? "准时单占比很高，即使只误报其中一成，误报也多于命中。" : "准时单越少，其中一成带来的误报就越少。"}`,
        stages: [
          stage(
            "先分真实结果",
            "只看事后记录。两组加起来应当恰好是 1,000 单。",
            `迟到 = 1,000 × ${fmt(r, 2)} = ${late}，准时 = 1,000 − ${late} = ${onTime}`,
            ["迟到", "准时"],
            [late, onTime],
            "订单数",
          ),
          stage(
            "各组发几条提醒",
            "每一组分别算。迟到单里没收到提醒的是漏报，准时单里没收到提醒的是正确放行。",
            `命中 = ${late} × 80% = ${tp}，误报 = ${onTime} × 10% = ${fp}`,
            ["命中 TP", "误报 FP", "漏报 FN", "放行 TN"],
            [tp, fp, fn, tn],
            "订单数",
          ),
          stage(
            "只数发出的提醒",
            "用户关心收到的提醒有多可信。没有发出的提醒不进入分母，所以漏报和正确放行都不计入。",
            `PPV = ${tp} / (${tp} + ${fp}) = ${tp} / ${total} ≈ ${fmt(100 * ppv, 1)}%`,
            ["命中 TP", "误报 FP"],
            [tp, fp],
            "提醒数",
          ),
          stage(
            "同一分子换分母",
            "橙色轮廓是你固定的对照。这里假定两组的提醒比例都能保持，实际验证时两项都要重测。",
            `PPV = ${tp} / ${total} ≈ ${fmt(100 * ppv, 1)}%，TPR = ${tp} / ${late} = 80%`,
            ["PPV", "TPR"],
            [ppv, 0.8],
            "比例",
          ),
        ],
        outcomes: [metric("PPV", ppv), metric("每千单误报数", fp)],
      };
    },
    {
      use: [
        "部署到新地点或新时段前，核对标签定义、可获得的输入和真实事件比例。",
        "用每千单的提醒总数估计复核工作量，用 PPV 估计提醒中有多少比例真的迟到。",
      ],
      tune: [
        "在开发数据上先确定可承受的误报量和漏报代价，据此选阈值。外部验证期间保持阈值不变。",
        "如果实测 TPR 或 FPR 偏离假设，先查每组样本量、阈值、标签定义与输入变化，再评估校准或重训。",
      ],
      fail: [
        [
          "看到外部 PPV 低就重选阈值",
          "检查是否根据这批订单的真实标签改了规则。",
          "单独报告原模型的验证结果。另留一批没有参与阈值选择的样本，复验新版本。",
        ],
        [
          "FPR 很低，复核仍排长队",
          "核对准时单的总量。10% × 950 就有 95 条误报。",
          "加上命中的提醒，再按每日单量换算工作量。若超出人力，在开发集比较候选阈值和漏报数。",
        ],
      ],
      limit: "以上为预期数量。固定阈值并不能保证新城区的 TPR 和 FPR 保持不变。",
    },
  ),
  "class-imbalance": make(
    "class-imbalance",
    "迟到单的权重加到多少，才会发出提醒？",
    "10 单里 2 单迟到，8 单准时。模型看不到订单之间的差别，只能给每单同一个分数。分数 ≥ 0.5 就提醒。",
    control(
      "Positive loss weight w",
      1,
      9,
      0.5,
      3,
      "每单迟到的损失乘 w，准时单的权重固定为 1。试试从 3 调到 4。",
    ),
    (w) => {
      const positive = 2 * w,
        negative = 8,
        r = 2 / 10,
        p = positive / (positive + negative),
        lp = -(positive / 10) * Math.log(p),
        ln = -(negative / 10) * Math.log(1 - p);
      return {
        interpretation: `最优分数 ${positive} / (${positive} + 8) ≈ ${fmt(p * 100, 2)}%。实际迟到率仍是 20%。${p >= 0.5 ? "发出 10 条提醒，命中 2 单，误报 8 单。" : "没有发出提醒，漏掉 2 单。"}`,
        stages: [
          stage(
            "数实际订单",
            "分母是全部 10 单。无论怎样调 w，迟到和准时的订单数都不变。要算 Recall，分母才换成实际迟到的 2 单。",
            "Prevalence = 2 / (2 + 8) = 20%",
            ["迟到", "准时"],
            [2, 8],
            "单",
          ),
          stage(
            "按类别加权",
            "把每一类的单数乘以每单权重。正类权重合计达到 8 时，两类在损失公式里的系数相同。",
            `迟到 2 × ${w} = ${positive}，准时 8 × 1 = 8`,
            ["迟到", "准时"],
            [positive, negative],
            "权重合计",
          ),
          stage(
            "求最优分数",
            "所有订单共用一个分数时，让加权 Log Loss 最小的分数 p* 就是迟到单的权重占比。与图中的实际迟到率相比，看两者相差多少。",
            `p* = 2w / (2w + 8) = ${positive} / ${positive + negative} ≈ ${fmt(p)}`,
            ["实际迟到率", "最优分数"],
            [r, p],
            "比例",
          ),
          stage(
            "拆开损失",
            "迟到单给真实类别的分数是 p*，准时单是 1 − p*。分别取负自然对数、乘权重合计，再除以原来的 10 单。两根柱子相加就是平均损失。",
            `L = [−${positive} ln(p*) − 8 ln(1−p*)] / 10 ≈ ${fmt(lp + ln)}`,
            ["迟到项", "准时项"],
            [lp, ln],
            "nats",
          ),
        ],
        outcomes: [metric("最优分数 p*", p), metric("p* − 迟到率", p - r)],
      };
    },
    {
      use: [
        "如果模型已能把迟到单排在前面，先在验证集试几个提醒阈值，记录找回几单、误报几单。",
        "如果训练中迟到单对更新影响很小，再比较 Class Weighting 和重采样。这里所有订单同分，调权重也无法把迟到单单独挑出来。",
      ],
      tune: [
        "先用 w = 1 训练，再分别试 3 和 5。用相同的验证集，对比同一误报预算下能找回的迟到单数。",
        "若还要把分数当概率，按上一课检查 Calibration 和负对数似然 NLL。需要校准时另留数据拟合。",
      ],
      fail: [
        [
          "加权后分数普遍偏高",
          "按预测分数分组，比较每组平均分数与实际迟到率。",
          "需要更少误报时调整阈值。需要可信概率时在代表实际订单的数据上重新校准，再用独立数据复核。",
        ],
        [
          "少数类验证指标忽高忽低",
          "看有多少独立正例，抽查难例的标签。若只有 2 单迟到，多找回 1 单就会让 Recall 提高 50 个百分点。",
          "增加独立标注，报告样本数和不确定区间。重复采样同一条记录不会增加独立证据。",
        ],
      ],
      limit:
        "每次调参都直接算出这个简化模型的最优解。真实模型还会受输入特征、正则化和训练过程影响。",
    },
  ),
  "batch-normalization": make(
    "batch-normalization",
    "只换第四张图，第一张图的输出也会变吗？",
    "同一通道的四个激活值是 [1, 2, 3, b]。训练时用这批数计算均值和方差。评估对照假设模型已经保存了均值 2、方差 1。",
    control(
      "第四个值 b",
      0,
      10,
      0.5,
      4,
      "调的是第四张图。前面三张图的输入保持为 1、2、3。",
    ),
    (b) => {
      const x = [1, 2, 3, b],
        m = mean(x),
        center = x.map((v) => v - m),
        squares = center.map(sq),
        v = mean(squares),
        train = center.map((c) => c / Math.sqrt(v + 1e-5)),
        infer = x.map((v) => (v - 2) / Math.sqrt(1 + 1e-5));
      return {
        interpretation: `第一张图的输入始终是 1。这一批的均值是 ${m}，方差是 ${v}。训练输出约 ${fmt(train[0])}，评估对照始终约为 −1。`,
        stages: [
          stage(
            "同一通道的四个值",
            "每张图对应一个值。把四个值加起来除以 4，就是这批图的平均水平。",
            `μ = (1 + 2 + 3 + ${b}) / 4 = ${m}`,
            ["x1", "x2", "x3", "x4"],
            x,
            "激活值",
          ),
          stage(
            "减去平均值",
            `图上是四个差值。第一张图的差值是 1 − ${m} = ${center[0]}。把每个差值平方，再求平均，就得到训练这一步要用的方差。`,
            `v = (${squares.join(" + ")}) / 4 = ${v}`,
            ["x1−μ", "x2−μ", "x3−μ", "x4−μ"],
            center,
            "差值",
          ),
          stage(
            "除以标准差",
            "用同一分母缩放四个差值。为了避免除以零，开平方前给方差加上 ε。第四个值既能改变前一步的均值，也能改变这一步的分母。",
            `z₁ = ${center[0]} / √(${v} + 0.00001) ≈ ${fmt(train[0])}`,
            ["z1", "z2", "z3", "z4"],
            train,
            "标准化值",
          ),
          stage(
            "切到评估模式",
            "这里只看第一张图。Train 用刚算出的均值和方差，Eval 用事先保存的 2 和 1。只要保存值和输入不变，换同批的其他图就不会改变这个评估结果。",
            `Train ≈ ${fmt(train[0])}，Eval = (1 − 2) / √(1 + 0.00001) ≈ −1`,
            ["Train x₁", "Eval x₁"],
            [train[0], infer[0]],
            "输出",
          ),
        ],
        outcomes: [
          metric("Train x₁", train[0]),
          metric("Eval x₁", infer[0]),
          metric("Batch 方差", v),
        ],
      };
    },
    {
      use: [
        "卷积网络中，每个通道有足够多且能代表实际数据的值时，可以用 BatchNorm 帮助训练。",
        "若每批只有同一个患者的几个相似图块，可比较不跨样本统计的 GroupNorm。处理文本时，下一课的 LayerNorm 能让每个 Token 独立计算。",
      ],
      tune: [
        "先沿用 PyTorch 默认 ε = 0.00001 和 momentum = 0.1。前者保护分母，后者控制新统计量在历史记录中占的比例。",
        "小数据微调时，比较保留原统计量与用新训练数据更新两种方案。记下每张 GPU 分到多少样本，固定验证集比较。",
      ],
      fail: [
        [
          "同一张图单独预测和混在一批里预测不一样",
          "固定预处理，确认已调用 model.eval()，且创建 BN 层时启用了 track_running_stats。",
          "用相同权重和已保存的统计量复测。仅用 torch.no_grad() 关闭梯度记录，BN 仍可能在训练模式。",
        ],
        [
          "小批量训练时输出忽高忽低",
          "对比各批次的通道方差，检查是否每批都集中在同一个来源。",
          "在训练集内打散来源，或增加每次前向计算的样本数。梯度累积不会合并多次前向计算的 BN 统计量。",
        ],
      ],
      limit:
        "四步对照固定评估统计量。缩放系数 γ = 1，偏移量 β = 0，防止除零的 ε = 0.00001。",
    },
  ),
  "layer-normalization": make(
    "layer-normalization",
    "只改 A 行的最后一项，B 行的输出会变吗？",
    "Token A 的三个特征为 [1, 3, b]，Token B 为 [2, 4, 6]。两行分别做 LayerNorm（LN）。最后一步只取 A 行，对比两种算法。",
    control(
      "第一个 Token 的第三个特征 b",
      0,
      10,
      0.5,
      5,
      "先试 2，再试 5。注意看 A 行的第二项，再去第 3 步核对两行。",
    ),
    (b) => {
      const rows = [
          [1, 3, b],
          [2, 4, 6],
        ],
        tokens = ["Token A", "Token B"],
        features = ["特征 1", "特征 2", "特征 3"],
        ms = rows.map(mean),
        centered = rows.map((r, i) => r.map((v) => v - ms[i])),
        squares = centered.map((r) => r.map(sq)),
        vs = squares.map(mean),
        denominators = vs.map((v) => Math.sqrt(v + 1e-5)),
        zs = centered.map((r, i) => r.map((v) => v / denominators[i])),
        meanSquare = mean(rows[0].map(sq)),
        rmsDenominator = Math.sqrt(meanSquare + 1e-5),
        rms = rows[0].map((v) => v / rmsDenominator);
      return {
        interpretation:
          b === 5
            ? "B 的每一项都比 A 大 1。减去各行均值后两行相同，所以第一项的 LN 输出都约为 −1.2247。"
            : b === 2
              ? "看 A 的第二项，它从默认的 0 变成了 +1.2247。第一项看似没变，但 ε 使它与默认读数相差约 0.000007。B 的输入没变，输出也完全没变。"
              : `A 的第一项仍是 1，行均值变为约 ${fmt(ms[0])}，第一项的 LN 输出约为 ${fmt(zs[0][0])}。B 仍用自己的均值 4 和方差 8/3，第一项始终约为 −1.2247。`,
        stages: [
          stage(
            "每行各算均值",
            "沿一行从左往右读。三个特征共用一个均值，下一行重新计算。图里是原始输入。",
            `A 的均值 = (1 + 3 + ${b}) / 3 ≈ ${fmt(ms[0])}，B 的均值 = (2 + 4 + 6) / 3 = 4`,
            ["A 均值", "B 均值"],
            ms,
            "均值",
            matrix(tokens, features, rows, "输入值"),
          ),
          stage(
            "减均值求方差",
            `图中每个格子是原值减去本行均值。A 的第一格约为 1 − ${fmt(ms[0])} = ${fmt(centered[0][0])}。把各格差值平方再取行平均，得到方差。下方只在显示时取近似值。`,
            `A 方差 ≈ (${squares[0].map((v) => fmt(v)).join(" + ")}) / 3 ≈ ${fmt(vs[0])}，B 方差 = (4 + 0 + 4) / 3 = 8/3`,
            ["A 方差", "B 方差"],
            vs,
            "方差",
            matrix(tokens, features, centered, "差值"),
          ),
          stage(
            "除以各自的分母",
            `每一格的差值除以本行的 √(方差 + ε)。A 行中间的 3 ${b === 5 ? "正好等于" : b < 5 ? "高于" : "低于"}均值，所以中间一格${b === 5 ? "为 0" : b < 5 ? "为正" : "为负"}。B 的第二格一直为 0。`,
            `A 第 1 项 ≈ ${fmt(centered[0][0])} / ${fmt(denominators[0])} ≈ ${fmt(zs[0][0])}，B 第 1 项 ≈ −2 / ${fmt(denominators[1])} ≈ ${fmt(zs[1][0])}`,
            ["A 分母", "B 分母"],
            denominators,
            "分母",
            matrix(tokens, features, zs, "LN 输出"),
          ),
          stage(
            "对照 RMSNorm",
            "两行现在用的都是 Token A。上排是刚才的 LN，下排用原值的平方求平均，加 ε 后开平方，再用原值除以它。A 的第一项小于均值，所以 LN 结果为负。RMSNorm 保留了输入 1 的正号。",
            `均方 = (1 + 9 + ${sq(b)}) / 3 ≈ ${fmt(meanSquare)}，RMSNorm 第 1 项 ≈ 1 / ${fmt(rmsDenominator)} ≈ ${fmt(rms[0])}`,
            ["LN 第 1 项", "RMSNorm 第 1 项"],
            [zs[0][0], rms[0]],
            "输出",
            matrix(["LayerNorm", "RMSNorm"], features, [zs[0], rms], "输出"),
          ),
        ],
        outcomes: [
          metric("A · LN 第 1 项", zs[0][0]),
          metric("B · LN 第 1 项", zs[1][0]),
          metric("A · LN 第 2 项", zs[0][1]),
        ],
      };
    },
    {
      use: [
        "当同批句子长度不一，或解码时一次只加入一个 Token，可用 LayerNorm(D) 在每个位置的 D 个特征上做归一化。",
        "若需要对整行偏移保持敏感，可比较 RMSNorm。它省去减均值这一步，实际速度收益取决于实现和硬件。",
      ],
      tune: [
        "输入形状 [1,2,3] 表示一句话、两个 Token、每个 Token 三个特征。把 normalized_shape 设成 3。设成 [2,3] 就会把六个数放在一起计算。",
        "比较两种层时显式设定相同的 ε。若方差接近 0，先用 FP32 重算作对照，再检查增大 ε 是否压低了有用差异。",
      ],
      fail: [
        [
          "只改 A 的输入，B 也变了",
          "单独运行归一化层，确认传入的 B 行没变。检查 normalized_shape 是否包含了 Token 数量。",
          "只对最后的特征维计算。若单层结果正确，再回到前面的 Attention 检查是否屏蔽了补齐位置。",
        ],
        [
          "换成 RMSNorm，旧权重加载失败或输出明显偏移",
          "检查原层有没有偏移参数 β。即使加载了相同的 γ，少了减均值这一步，结果也可能不同。",
          "复现时恢复原层和参数。做对照时分别训练，保留相同的残差位置，比较同一验证集上的表现。",
        ],
      ],
      limit:
        "两种层都设 ε = 0.00001、γ = 1。LN 的 β = 0。这里只计算归一化层，不含 Attention 或残差连接。",
    },
  ),
  "learning-rate-schedules": make(
    "learning-rate-schedules",
    "同样的梯度，第 2 次和第 6 次更新会走多远？",
    "共 10 次更新。前 2 次线性升温（Warmup），峰值为 0.1。后 8 次按余弦曲线下降到 0。四步图每次都从参数 θ = 3 出发，用梯度 6 单独试算一次。",
    control(
      "更新位置 t（0 为起点）",
      0,
      10,
      1,
      5,
      "先看 2，再看 6，最后比较 0 和 10。两个位置的学习率都是 0，含义一样吗？",
    ),
    (t) => {
      const lr = (k: number) =>
          k <= 2
            ? (0.1 * k) / 2
            : 0.05 * (1 + Math.cos((Math.PI * (k - 2)) / 8)),
        rates = range(11).map(lr),
        eta = rates[t],
        delta = -eta * 6,
        fixed = t === 0 ? 3 : 2.4,
        warm = Math.min(t, 2),
        decay = t - warm,
        remaining = 10 - t;
      return {
        interpretation:
          t === 0
            ? "这是起点，还没执行更新。两种方案的 θ 都是 3。第一次更新会用 0.05，固定学习率方案会用 0.1。"
            : t === 10
              ? "第 10 次已到衰减终点。学习率为 0，单独试算时 θ 仍为 3。若从头连续走了 10 次，前 9 次的改变量仍然保留。"
              : `第 ${t} 次${t === 2 ? "达到峰值" : t === 1 ? "正在升温" : "处于衰减段"}。学习率约为 ${fmt(eta)}，这一步让 θ 减少约 ${fmt(-delta)}，从 3 变成约 ${fmt(3 + delta)}。`,
        stages: [
          stage(
            "定位更新次数",
            "从起点数到所选位置。先数前两次升温，再数已经走过的衰减步。剩下的是还没用的更新次数。三项相加始终是 10。",
            `t = ${warm} + ${decay} = ${t}，剩余 10 − ${t} = ${remaining}`,
            ["已升温", "已衰减", "剩余"],
            [warm, decay, remaining],
            "次",
          ),
          stage(
            "读学习率曲线",
            t === 0
              ? "横轴为更新位置，纵轴为学习率 η。左端的 0 只是画线起点。改变位置会沿着同一条曲线取值，因此当前与对照曲线重合。"
              : `横轴为更新位置，纵轴为学习率 η。${t <= 2 ? "升温段每次增加 0.05。" : `在衰减段走了 ${decay}/8，余弦项约为 ${fmt(Math.cos((Math.PI * decay) / 8))}。`}当前和对照在同一条曲线上取值，所以两线重合。`,
            t <= 2
              ? `η(${t}) = 0.1 × ${t} / 2 = ${fmt(eta)}`
              : `η(${t}) = 0.1 × [1 + cos(π × ${decay} / 8)] / 2 ≈ ${fmt(eta)}`,
            ["所选位置 η"],
            [eta],
            "学习率",
            line(range(11), rates, "更新位置 t", "学习率 η", t),
          ),
          stage(
            "计算这次改变量",
            t === 0
              ? "还没有调用优化器。参数在起点，改变量记为 0。"
              : "用最简单的 SGD，把梯度乘以学习率，再取相反数。本例梯度为正，因此参数会减小。学习率为 0 时参数不变。显示的数值经过四舍五入，计算时保留完整精度。",
            t === 0 ? "θ = 3，Δθ = 0" : `Δθ ≈ −${fmt(eta)} × 6 ≈ ${fmt(delta)}`,
            ["起点 θ", "改变量 Δθ"],
            [3, delta],
            "参数值",
          ),
          stage(
            "对比固定学习率",
            t === 0
              ? "两个方案都还没走。移到第 1 次，比较两种学习率产生的差距。"
              : `两种方案都从 θ = 3 单独试算一步。固定学习率 0.1 时，参数总会减去 0.6。${t === 2 ? "第 2 次两种方案恰好一样。" : "这一次调度方案走得更短。"}图中两项代表两种方案，橙色轮廓对应你保存的更新位置。`,
            t === 0
              ? "调度与固定方案的初值均为 3"
              : `调度后 θ ≈ 3 − ${fmt(-delta)} ≈ ${fmt(3 + delta)}，固定方案 θ = 3 − 0.1 × 6 = 2.4`,
            ["调度方案", "固定 0.1"],
            [3 + delta, fixed],
            "参数值",
          ),
        ],
        outcomes: [metric("学习率 η", eta), metric("单步后的 θ", 3 + delta)],
      };
    },
    {
      use: [
        "小规模排错时，先用固定学习率确认梯度和参数都在变化。若只在开头几次更新剧烈振荡，再比较加上 Warmup 的效果。",
        "总更新次数事先确定时，可比较线性衰减和余弦衰减。若停止时间取决于验证结果，可以在每次验证后让 ReduceLROnPlateau 读取指标。",
      ],
      tune: [
        "先按实际更新次数计算预算。累积 4 个小批次才更新一次时，40 个小批次正好对应 10 次更新，前提是没有跳步。",
        "固定训练数据量，先把峰值减半试一次。若只在刚开始不稳，再单独延长升温，比较开头的损失和梯度大小。",
      ],
      fail: [
        [
          "学习率提前降到底",
          "分别数读取的小批次、优化器执行的更新和调度器推进的次数。检查是否每读一批就推进了日程。",
          "按更新设计的日程只在优化器确实执行后推进。验证时不推进。把首次更新和峰值所在的步数与计划核对。",
        ],
        [
          "恢复训练后学习率突然跳变",
          "对照中断前后的更新编号与各参数组实际使用的学习率。检查是否只加载了模型权重。",
          "恢复优化器、调度器和更新计数，用相同输入核对下一次更新与未中断时是否一致。",
        ],
      ],
      limit:
        "使用无动量、无权重衰减的 SGD。固定梯度用于看清学习率的作用，不能预测真实损失曲线。",
    },
  ),
  "gradient-clipping": make(
    "gradient-clipping",
    "限制梯度长度时，怎样保留方向？",
    "梯度 g = [3, 4]，长度为 5。四步都按全局 L2 范数裁剪。用学习率 0.1、无动量和权重衰减的 SGD，从参数 [0, 0] 试算一步。",
    control(
      "Maximum gradient norm",
      0.1,
      8,
      0.1,
      2,
      "c 是长度上限。试试 2、4、5，观察全局裁剪和逐个截断分别何时停止生效。",
    ),
    (c) => {
      const scale = Math.min(1, c / 5),
        g = [3 * scale, 4 * scale],
        delta = g.map((v) => -0.1 * v),
        length = Math.hypot(...g),
        show = (v: number) => String(Number(fmt(v)));
      return {
        interpretation:
          c >= 5
            ? "原长 5 没有超过上限。两种方法都保留 [3, 4]，简单 SGD 走 0.5。再提高上限也不会放大梯度。"
            : c >= 4
              ? `两个分量都不超过 ${show(c)}，逐个截断会保留原值。整根箭头仍然超长，所以全局裁剪把两项都乘 ${show(scale)}。`
              : `全局裁剪把长度从 5 缩到 ${show(length)}，横纵比例仍是 3 比 4。逐个截断会得到 [${show(Math.min(c, 3))}, ${show(c)}]，两个分量的比例变了。`,
        stages: [
          stage(
            "量原始梯度",
            "两根柱子分别表示损失对两个参数的变化率。把两个数的平方加起来，再开平方，得到整组梯度的长度。改变上限不会改变输入。",
            "‖g‖₂ = √(3² + 4²) = √25 = 5",
            ["横向 g₁", "纵向 g₂"],
            [3, 4],
            "梯度",
          ),
          stage(
            "求共同倍数",
            c < 5
              ? "长度超过上限。目标长度除以原长，就知道每个坐标该保留多少。这里原长为 5，手算省略防止除以零的极小量 ε。"
              : "长度没有超过上限。取 1 和上限除以原长这两个数里较小的一个，保证不会放大梯度。",
            `s = min(1, ${show(c)} ÷ 5) = ${show(scale)}`,
            ["倍数 s"],
            [scale],
            "倍",
          ),
          stage(
            "缩短梯度",
            `两个坐标都乘同一个正数，方向不变。用新坐标重新算一遍，长度是 √(${show(g[0])}² + ${show(g[1])}²) = ${show(length)}。`,
            `g′ = [3 × ${show(scale)}, 4 × ${show(scale)}] = [${g.map(show).join(", ")}]`,
            ["横向 g′₁", "纵向 g′₂"],
            g,
            "梯度",
          ),
          stage(
            "算参数改变量",
            `负号让参数沿梯度的反方向走。从 [0, 0] 出发，改变量也就是一步后的参数。走过的距离是 0.1 × ${show(length)} = ${show(0.1 * length)}。`,
            `Δθ = −0.1 × [${g.map(show).join(", ")}] = [${delta.map(show).join(", ")}]`,
            ["横向 Δθ₁", "纵向 Δθ₂"],
            delta,
            "改变量",
          ),
        ],
        outcomes: [
          metric("裁剪后梯度长度", length),
          metric("SGD 更新长度", 0.1 * length),
        ],
      };
    },
    {
      use: [
        "长序列 RNN 训练时，若只有少数批次的梯度突然变大，可比较全局裁剪前后的损失曲线。若所有更新都太大，先检查学习率。",
        "要保留各坐标比例时用全局裁剪。只关心每个值是否越界时可逐个截断，注意合起来的长度仍可能超过 c。",
      ],
      tune: [
        "固定学习率，记录正常训练的梯度长度。挑一个略高于大多数正常值的上限，比较它与不裁剪时的触发次数、步幅和验证损失。",
        "若步步都缩得很短，先查损失是求和还是平均，再试提高上限。换批量或序列长度后重新记录分布。",
      ],
      fail: [
        [
          "开了 AMP 后参数几乎不动",
          "检查是否把放大后的梯度直接裁到 2，再除以 1024。这样真实长度只剩约 0.00195。",
          "全批累积结束后，先调用 scaler.unscale_(optimizer)，再裁剪一次，最后调用 scaler.step(optimizer) 和 scaler.update()。",
        ],
        [
          "裁剪后损失仍出现 NaN",
          "先查输入、损失及反向传播各层是否出现非有限值，再核对总长度。裁剪无法从 NaN 或 Inf 恢复原方向。",
          "跳过异常更新，保留批次编号，定位最早发生溢出或无效运算的位置。调试时用 error_if_nonfinite=True 让异常总长度直接报错。",
        ],
      ],
      limit:
        "这里用简单 SGD，更新长度等于裁剪后的梯度长度乘 0.1。Adam 会根据每个坐标的历史分别调整步幅，不能照搬这个结果。",
    },
  ),
  "mixed-precision": make(
    "mixed-precision",
    "放大多少倍，才能让这个梯度避开 0？",
    "固定梯度 g = 1e−8。在 FP16 靠近 0 的这段刻度上，每格 q = 2⁻²⁴。只在放大后舍入一次，再用更高精度除回去。",
    control(
      "Loss scale exponent k",
      0,
      12,
      1,
      8,
      "放大倍数 s = 2ᵏ。k 从 0 开始时 s = 1，每向右移一格，倍数翻一番。",
    ),
    (k) => {
      const g = 1e-8,
        s = 2 ** k,
        quantum = 2 ** -24,
        raw = Math.round(g / quantum) * quantum,
        scaled = g * s,
        ticks = scaled / quantum,
        nearest = Math.round(ticks),
        stored = nearest * quantum,
        restored = stored / s,
        error = Math.abs(restored / g - 1),
        percent = Number(fmt(error * 100, 4)),
        show = (v: number) => (v === 0 ? "0" : v.toExponential(5));
      return {
        rounding: {
          k,
          scale: s,
          quantum,
          // Separate demonstration. These powers of two either fit exactly
          // or round to infinity, well beyond the FP16 rounding boundary.
          largeScaled: 128 * s,
          overflow: 128 * s > 65504,
          units: ticks,
          rounded: nearest,
          restored,
          relativeError: error,
        },
        interpretation:
          nearest === 0
            ? `放大到 ${s} 倍后仍只有 ${fmt(ticks, 3)} 格。离 0 最近，梯度完全丢失。试着把 k 调到 2。`
            : k === 2
              ? "放大到 4 倍，第一次跨过半格。保住了非零值，但还原后比原值大约 49%，还不够准。"
              : `放大到 ${s} 倍，舍入到第 ${nearest} 格。还原后比原值${restored > g ? "大" : "小"}约 ${percent}%。` +
                (k >= 8 && k <= 11 ? "在 k = 8 到 11 之间，格数和倍数同步翻倍，误差保持不变。" : ""),
        stages: [
          stage(
            "直接存",
            "先看不放大的情况。真实梯度不到半格，舍入到 0。这是下溢（Underflow）造成信息丢失的一个例子。改变 k 不影响这一步。",
            "g ÷ q = 1e−8 ÷ 2⁻²⁴ = 0.16777216 格，取最近整数得 0",
            ["原值", "直接存入"],
            [g, raw],
            "梯度",
          ),
          stage(
            "放大损失",
            "反向传播前先乘一个常数。按链式法则，损失对参数的变化率也会乘上这个常数。此处画的是舍入前的值。",
            `s = 2^${k} = ${s}，s × g = ${s} × 1e−8 = ${show(scaled)}`,
            ["放大后"],
            [scaled],
            "梯度",
          ),
          stage(
            "舍入再还原",
            `用放大后的值除以每格间距，得到 ${ticks.toFixed(8)} 格。取最近整数 ${nearest}，乘回间距得到 FP16 保存的值，再除以 ${s} 还原尺度。`,
            `g′ = ${nearest} × 2⁻²⁴ ÷ ${s} ≈ ${show(restored)}`,
            ["还原后", "原值"],
            [restored, g],
            "梯度",
          ),
          stage(
            "核对误差",
            "图和表用比例表示相对误差。1 表示 100%，0 表示完全一致。误差很小时柱子可能看不见，请读旁边的数值。百分数由未舍入的误差计算。",
            `|g′ ÷ g − 1| ≈ ${Number(fmt(error, 8))} ≈ ${percent}%`,
            ["不放大", "当前倍数"],
            [1, error],
            "误差比例",
          ),
        ],
        outcomes: [
          metric("还原后的梯度", restored),
          metric("相对误差（比例）", error),
        ],
      };
    },
    {
      use: [
        "FP16 反向传播中的微小梯度可能下溢。先对照 FP32，再用框架的 GradScaler 保护梯度。",
        "BF16 的指数范围更大，通常无需损失缩放。先确认设备支持，再比较验证结果和实际速度。",
      ],
      tune: [
        "先沿用动态缩放，记录每次的倍数、跳过的更新和非有限梯度。此处的 256 是教学例子。",
        "真实模型同时有很小和很大的梯度。过度放大会让大值溢出。若跳步频繁，先查输入范围和最早出现异常的运算。",
      ],
      fail: [
        [
          "很多梯度变成 0",
          "用同一批输入复跑 FP32。若仍为 0，检查激活函数是否进入斜率接近 0 的饱和区。",
          "若仅在 FP16 出现，检查损失是否在反传前放大，再尝试将敏感的局部运算保留为 FP32。",
        ],
        [
          "裁剪后更新过小",
          "若先把放大 256 倍的梯度裁到长度 2，再除以 256，实际长度上限只有 0.0078125。",
          "累积结束后用 scaler.unscale_(optimizer) 还原，再裁剪，然后调用 scaler.step(optimizer) 和 scaler.update()。",
        ],
      ],
      limit:
        "四步只追踪一个小梯度，假设 FP16 保留次正规数（Subnormal）并按最近刻度舍入。展开算例可另看一个大梯度的溢出风险。真实训练会经过多次运算，动态缩放也会改变倍数。",
    },
  ),
  "language-model-evaluation": make(
    "language-model-evaluation",
    "模型越不看好「晴天」，困惑度会怎样变？",
    "开头固定为「今天的天气」。三个原文词元「是」「晴天」「。」各自的条件概率为 0.8、p、0.4。",
    control(
      "「晴天」的概率 p",
      0.05,
      0.95,
      0.05,
      0.2,
      "只改模型在「今天的天气是」之后给「晴天」的概率。这里没有采样，不涉及生成时的 Temperature。",
    ),
    (p) => {
      const ps = [0.8, p, 0.4],
        nll = ps.map((v) => -Math.log(v)),
        avg = mean(nll),
        ppl = Math.exp(avg),
        joint = ps.reduce((a, b) => a * b, 1),
        tokens = ["是", "晴天", "。"];
      return {
        scoring: {
          probabilities: ps,
          losses: nll,
          joint,
          meanLoss: avg,
          perplexity: ppl,
        },
        interpretation: `三个概率连乘为 ${fmt(joint)}。相当于每步都给原文 ${fmt(1 / ppl)} 的概率，取倒数得到 PPL ≈ ${fmt(ppl)}。`,
        stages: [
          stage(
            "取出目标概率",
            "每根柱对应一次预测。三次看到的前文不同，所以这三个概率不用加到 1。逐步连乘，才是给定开头后接上整段原文的概率。",
            `0.8 × ${fmt(p)} × 0.4 = ${fmt(joint)}`,
            tokens,
            ps,
            "probability",
          ),
          stage(
            "计算每步损失",
            "概率越低，看到这个词元就越意外（Surprisal），损失柱越高。用自然对数算出的损失以 nat 为单位。概率每减半，损失就增加 ln(2) ≈ 0.693。",
            `NLL(晴天) = −ln(${fmt(p)}) ≈ ${fmt(nll[1])}`,
            tokens,
            nll,
            "nats",
          ),
          stage(
            "只平均有效位置",
            "把三笔损失相加再除以 3。原文开头只提供上下文。为了对齐而添加的空位也不参与计分。",
            `平均 NLL ≈ ${fmt(sum(nll))} ÷ 3 ≈ ${fmt(avg)}`,
            ["Mean NLL"],
            [avg],
            "nats/token",
          ),
          stage(
            "求困惑度",
            "第一根柱对平均损失取指数 exp，得到 PPL。第二根柱把三个概率各自取倒数再做算术平均，低概率项会更强烈地拉高这个数。两种算法要分清。",
            `PPL ≈ exp(${fmt(avg)}) ≈ ${fmt(ppl)}`,
            ["Perplexity", "mean inverse p"],
            [ppl, mean(ps.map((v) => 1 / v))],
            "value",
          ),
        ],
        outcomes: [
          metric("Perplexity", ppl),
          metric("Mean NLL", avg, "nats/token"),
        ],
      };
    },
    {
      use: [
        "在同一批文本上固定 Tokenizer、上下文和计分位置，比较模型预测后续原文的表现。PPL 越低，给原文的几何平均概率越高。",
        "实际问答还要核对答案、引用和工具执行结果。模型能续写流畅的句子，也可能引用错版本。",
      ],
      tune: [
        "先用短句手算，逐词核对预测与原文是否错开一位。再固定上下文窗口、滑动步长和计分掩码（Mask）。",
        "若平均 NLL 升高，按长度、语言和格式分组查增幅，再回到损失最大的几个词元检查前文是否被截断。",
      ],
      fail: [
        [
          "换分词器后 PPL 下降",
          "查看「晴天」是一个词元，还是拆成了「晴」和「天」。切分改变时，每步预测的单位也变了。",
          "用相同问题集测试作答。若要比较文本概率，先统一文本编码和边界规则，再核对每字节平均位数（Bits per Byte）。",
        ],
        [
          "末尾补空位后 PPL 下降",
          "固定有效位置的概率，核对损失之和与有效词元数。若总损失没变，分母却从 3 变成 6，平均损失就被错误减半了。",
          "对补齐位置设置忽略标签（ignore_index），只把有效目标计入分母。用相同短句改变补齐长度，结果应保持一致。",
        ],
      ],
      limit: "三步只衡量给定真实前文时的预测难度。生成质量、事实准确性和 Agent 成功率需要单独测试。",
    },
  ),
  "deep-ensembles": make(
    "deep-ensembles",
    "迟到概率平均都是 0.5，三个模型的意见有多接近？",
    "同一个包裹，模型 1、2、3 的迟到概率依次为 0.5 − d、0.5、0.5 + d。准时概率是 1 减去各自的迟到概率。",
    control(
      "两侧成员偏离 0.5 的幅度 d",
      0,
      0.45,
      0.05,
      0.3,
      "每向右一格，模型 1 的迟到概率降低 0.05，模型 3 升高 0.05。d 只用于构造示例，真实成员的概率需要训练后读出。",
    ),
    (d) => {
      const ps = [0.5 - d, 0.5, 0.5 + d],
        hs = ps.map(binaryEntropy),
        h = binaryEntropy(0.5),
        mi = h - mean(hs);
      return {
        ensemble: {
          probabilities: ps,
          entropies: hs,
          predictive: h,
          within: mean(hs),
          disagreement: mi,
        },
        interpretation:
          d === 0
            ? "三个成员都给迟到和准时各一半概率。每个成员都拿不准，但它们看法完全一致，所以分歧为 0。"
            : `第一个和第三个成员的迟到概率相差 ${fmt(2 * d, 2)}。平均概率仍为 0.5，知道是哪位成员在预测，平均可减少 ${fmt(mi)} nat 的不确定性。`,
        stages: [
          stage(
            "成员概率",
            "每根柱对应一个模型。只读迟到这一类，三个模型的概率不用加到 1。每个模型自己的迟到和准时概率加起来才是 1。",
            `p = [0.5 − ${fmt(d, 2)}, 0.5, 0.5 + ${fmt(d, 2)}] = [${fmt(ps[0], 2)}, 0.50, ${fmt(ps[2], 2)}]`,
            ["模型 1", "模型 2", "模型 3"],
            ps,
            "probability",
          ),
          stage(
            "平均概率",
            "给三个成员同样的权重。先取各自的概率，再按类别平均。第一根柱是迟到概率，第二根柱是准时概率。两侧成员的变化刚好抵消。",
            `迟到概率 = (${fmt(ps[0], 2)} + 0.50 + ${fmt(ps[2], 2)}) ÷ 3 = 0.5`,
            ["迟到", "准时"],
            [0.5, 0.5],
            "probability",
          ),
          stage(
            "计算成员熵",
            "每个成员把迟到和准时两种结果的对数损失按自己的概率加权。这个平均值叫熵（Entropy）。越接近五五开，熵越大。两侧成员的概率恰好对调，熵始终相同。",
            `H₁ = −${fmt(ps[0], 2)} × ln(${fmt(ps[0], 2)}) − ${fmt(ps[2], 2)} × ln(${fmt(ps[2], 2)}) ≈ ${fmt(hs[0])}`,
            ["H₁", "H₂", "H₃"],
            hs,
            "nats",
          ),
          stage(
            "算出成员分歧",
            "先等概率选一个成员，再按它的概率抽一个结果，这就定义了一个有限混合分布（Finite Mixture）。平均分布的熵减去成员内平均熵，得到成员编号与结果的互信息（MI）。这部分衡量成员之间的分歧。",
            `分歧 = H(0.5) − (H₁ + H₂ + H₃) ÷ 3 ≈ ${fmt(h, 6)} − ${fmt(mean(hs), 6)} ≈ ${fmt(mi, 6)}`,
            ["平均熵", "分歧 MI"],
            [mean(hs), mi],
            "nats",
          ),
        ],
        outcomes: [
          metric("Disagreement MI", mi, "nats"),
          metric("Mean probability", 0.5),
        ],
      };
    },
    {
      use: [
        "想知道平均预测是来自一致判断，还是不同预测互相抵消时，保留每个成员的概率。",
        "若准备把分歧大的订单送去复核，先在有真实结果的留出数据上比较错误率、NLL 和校准，再在新线路上重复检查。",
      ],
      tune: [
        "真实训练先固定切分与预处理，从 3 个独立随机种子开始。与单模型比较 NLL、推理时间和显存，再考虑增加到 5 个。",
        "分歧增大时，先检查每个成员的验证损失，排除训练失败或标签顺序颠倒。若分歧总是 0，核对有无重复加载同一份权重。",
      ],
      fail: [
        [
          "分歧很低，新线路却经常预测错",
          "按线路检查三个成员同时猜错的订单，确认训练数据是否覆盖这些情况。",
          "补做外部验证。把低分歧样本也纳入抽查，在验证集上重选复核规则。",
        ],
        [
          "换了一组不对称的概率，手算和程序不一致",
          "检查是否先平均了原始分数（Logits）。本图的对称设置可能掩盖这个错误。",
          "先将各成员输出转成概率，再沿成员维度平均。换用 0.5 和 0.9 做检查，应得到 0.7。最后重新检查校准。",
        ],
      ],
      limit:
        "这个算例只描述三个模型的预测分布，没有给出真实签收结果。分歧小也可能一起猜错，不能用 MI 直接估计错误率。",
    },
  ),
  "conformal-selective-prediction": make(
    "conformal-selective-prediction",
    "概率不变，哪几天会进入预测集？",
    "九笔已签收的订单用来定上限 q。新订单今天、明天、更晚到的概率分别为 0.60、0.30、0.10。先算预测集，再揭晓实际日期。",
    control(
      "容许漏掉的比例 α",
      0.1,
      0.5,
      0.05,
      0.2,
      "每格 0.05。往左提高覆盖目标，往右降低目标。分数上限 q 只在名次改变时更新。",
    ),
    (a) => {
      const cal = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.6, 0.8];
      const rank = (cal.length + 1) * (1 - a);
      // The slider stays within ranks 5–9. Preserve exact rank and score ties.
      const k = Math.ceil(rank - 1e-10);
      const q = cal[k - 1];
      const probabilities = [0.6, 0.3, 0.1];
      const scores = probabilities.map((p) => Number((1 - p).toFixed(2)));
      const keep = scores.map((s) => Number(s <= q));
      const labels = ["A", "B", "C"];
      const size = sum(keep);
      return {
        conformal: { cal, k, q, probabilities, scores, keep },
        interpretation: size === 0
          ? "上限低于最小分数 0.40，预测集为空。没有候选通过时，把订单转交复核。"
          : size === 2
            ? "放宽到 0.80，明天的 0.70 也过线。提高覆盖目标的代价是多报了一天。"
            : q === 0.4
              ? "今天的分数正好等于 0.40。等号也算通过，只留下今天。"
              : "只有今天的分数不超过 0.60。若只接受一个答案，这单会自动通过，仍有答错的可能。",
        stages: [
          stage(
            "排旧订单",
            "每单只读模型给实际签收日期的概率，用 1 减去它。分数越大，真实日期越出乎意料。按分数升序重排，图上是名次，不是订单编号。",
            "例如第 8 名的真实类别概率是 0.40，分数 = 1 − 0.40 = 0.60",
            cal.map((_, i) => `第 ${i + 1} 名`),
            cal,
            "分数",
          ),
          stage(
            "选分数上限",
            "九笔旧订单加一笔新订单，共十个可能名次。用覆盖目标乘 10，再向上取整。去旧订单中找这个名次的分数。",
            `10 × (1 − ${a.toFixed(2)}) = ${fmt(rank)}，取第 ${k} 名，q = ${q.toFixed(2)}`,
            ["上限 q"],
            [q],
            "分数",
          ),
          stage(
            "算新订单",
            "真实日期还没有揭晓，分别试三种可能。换 α 时，预测概率和这三项分数都不动。",
            "A = 1 − 0.60 = 0.40，B = 1 − 0.30 = 0.70，C = 1 − 0.10 = 0.90",
            labels,
            scores,
            "分数",
          ),
          stage(
            "留下候选",
            "分数小于或等于 q 就记 1，超过就记 0。三个数相加得到候选数量。若全是 0，空白的条表示没有任何一天入选。",
            `分数 ≤ ${q.toFixed(2)}，预测集 ${size ? "{" + labels.filter((_, i) => keep[i]).join(", ") + "}" : "∅"}，共 ${size} 项`,
            labels,
            keep,
            "入选",
          ),
        ],
        outcomes: [metric("候选数量", size, "项"), metric("分数上限 q", q)],
      };
    },
    {
      use: [
        "冻结模型，预留有真实结果的校准数据。在可交换条件下，为分类输出候选集合或为回归给出区间。",
        "若必须给单个答案，就单独定义拒答规则。例如只接受一个候选，其他送复核。",
      ],
      tune: [
        "先根据漏答代价选 α，同时记录平均集合大小、空集和全集比例、每日复核量。",
        "若总是输出太多候选，先检查基础模型与评分函数。提高 α 会降低原来的覆盖目标。",
      ],
      fail: [
        [
          "换地区后覆盖率变低",
          "用同一组已知真值检查评分、等号和排名，再查时间变化及校准样本是否被重复使用。",
          "在代表新地区且未用来选模型的订单上重算阈值，另留独立样本评估。",
        ],
        [
          "集合覆盖率很高，自动回答却常错",
          "核对分母。真实标签落在集合里的订单，可能大多需要复核。",
          "单列自动回答的数量、比例和错误率。若没有自动回答，错误率记为未定义。",
        ],
      ],
      limit:
        "九笔合成订单只演示算法。单笔订单可以检查是否覆盖，不能据此验证长期覆盖率或各群体表现。",
    },
  ),
  quantization: make(
    "quantization",
    "多一位，每个权重都会更准吗？",
    "四个权重 −1、−0.3、0.2、0.9 共用范围 [−1, 1]，零点为 0。先点一个数看它落在哪一格，再看四个数的均方误差（MSE）。",
    control(
      "位数 Bit Width",
      2,
      8,
      1,
      4,
      "左端 2 bit 只用 −1、0、1 三个编号。向右增加位数，正负端点固定，刻度变密。",
    ),
    (b) => {
      const maxCode = 2 ** (b - 1) - 1;
      const scale = 1 / maxCode;
      // Multiplication by the integer reciprocal avoids moving exact half ties.
      const rows = [-1, -0.3, 0.2, 0.9, 1.8].map(value => {
        const scaled = value * maxCode;
        const rounded = Math.round(scaled) || 0;
        const code = Math.max(-maxCode, Math.min(maxCode, rounded));
        const restored = code / maxCode;
        return { value, scaled, rounded, code, restored, error: restored - value };
      });
      const weights = rows.slice(0, 4);
      const mse = mean(weights.map(w => sq(w.error)));
      const labels = ["权重 1", "权重 2", "权重 3", "权重 4"];
      return {
        quantization: { maxCode, scale, rows },
        interpretation: `${b} bit 可用 ${2 * maxCode + 1} 个刻度，四个权重的均方误差约为 ${mse.toFixed(8)}。单独测试的 1.8 不计入平均。`,
        stages: [
          stage(
            "定步长",
            "蓝条和橙框先画原数。位数会改变共用步长，四个原数保持不动。本例正负编号对称，留一个编码不用。",
            `Q = 2^(${b} − 1) − 1 = ${maxCode}，步长 s = 1 ÷ ${maxCode} ≈ ${scale.toFixed(6)}`,
            labels, weights.map(w => w.value), "原数",
          ),
          stage(
            "转成整数",
            "用原数除以步长，取最近整数。刚好半格时选较大的编号。再把越界编号限制在合法范围。四个权重都在范围内。",
            `例如 −0.3 × ${maxCode} = ${rows[1].scaled.toFixed(1)}，舍入得 ${rows[1].code}`,
            labels, weights.map(w => w.code), "编号",
          ),
          stage(
            "读回近似值",
            "整数编号只在自己的刻度上有意义。比较不同位数时要分别乘回各自的步长，再比较实际数值。",
            `例如 ${rows[1].code} ÷ ${maxCode} ≈ ${rows[1].restored.toFixed(6)}`,
            labels, weights.map(w => w.restored), "读回值",
          ),
          stage(
            "计算误差",
            "读回值减原数。条向左表示偏小，向右表示偏大。为避免正负抵消，把四个偏差分别平方再平均，得到均方误差（MSE）。",
            `四项误差的平方和 ≈ ${(mse * 4).toFixed(8)}，除以 4 得 MSE ≈ ${mse.toFixed(8)}`,
            labels, weights.map(w => w.error), "偏差",
          ),
        ],
        outcomes: [metric("权重 MSE", mse), metric("步长 Scale", scale)],
      };
    },
    {
      use: [
        "部署时若权重或中间输出占用太多内存，先比较浮点基线与训练后量化（PTQ）。",
        "先确认目标设备支持计划使用的位数、算子和数据布局。",
      ],
      tune: [
        "用 INT8 建基线，检查校准数据能否代表部署输入。逐层查看误差后再尝试更低位数。",
        "若个别通道的误差很大，检查极端值。对比分通道步长和敏感层保留浮点的结果。",
      ],
      fail: [
        [
          "文件变小，运行时间却没有减少",
          "检查执行时是否回退到浮点，以及数据转换占了多少时间。",
          "在目标设备上测完整流程，单独记录预处理、推理和后处理耗时。",
        ],
        [
          "量化后任务表现骤降",
          "先对齐预处理。若很多值被挤到端点，核对激活范围与校准数据来源。",
          "在验证集对比更新范围和保留敏感层精度的效果。仍不达标且有训练预算时再试 QAT。",
        ],
      ],
      limit:
        "这把对称刻度尺只计算数值误差，无法预测硬件速度、累加器溢出、激活值分布或任务准确率。",
    },
  ),
  "distillation-pruning": make(
    "distillation-pruning",
    "都首选猫，三类概率相差多少？",
    "猫、狗、汽车的原始分数固定。Teacher 为 [2, 0, −1]，Student 为 [1, 0, 0]。只改变温度，观察同一张图片上的预测。",
    control("蒸馏温度 T", 0.5, 5, 0.5, 2,
      "两边的分数都先除以 T，再用 Softmax 转成概率。往右调，观察三类之间的差距。"),
    (t) => {
      const q = softmax([2 / t, 0, -1 / t]),
        p = softmax([1 / t, 0, 0]),
        terms = q.map((v, i) => v * Math.log(v / p[i])),
        loss = t * t * sum(terms),
        grad = p.map((v, i) => t * (v - q[i]));
      const labels = ["猫", "狗", "汽车"];
      const show = (x:number) => x.toFixed(5);
      return {
        distillation: {teacher:q, student:p, gradient:grad},
        interpretation: `猫的概率差为 ${show(p[0]-q[0])}（Student 减 Teacher）。乘温度后，猫的分数梯度为 ${show(grad[0])}。若直接更新这个分数，减去负数会让它升高。`,
        stages: [
          stage(
            "读 Teacher",
            "把原始分数除以温度，分别取指数后除以总和。三类概率和为 1。",
            `q = Softmax([${fmt(2/t)}, 0, ${fmt(-1/t)}])，猫占 ${show(q[0])}`,
            labels,q,"概率",
          ),
          stage(
            "读 Student",
            "使用同样的温度。狗和汽车的原始分数相同，所以两者的概率总是相同。",
            `p = Softmax([${fmt(1/t)}, 0, 0])，猫占 ${show(p[0])}`,
            labels,p,"概率",
          ),
          stage(
            "比较分布",
            "图中每项为 q × ln(q/p)。当某类的 q 小于 p，这一项为负。先把三项相加得到 KL，再乘温度的平方。",
            `猫这一项约为 ${show(terms[0])}。三项合计 ${show(sum(terms))}，乘 ${t}² 后约为 ${show(loss)}`,
            labels,terms,"单项贡献 (nat)",
          ),
          stage(
            "看梯度",
            "这是蒸馏损失对每个 Student 原始分数的梯度。梯度下降沿相反方向移动。狗这一项在本例始终为正，Student 给狗的概率始终偏高。",
            `T × (p − q)。狗这一项为 ${t} × (${show(p[1])} − ${show(q[1])}) ≈ ${show(grad[1])}`,
            labels,grad,"梯度",
          ),
        ],
        outcomes: [
          metric("蒸馏损失 T² KL", loss),
          metric("猫的分数梯度", grad[0]),
        ],
      };
    },
    {
      use: [
        "当 Teacher 在目标数据上可靠，Student 的内存和速度满足部署需求时，可以试软目标。",
        "若目标是直接减少矩阵尺寸，另测结构化剪枝。这里的损失只改变训练信号。",
      ],
      tune: [
        "保留只用真标签的基线，比较 T = 1、2、4 和不同的蒸馏权重。",
        "先检查 Teacher 在目标域的表现，特别是新来源和少数类别。",
      ],
      fail: [
        [
          "调高温度后梯度缩得很小",
          "检查是否乘了 T²，类别维是否求和，批次维是否取平均。",
          "分别记录硬标签和蒸馏分支的梯度大小。",
        ],
        [
          "剪枝后延迟没有减少",
          "查看实际执行的矩阵是否还是原尺寸。",
          "比较删除整条通道或 Attention Head，再测目标设备耗时。",
        ],
      ],
      limit: "只演示固定分数上的蒸馏损失。没有更新网络参数，也没有模拟剪枝后的运行速度。",
    },
  ),
  "model-serving-monitoring": make(
    "model-serving-monitoring",
    "增加 worker，为什么 queue delay 会变化？",
    "共 10 个请求，相邻请求间隔 50 ms。每个请求交给最早空闲的 Worker，处理时间固定为 100 ms。",
    control(
      "Worker count",
      1,
      4,
      1,
      1,
      "假设workers独立且每个服务时间固定；不代表GPU并发能线性扩展。",
    ),
    (workers) => {
      const arrivals = range(10).map((i) => i * 50),
        free = range(workers).map(() => 0),
        waits: number[] = [],
        lat: number[] = [];
      for (const a of arrivals) {
        let j = free.indexOf(Math.min(...free)),
          start = Math.max(a, free[j]);
        waits.push(start - a);
        free[j] = start + 100;
        lat.push(free[j] - a);
      }
      const sorted = [...lat].sort((a, b) => a - b),
        p95 = sorted[Math.ceil(0.95 * 10) - 1];
      return {
        interpretation: workers === 1
          ? "第 10 个请求排队 450 ms，处理 100 ms，共 550 ms。试着加一个 Worker。"
          : "十个请求都能立即开始。每个请求仍需处理 100 ms，继续增加 Worker 也省不掉这段时间。",
        stages: [
          stage(
            "请求到达",
            "先看前四个请求。第一个从时刻 0 开始计时。",
            "第 i 个请求到达时刻 = (i − 1) × 50 ms",
            ["job1", "job2", "job3", "job4"],
            arrivals.slice(0, 4),
            "ms",
          ),
          stage(
            "排队等待",
            "表中列出前四个请求，曲线画出全部十个。到达时若已有空闲 Worker，等待时间为 0。",
            "等待时间 = max(0, 最早空闲时刻 − 到达时刻)",
            ["wait1", "wait2", "wait3", "wait4"],
            waits.slice(0, 4),
            "ms",
            line(range(10).map(i => i + 1), waits, "请求序号", "等待 ms"),
          ),
          stage(
            "算总延迟",
            "本例只算排队和处理。真实服务还要计入网络传输、预处理和后处理。",
            "延迟 = 等待时间 + 100 ms",
            ["job1", "job2", "job3", "job4"],
            lat.slice(0, 4),
            "ms",
            line(range(10).map(i => i + 1), lat, "请求序号", "延迟 ms"),
          ),
          stage(
            "看最慢的请求",
            "这里按延迟升序取第 10 项。十个样本的 p95 刚好是最大值，不能直接当成长期估计。",
            `mean=${fmt(mean(lat), 1)}; p95=${p95}`,
            ["mean latency", "p95 latency"],
            [mean(lat), p95],
            "ms",
          ),
        ],
        outcomes: [
          metric("Mean latency", mean(lat), "ms"),
          metric("Nearest-rank p95", p95, "ms"),
        ],
      };
    },
    {
      use: [
        "模型推理快但线上延迟高时，拆开queue与计算时间。",
        "比较并发/批处理策略时记录到达分布和端到端tail。",
      ],
      tune: [
        "从固定负载trace做replay，逐步增workers并监测利用率/吞吐。",
        "出现queue增长时先区分服务率不足、共同资源瓶颈与瞬时burst。",
      ],
      fail: [
        [
          "只报平均latency",
          "查看p95/p99和timeout比例的样本数。",
          "保存分段trace并按负载分层。",
        ],
        [
          "翻倍workers仍拥堵",
          "检查GPU、数据库或rate limit是否共享。",
          "针对真实瓶颈限流或扩容，不假设线性速度收益。",
        ],
      ],
      limit: "确定性queue toy，不预测真实设备性能；小样本p95仅解释计算定义。",
    },
  ),
  "nested-group-validation": make(
    "nested-group-validation",
    "多试几个配置，inner 分数更好就代表泛化更好吗？",
    "三个synthetic candidates的inner errors=[.15,.14,.05]，outer errors=[.18,.20,.30]；只用前m个候选做inner选择。",
    control(
      "Candidate count m",
      1,
      3,
      1,
      2,
      "Outer errors仅在选择完成后展示，禁止用其反选。",
    ),
    (m) => {
      const inner = [0.15, 0.14, 0.05].slice(0, m),
        outer = [0.18, 0.2, 0.3].slice(0, m),
        chosen = inner.indexOf(Math.min(...inner));
      return {
        stages: [
          stage(
            "内层可见候选",
            "Inner loop只看训练groups内的验证结果。",
            `available candidates=${m}`,
            inner.map((_, i) => "config" + (i + 1)),
            inner,
            "inner error",
          ),
          stage(
            "选择inner winner",
            "同分时保留更早配置；outer信息尚未参与。",
            `j*=argmin inner=${chosen + 1}`,
            ["chosen inner"],
            [inner[chosen]],
            "error",
          ),
          stage(
            "打开outer holdout",
            "Outer groups代表整套选择流程的一次测试，不再选配置。",
            `outer error(config ${chosen + 1})=${fmt(outer[chosen])}`,
            ["selected inner", "selected outer"],
            [inner[chosen], outer[chosen]],
            "error",
          ),
          stage(
            "量化gap",
            "更多候选可加重selection optimism，但本固定反例不证明普遍单调。",
            "gap=outer−inner",
            ["generalization gap"],
            [outer[chosen] - inner[chosen]],
            "error difference",
          ),
        ],
        outcomes: [
          metric("Selected outer error", outer[chosen]),
          metric("Selection gap", outer[chosen] - inner[chosen]),
        ],
      };
    },
    {
      use: [
        "小样本、高维feature选择或频繁HPO时，用nested validation评估完整流程。",
        "Cells来自同donor时，inner和outer都按实际泛化单位分组。",
      ],
      tune: [
        "先设有限搜索空间与固定budget，再比较outer folds的分布。",
        "Outer方差大时先检查independent groups数量，不通过挑最好fold解决。",
      ],
      fail: [
        [
          "Feature selection在全数据做完才CV",
          "检查预处理和特征筛选的fit位置。",
          "把所有有监督选择放进inner pipeline。",
        ],
        [
          "看outer分数后又扩大搜索",
          "检查是否把outer当新的validation。",
          "记录此选择并保留新的独立test。",
        ],
      ],
      limit:
        "固定分数反例，不是真实拟合或nested CV重采样；用于检查数据可见性与selection逻辑。",
    },
  ),
  "hierarchical-bootstrap": make(
    "hierarchical-bootstrap",
    "同一 donor 多测 cells，真的增加独立证据了吗？",
    "固定4个donor means=[1,2,5,8]；每donor重复m个相同测量。枚举4⁴个按donor有放回bootstrap样本。",
    control(
      "Repeated cells per donor",
      1,
      20,
      1,
      5,
      "Donor数始终4；重复相同值不增加跨donor信息。",
    ),
    (m) => {
      const ds = [1, 2, 5, 8],
        mu = mean(ds),
        variance = mean(ds.map((v) => sq(v - mu))),
        boots: number[] = [];
      for (let n = 0; n < 256; n++) {
        let code = n,
          s = 0;
        for (let j = 0; j < 4; j++) {
          s += ds[code % 4];
          code = Math.floor(code / 4);
        }
        boots.push(s / 4);
      }
      const sd = Math.sqrt(mean(boots.map((v) => sq(v - mu)))),
        naive = Math.sqrt(variance / (4 * m)),
        bins = range(29).map((i) => 1 + i * 0.25),
        counts = bins.map(
          (b) => boots.filter((v) => Math.abs(v - b) < 1e-10).length / 256,
        );
      return {
        stages: [
          stage(
            "保留cluster单位",
            "样本量要同时报告4donors与4m cells。",
            "donor means=[1,2,5,8]",
            ["D1", "D2", "D3", "D4"],
            ds,
            "mean outcome",
          ),
          stage(
            "枚举cluster resamples",
            "每次抽4个donors，有放回；不是从全部cells独立抽。",
            "4^4=256 ordered bootstrap samples",
            ["donors", "cells"],
            [4, 4 * m],
            "count",
          ),
          stage(
            "得到bootstrap分布",
            "重复cells不改变这组donor means的bootstrap分布。",
            `bootstrap SD=${fmt(sd)}`,
            ["cluster bootstrap SD"],
            [sd],
            "mean SD",
            line(bins, counts, "bootstrap mean", "probability mass"),
          ),
          stage(
            "对照伪独立SE",
            "Naive公式错误地把4m测量当独立样本。",
            "SE_naive=sqrt(population variance/(4m))",
            ["Cluster bootstrap SD", "Naive iid SE"],
            [sd, naive],
            "mean SD",
          ),
        ],
        outcomes: [
          metric("Naive iid SE", naive),
          metric("Cluster bootstrap SD", sd),
        ],
      };
    },
    {
      use: [
        "数据有donor、animal、site等cluster且希望泛化到新cluster时使用。",
        "决定先抽group再抽内部测量，需对应实际sampling设计。",
      ],
      tune: [
        "先固定resampling unit与estimand；增加bootstrap次数检查Monte Carlo稳定性。",
        "只有少数groups时，更多bootstrap draws不能创造独立对象；报告局限。",
      ],
      fail: [
        [
          "Cells翻倍后CI异常变窄",
          "检查是否忽略cluster dependence。",
          "按donor重采样并比较naive结果。",
        ],
        [
          "嵌套bootstrap混淆cell-type比例",
          "核是否保持estimand和composition定义。",
          "明确每层重采样规则并做敏感性分析。",
        ],
      ],
      limit:
        "内部cells为完全重复值；精确枚举仅用于小toy，不验证真实区间coverage。",
    },
  ),
  "proper-scoring-rules": make(
    "proper-scoring-rules",
    "报告多少概率，才能最小化长期 expected loss？",
    "真实binary event概率r=.2；报告q，分别计算expected Brier和Log Loss。",
    control(
      "Reported probability q",
      0.05,
      0.95,
      0.05,
      0.5,
      "评分对两个可能结果按真实概率加权，不只看一次是否猜中。",
    ),
    (q) => {
      const r = 0.2,
        terms = [r * sq(1 - q), (1 - r) * sq(q)],
        b = sum(terms),
        nll = -r * Math.log(q) - (1 - r) * Math.log(1 - q);
      return {
        stages: [
          stage(
            "两种结果",
            "Expected loss需考虑event和non-event。",
            "P(Y=1)=.2; P(Y=0)=.8",
            ["event", "non-event"],
            [0.2, 0.8],
            "probability",
          ),
          stage(
            "条件Brier losses",
            "同一个q在不同结果下有不同loss。",
            "Brier=(q−Y)²",
            ["if Y=1", "if Y=0"],
            [sq(1 - q), sq(q)],
            "squared error",
          ),
          stage(
            "按真实发生率加权",
            "诚实报告q=r使expected Brier最小。",
            `EBrier=.2(1−q)²+.8q²=${fmt(b)}`,
            ["event contribution", "non-event contribution"],
            terms,
            "expected loss",
          ),
          stage(
            "分解irreducible与excess",
            "期望最小不代表某个单独样本必然分数最好。",
            "EBrier=r(1−r)+(q−r)²",
            ["irreducible", "excess"],
            [r * (1 - r), sq(q - r)],
            "expected loss",
          ),
        ],
        outcomes: [
          metric("Expected Brier", b),
          metric("Expected Log Loss", nll, "nats"),
        ],
      };
    },
    {
      use: [
        "需要比较概率质量，而非只比较ranking或Accuracy时使用proper scores。",
        "在自然目标分布上评估，并另列action utility。",
      ],
      tune: [
        "先用base-rate predictor建立NLL/Brier baseline，再检查分组calibration。",
        "若重加权loss用于训练，验证时明确目标distribution与权重。",
      ],
      fail: [
        [
          "极端自信的少量错误主导NLL",
          "检查标签质量及probability是否接近0。",
          "记录分位数和案例；不要为好看任意clip后不披露。",
        ],
        [
          "Calibration好却任务没信息",
          "比较恒定prevalence baseline和resolution。",
          "联合ranking、proper score与decision指标评价。",
        ],
      ],
      limit:
        "已知真实r的population算术；真实r未知需用独立样本估计并考虑不确定性。",
    },
  ),
  "label-shift-correction": make(
    "label-shift-correction",
    "只改变 class prior，posterior 要怎样重新归一化？",
    "Source prior=.2、source posterior=.4；假设P(X|Y)不变并改变target prior。",
    control(
      "Target positive prior",
      0.05,
      0.95,
      0.05,
      0.5,
      "只有Label Shift假设成立时才可使用此prior ratio。",
    ),
    (r) => {
      const ratio = [r / 0.2, (1 - r) / 0.8],
        w = [0.4 * ratio[0], 0.6 * ratio[1]],
        z = sum(w),
        p = w[0] / z;
      return {
        stages: [
          stage(
            "Prior ratios",
            "Positive和negative都必须修正。",
            "w_y=πtarget(y)/πsource(y)",
            ["positive ratio", "negative ratio"],
            ratio,
            "ratio",
          ),
          stage(
            "重加权source posterior",
            "这些值尚未归一化，可能大于1。",
            "unnormalized=[.4×w1,.6×w0]",
            ["positive mass", "negative mass"],
            w,
            "mass",
          ),
          stage(
            "重新归一化",
            "分母是所有class重加权质量之和。",
            `Z=${fmt(z)}; posterior=${fmt(p)}`,
            ["target positive", "target negative"],
            [p, 1 - p],
            "probability",
          ),
          stage(
            "比较原始概率",
            "Prior不变时应恢复原posterior=.4。",
            "p_target=(.4r/.2)/[(.4r/.2)+(.6(1−r)/.8)]",
            ["source posterior", "target posterior"],
            [0.4, p],
            "probability",
          ),
        ],
        outcomes: [
          metric("Corrected posterior", p),
          metric("Posterior change", p - 0.4),
        ],
      };
    },
    {
      use: [
        "目标类别比例变动而class-conditional feature distribution稳定时考虑。",
        "需要可信source probabilities与可识别的target prior估计。",
      ],
      tune: [
        "从held-out source calibration和confusion matrix条件数检查开始。",
        "Prior估计对微小噪声敏感时报告范围、正则化与目标标签复验。",
      ],
      fail: [
        [
          "更多positive predictions就断言prevalence升高",
          "检查是否也可能是covariate/concept shift。",
          "收集目标标签或验证Label Shift条件。",
        ],
        [
          "修正后所有概率贴近1",
          "核prior ratio、source支持范围与calibration。",
          "检查near-zero priors和估计不确定性。",
        ],
      ],
      limit:
        "Target prior在toy中已知；没有估计BBSE，也不能从无标签数据自动证明P(X|Y)稳定。",
    },
  ),
};
