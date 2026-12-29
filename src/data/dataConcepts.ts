import type { Lesson } from "./lessons";

export const dataConceptLessons: Lesson[] = [
  {
    id: "cohort-design",
    source: {
      label:
        "TRIPOD+AI: reporting clinical prediction model studies (BMJ, 2024)",
      url: "https://www.bmj.com/content/385/bmj-2023-078378",
    },
    title: "Cohort：先定义谁能进入数据",
    englishTitle: "Cohort Design & Prediction Windows",
    category: "training",
    level: "进阶",
    duration: "13 分钟",
    icon: "◌",
    summary:
      "同一台设备，第 45 天发生故障。预测未来 30 天和预测未来 60 天，为什么正确答案会相反？",
    intuition:
      "上一课讨论如何分训练集和测试集。切分之前，先定哪些对象符合条件。按同一套规则选出的这组研究对象叫 Cohort。每次做预测的时刻叫 Index date，在时间轴上记成第 0 天。",
    introduction: {
      question: "先选设备，再给每台设备贴标签",
      caption:
        "模拟记录 · 只纳入今天仍在运行、已有 60 天记录的设备。A、B、C 符合条件。刚装了 5 天的 D 暂不纳入。",
      steps: [
        [
          "先看过去",
          "只用前 60 天发生、到今天已经拿到的数据。这段回看时间叫 Lookback。",
        ],
        [
          "再看未来",
          "预测之后多长时间内会发生故障？这段时长叫 Horizon。这里从第 0 天之后立刻开始观察，没有等待期（Gap = 0）。",
        ],
        [
          "设为 30 天",
          "A、B、C 分别在第 15、45、100 天故障。只有 A 在窗口内，标签依次是 1、0、0。",
        ],
        [
          "改为 60 天",
          "B 也落入窗口，标签变成 1、1、0。设备和历史记录没变，改变的是要回答的问题。",
        ],
      ],
      explain:
        "标签 1 表示窗口内至少发生一次故障。要写 0，得确认整个窗口都能观察到，而且没有事件。这里假设三台设备都有 120 天的完整记录。",
      check: [
        "若 C 只记录到第 5 天，没看到故障，能把 30 天标签写成 0 吗？",
        "不能。没有记录的第 6 到 30 天还可能发生故障。应先标为未知，再按事先约定的规则处理，不能把未知混进阴性。",
      ],
      experiment:
        "先把 Horizon 设为 30，再加到 45。第 45 天正好是终点，留意 B 的标签。下方手算沙盒会换成另一组记录。",
    },
    core: "把预测时点记作 t₀，L 是回看的天数，g 是留给准备行动的等待期，H 是等待结束后观察结果的天数。方括号包含端点，圆括号排除端点。本课用过去的完整日期构造特征 X，并要求在 t₀ 已能拿到记录。标签 Y 只看结果窗口中是否发生事件。",
    equation:
      "X 的事件时间 ∈ [t₀−L, t₀)，获知时间 ≤ t₀。Y = 1 表示在 (t₀+g, t₀+g+H] 内有事件。",
    mechanicsSteps: [
      "先定目标人群、数据来源和纳入与排除条件（Inclusion / Exclusion）。每一步记录还剩多少独立对象、多少条记录，以及排除的理由。",
      "把每次预测对齐到各自的第 0 天。第 −2 天测得的数值，若第 0 天已收到就能用，若第 1 天才收到就不能用。不能只查测量时间。",
      "先跨过 Gap，再量 Horizon。例如 g = 7、H = 14，窗口为 (7, 21]。第 7 天不计，第 8 至 21 天共 14 天，第 22 天也不计。",
      "检查可观察时间（Follow-up）。提前停止观察且此前没有事件，后续结果未知，这属于右删失（Right censoring）。可采用预先规定的标签可用性规则，或使用处理删失的方法。报告由此失去多少样本。",
      "按独立对象分 Train、Validation 和 Test。先切分再拟合预处理。按时间验证时还要确认训练标签在部署前已经可知。报告各组对象数、事件率和缺失，在接近目标场景的独立队列复核。",
    ],
    whenToUse: [
      "纵向医疗、用户流失、设备故障等从历史记录预测未来事件的任务。",
      "同一个人或实体反复出现、结果有明确发生时间、或评估人群可能不同于训练人群时。",
    ],
    limits: [
      "研究队列由纳排规则和数据可得性决定；即使内部指标很高，也不能直接推广到未覆盖的人群。",
      "回顾性记录有缺失、记录频率差异和选择偏倚；队列设计本身不能消除这些问题。",
    ],
    howToUse: [
      "先写一页 cohort specification：来源、对象单位、纳排条件、index date、特征截止时间、预测间隔、label horizon。",
      "画每条样本的时间轴，随机抽查记录时间戳，确认任何特征都不会看到答案或答案之后的信息。",
      "先按独立实体和时间完成划分，再在训练分区上拟合 imputer、normalizer 与编码表。",
      "保存 cohort 构建代码与筛选计数，按训练/验证/测试分别记录样本数、阳性率及关键子群。",
      "将预期部署人群与队列的纳排条件逐项比较；偏差大时规划外部验证或重建队列。",
    ],
    tuning: [
      "lookback 加长会增加历史信息，也会减少有足够历史的对象；比较覆盖率与性能，而非只挑高分窗口。",
      "horizon 越长，标签事件数和目标含义可能变化；应由实际决策时间尺度确定，不按验证分数任意挑选。",
      "多个 index date 会增加样本但造成相关性；设置间隔或按对象分组，评估时同时报告对象数和样本数。",
    ],
    settings: [
      {
        name: "时间窗",
        start:
          "用业务或研究问题确定 index date、lookback L、gap g、horizon H，并画出时间轴。",
        adjust:
          "若特征获取太晚、随访不足或事件定义含糊，先修正时间定义并重建全套分区。",
      },
      {
        name: "纳排与观测条件",
        start:
          "记录每项条件的理由和筛掉的人数；避免以结果发生后的信息来判定纳入。",
        adjust:
          "覆盖率过低时检查数据来源和条件是否必要，修改后需重新评估目标人群。",
      },
      {
        name: "分割单位",
        start:
          "默认按 person 或实体分组；有未来部署场景时再保留时间更晚的独立测试队列。",
        adjust:
          "若同一人多次出现或设备共享来源，扩大 group key，确保分区之间没有实体交叉。",
      },
    ],
    modifications: [
      "做静态图像或单次问卷任务时，可把 index date 理解为采集/判断时点，仍需核查标签形成时间。",
      "有不同场所或时间段时构造多组 cohort，分别报告性能与 calibration，不只合并为一个平均值。",
    ],
    pitfalls: [
      "用最终诊断、出院记录或未来互动来筛选对象或生成特征，会把未来信息带回 index date。",
      "逐条记录随机分割让同一个人的相近记录出现在训练和测试中，造成虚高指标。",
      "用过短 follow-up 的未发生事件样本当作可靠阴性，会引入错误标签。",
    ],
    example:
      "换一个任务。每月首日预测，回看此前 90 天的传感器记录，留 1 天处理延迟，再观察 30 天。结果窗口为 (1, 31]，同一设备的所有预测留在一个分区。医疗研究需另行处理观测与结局定义，不可直接套用此例作临床决策。",
    compareTo: ["data-leakage", "model-evaluation", "external-validation"],
  },
  {
    id: "data-leakage",
    source: {
      label:
        "Kapoor & Narayanan: Leakage and the reproducibility crisis (Patterns, 2023)",
      url: "https://doi.org/10.1016/j.patter.2023.100804",
    },
    title: "数据泄漏：模型偷看了答案",
    englishTitle: "Data Leakage & Split Discipline",
    category: "training",
    level: "入门",
    duration: "11 分钟",
    icon: "↯",
    summary: "预测当天还没收到的报告，为什么会让模型在历史数据上看起来很准？",
    intuition:
      "沿用上一课的第 0 天。今天做决定时，明天才拿到的数据不能用。若训练或评估提前用上了这些信息，离线成绩就可能过于乐观。这是 Data Leakage 的一种。",
    introduction: {
      question: "把时间拨回第 0 天，桌上有哪几份记录？",
      caption:
        "虚构时间线 · 现在预测，之后才知道结果。图里的日期都表示这条信息首次可用的时间。",
      steps: [
        ["第 −40 天", "既往记录已收到，可以用。"],
        [
          "第 −10 天",
          "基线检查结果已收到，也可以用。只看到检查日期还不够，必须确认结果已返回。",
        ],
        [
          "第 +5 天",
          "治疗反应这时才知道。把特征截止日 Cutoff 设成 +5，就会误收这条记录。",
        ],
        [
          "第 +30 天",
          "出院编码也出现了。把截止日推到 +30，会选中 4 条，其中 2 条在预测时还不存在。",
        ],
      ],
      explain:
        "历史数据库里四条都在。要模拟第 0 天，只能用那时已经能读到的字段。按事件发生日筛选，可能误收事后才补进来的信息。",
      check: [
        "如果检查在第 −10 天做，第 +2 天才出报告，预测时能用报告值吗？",
        "不能。检查已做和结果已知是两件事。这个反例里报告的可用日期应改为 +2。下图仍用原例，结果在第 −10 天就已收到。",
      ],
      experiment:
        "从 0 调到 +5，再到 +30。看纳入数和泄漏数分别增加多少，再把截止日拉回 −10。",
    },
    core: "按时间、实体和特征来源审计信息流。典型泄漏包括 outcome 之后的变量、同一对象跨分区、全数据拟合预处理/特征选择，以及对 test set 反复调参。评估集合应模拟未来真正会遇到的样本；任何从验证/测试反馈选择模型的步骤，都使该集合不再是完全独立的最终检验。",
    equation:
      "合法特征：X(t₀) ⊆ information available at t₀；test ∩ model-selection data = ∅",
    mechanicsSteps: [
      "先确定预测时点 t₀ 和真实部署中可见的信息，给每个候选特征标注产生时间与数据来源。",
      "按 person、设备、文档来源或时间切分独立集合；检查重复、近重复和同源样本是否跨分区。",
      "每折单独用训练数据拟合填补规则、标准化、词表和特征选择。训练值为 2、4 时均值是 3，若把留出的 12 算进去，均值就成了 6。验证和测试只能沿用训练时学到的变换，过采样也只在训练部分做。",
      "用验证集调模型和阈值；冻结全部选择后只对锁定的 test set 做一次最终评估，并对异常高分回查泄漏路径。",
    ],
    whenToUse: [
      "任何监督学习评估，尤其是时间序列、重复个体、相似图像或派生文本任务。",
      "模型效果显著超出简单基线、线上表现比离线差、或训练测试样本来源高度相关时。",
    ],
    limits: [
      "没有发现泄漏不等于数据有代表性；还需要检查 cohort 偏倚与 domain shift。",
      "有些共享信息是合法的，例如部署时确实可用的公开知识；判定标准是预测时点与实际使用流程。",
    ],
    howToUse: [
      "列一张特征表，写明字段来源、产生时间、预测时可否获取和潜在答案代理变量。",
      "先定义 split key 与时间规则，在任何学习型预处理之前生成并保存分区 ID。",
      "用训练集 fit 预处理、采样及特征选择；交叉验证时每个 fold 内都重新 fit。",
      "检查跨分区实体 ID、哈希重复、近重复和共享序列；对可能重复的源做抽样人工核查。",
      "记录每次使用验证/测试反馈所做的选择，保留从未参与选择的最终独立评估集。",
    ],
    tuning: [
      "split 粒度从实际独立单位出发；若设备或人的数据相关，按 group 切，而非按行随机切。",
      "时间 gap 根据特征延迟与标签形成过程设定；太短可能泄漏，太长会减少可用样本。",
      "相似度去重阈值先人工核对样本对，再做敏感性分析；不能只靠一个阈值宣称无泄漏。",
    ],
    settings: [
      {
        name: "Split key",
        start:
          "选择真实独立单位，如 patient_id、device_id、document family 或地点。",
        adjust:
          "发现跨分区相同或高度相近样本时，提升到更粗的 group 层级并重做评估。",
      },
      {
        name: "时间截止",
        start: "冻结 t₀，仅保留在 t₀ 之前且部署时可获取的字段。",
        adjust:
          "若字段有处理延迟，把截止提前；若未来信息不可避免，重新定义预测问题。",
      },
      {
        name: "预处理 fit 范围",
        start:
          "每个训练 fold 单独 fit imputer/scaler/selector，验证和测试只 transform。",
        adjust:
          "若流程中有自监督预训练或外部数据，明确记录其是否接触测试样本和标签。",
      },
    ],
    modifications: [
      "检索增强或 foundation model 任务中，还要审计预训练语料/索引与 benchmark 的重叠及时间范围。",
      "若只能取得现成随机分割，明确其相关性限制，并增加跨对象或跨时间测试。",
    ],
    pitfalls: [
      "先做标准化、特征选择、SMOTE，再交叉验证；这些操作已从 holdout 获取统计信息。",
      "把 test set 当成长期排行榜，多次试错后报告其中最高分。",
    ],
    example:
      "同一台设备每分钟生成日志，若随机按行分割，训练与测试几乎是相邻片段。按设备 ID 切分后准确率下降，反而更接近新设备上的真实表现。",
    compareTo: [
      "cohort-design",
      "model-evaluation",
      "external-validation",
      "time-series-forecasting",
      "retrieval-augmented-generation",
    ],
  },
  {
    id: "domain-shift",
    source: {
      label:
        "Moreno-Torres et al.: A unifying view on dataset shift in classification (2012)",
      url: "https://www.sciencedirect.com/science/article/pii/S0031320311002901",
    },
    title: "分布变了，旧规律还可靠吗",
    englishTitle: "Dataset & Domain Shift",
    category: "training",
    level: "进阶",
    duration: "12 分钟",
    icon: "⇢",
    summary:
      "同一个迟到预测模型，近程和远程订单的错误率都没变。为什么总错误率从 16% 升到了 25%？",
    intuition:
      "先数两种订单各有多少，再算每组会错几单。远程订单更难预测。它们占的份额越大，整体就越容易出错。这样的数据变化是 Domain Shift 的一种情形。",
    introduction: {
      question: "换到新城区，先查哪两个数字？",
      caption:
        "虚构算例 · 两个城区各有 1,000 单。每次把迟到或准时猜反，都算错一次。以下算的是预期错单数。",
      steps: [
        [
          "组内",
          "A 组是近程，错误率 10%。B 组是远程，错误率 40%。两个城区都按这组假设算。",
        ],
        [
          "旧城区",
          "远程占 20%。近程错 800 × 10% = 80 单，远程错 200 × 40% = 80 单。合起来 160 单，占 16%。",
        ],
        [
          "新城区",
          "远程占 50%。近程错 500 × 10% = 50 单，远程错 500 × 40% = 200 单。合起来 250 单，占 25%。",
        ],
        [
          "多出的 90 单",
          "300 单从近程换成远程。每换 100 单，预期多错 40 − 10 = 30 单。换 300 单就多错 90 单。",
        ],
      ],
      explain:
        "旧城区是 Source，新城区是 Target。整体错误率 Risk 是各组错误率的加权平均。这里 25% − 16% = 9 个百分点。仅凭这个差值，无法断定模型在某组变差了。",
      check: [
        "如果新城区远程占 30%，每千单预计错多少？",
        "近程错 700 × 10% = 70 单，远程错 300 × 40% = 120 单。合计 190 单，比旧城区多 30 单，错误率高 3 个百分点。",
      ],
      experiment:
        "把远程占比调到 0.2，固定为对照。再调到 0.3 和 0.5，核对多错的单数。",
    },
    core: "X 是预测时的输入，例如路程和天气。Y 是事后记录的真实标签，例如是否迟到。P(Y|X) 读作给定输入后，真实标签的概率分布。训练和使用环境里的输入与标签组合 P(X,Y) 可能不同。判断哪种 Shift，关键是问哪些关系仍然成立。",
    equation:
      "P_train(X,Y) ≠ P_target(X,Y)   ·   Risk = (1 − w) × 0.1 + w × 0.4",
    mechanicsSteps: [
      "先写清 Source 和 Target 的地点、时间、设备、采集流程和标签定义。算例中的 w 是远程订单在新城区的占比。比较两地各组的样本数、错误率和概率校准，保留一批目标域标签做独立检验。",
      "Covariate Shift 假设输入分布 P(X) 变了，给定同样输入时的 P(Y|X) 保持稳定。例子只固定了两组平均错误率。组内的雨天订单可能变差，晴天订单同时变好，平均数看不出来。",
      "Concept Shift 指 P(Y|X) 变了。例如把迟到的界线从 10 分钟改成 5 分钟，同样的路程和天气也可能对应不同的迟到概率。先核对定义，再决定是否重新标注或训练。",
      "Label Shift 则假设真实迟到比例 P(Y) 改变，但分别在迟到和准时的订单中，输入分布 P(X|Y) 保持稳定。它和远程订单比例变化是两个问题，单看模型发出了多少次提醒无法确认这个假设。",
      "另算一个 Label Shift 例子。假设真实迟到率从 20% 升到 50%，旧模型对某个输入给出的迟到概率 40% 可信。按新旧类别比例加权，迟到一项是 0.4 × (0.5 / 0.2) = 1，准时一项是 0.6 × (0.5 / 0.8) = 0.375。再除以两项之和，新概率为 1 / 1.375 = 8/11。只有满足上述假设，才能这样修正。",
      "对照目标域的真实错单数。若明显超过换算预期，逐组查标签和输入是否变了，比较重加权、校准、微调或重训的结果。最后用未参与调整的新样本复验。",
    ],
    whenToUse: [
      "模型从一个机构、年份、地区、设备或语言转移到另一处。",
      "上线后输入分布、阳性率或错误模式出现漂移时。",
    ],
    limits: [
      "只看无标签输入分布无法证明 P(Y|X) 没变；真正的目标域表现需要可核验的标签或可信代理。",
      "Importance Weighting 只能改变已有样本的权重。若旧城区完全没有远程单，连 40% 的错误率都无从估计。先补远程单和真实标签，再评估模型。",
      "Unlabelled prediction frequencies 改变不能单独证明 P(X|Y) 稳定；Label Shift 的 prior correction 需要额外假设及目标域复验。",
    ],
    howToUse: [
      "写清目标使用环境，记录训练和目标数据的时间、采集流程、人口/对象组成和标签定义。",
      "比较特征分布、缺失率、基率与分组表现；绘制随时间的误差与校准曲线。",
      "优先获取一批独立目标域标签，建立不参与调参的目标域测试。",
      "若使用重要性加权，先检查 source/target 的支持重叠及权重极值；报告假设和有效样本量。",
      "改动模型或阈值后，在新的时间段或独立站点重做评估。",
    ],
    tuning: [
      "漂移监测窗口太短会有噪声，太长会延迟发现；按事件量和使用频率选择。",
      "重加权时裁剪极大权重可降低方差，但引入偏差；用目标域验证比较。",
      "微调强度受目标域标注量控制；样本少时从校准、head 或低学习率微调开始，并与旧模型比较。",
    ],
    settings: [
      {
        name: "目标域划分",
        start: "先保留一个独立地点或较晚时间段，不参与模型与阈值选择。",
        adjust: "若目标场景涵盖多地点或人群，分别报告，而不是仅用合并平均数。",
      },
      {
        name: "监测指标",
        start: "同时跟踪输入缺失、标签基率、性能和校准；设人工复核触发条件。",
        adjust:
          "只有无标签数据时把漂移信号当作调查线索，补充标签后再判定性能变化。",
      },
      {
        name: "适应策略",
        start: "先以未经适应的模型建立目标域 baseline，再试校准、微调或重训。",
        adjust:
          "当标签机制改变或训练覆盖不足时优先补数据与重定义任务，避免只调阈值。",
      },
    ],
    modifications: [
      "文本模型需额外看语言、领域词汇和标注规则；视觉模型需看相机、光照和压缩方式。",
      "多源训练可增加覆盖，但不能替代真正目标域的独立检验。",
    ],
    pitfalls: [
      "把任何性能下降都归因于 covariate shift，忽略标签定义或标注过程发生变化。",
      "在目标测试集上反复调整模型，然后仍称它为外部独立验证。",
    ],
    example:
      "在白天摄像头数据训练的目标检测器移到夜间：先看亮度与物体类别频率，再采集少量夜间标注检查每类召回；若夜间出现训练中没有的物体，仅做亮度归一化并不能解决。",
    compareTo: [
      "external-validation",
      "cohort-design",
      "calibration-uncertainty",
      "label-shift-correction",
      "importance-sampling",
    ],
  },
  {
    id: "external-validation",
    source: {
      label:
        "Riley et al.: External validation of clinical prediction models using big datasets (BMJ, 2016)",
      url: "https://www.bmj.com/content/353/bmj.i3140",
    },
    title: "外部验证：换个地方还能用吗",
    englishTitle: "External & Temporal Validation",
    category: "training",
    level: "进阶",
    duration: "10 分钟",
    icon: "⊞",
    summary:
      "把迟到提醒搬到另一个城区，提醒还能信几成？用一批没参与训练和调参的新订单，检验原来那套规则。",
    intuition:
      "上一课改变了远程订单的比例。这次换个问题，改看真正迟到的订单占多少。外部验证（External Validation）要先把模型和提醒规则定好，再到新环境中检查实际结果。",
    introduction: {
      question: "抓到了八成迟到订单，发出的提醒就有八成准吗？",
      caption:
        "模拟新城区的 1,000 单 · 每单至多提醒一次。先按事后记录分组，再看模型给谁发了提醒。",
      steps: [
        [
          "实际迟到",
          "200 单迟到。提醒命中 160 单（TP），漏掉 40 单（FN）。用全部迟到单作分母，命中率 TPR = 160 / 200 = 80%。",
        ],
        [
          "实际准时",
          "800 单准时。误报 80 单（FP），其余 720 单正确放行（TN）。用全部准时单作分母，误报率 FPR = 80 / 800 = 10%。",
        ],
        [
          "收到提醒",
          "把两组收到的提醒合在一起。共发出 160 + 80 = 240 条，其中 160 条命中。提醒的准确比例 PPV = 160 / 240 ≈ 66.7%。",
        ],
      ],
      explain:
        "TPR（Recall 或 Sensitivity）从实际迟到的订单出发。PPV（Positive Predictive Value，也叫 Precision）从收到提醒的订单出发。两者都数中了 160 单，分母却相差 40 单。",
      check: [
        "迟到率降到 5%，假设 TPR 和 FPR 不变。40 条命中和 95 条误报，PPV 的分母是多少？",
        "分母是全部 135 条提醒。PPV = 40 / 135 ≈ 29.6%。若除以 50 条真实迟到单，算出的 80% 是 TPR。",
      ],
      experiment:
        "先把 0.20 固定为对照，再调到 0.05。对着表里的「发提醒」一列，找出 PPV 下降的原因。",
    },
    core: "从同一批数据随机留出一部分做内部测试，主要回答在相似环境下表现怎样。把开发期间的规则冻结，到没参与开发的新地点做 External Validation，或用后续独立时段做 Temporal Validation，才能直接检验相应场景。还要分别检查模型能否把高风险样本排在前面（Discrimination），以及预测的概率和实际发生比例是否一致（Calibration）。",
    equation:
      "TPR = TP / (TP + FN)   ·   FPR = FP / (FP + TN)   ·   PPV = TP / (TP + FP)",
    mechanicsSteps: [
      "确定要验证的承诺。测试换城区就留出新城区，测试下个月就按时间切分。规定在哪一刻预测、何时能看到标签、什么情况算迟到，并排查重复记录。",
      "锁定开发时选好的权重、预处理、阈值、标签定义和评估代码。例如开发时用均值和标准差做标准化，验证时沿用原来两个数。用新城区重新估计它们就改变了处理规则。",
      "先对新订单产生预测，再对照真实标签。逐单记下命中 TP、误报 FP、漏报 FN 和正确不提醒 TN，按上面的分母重算各项比例。阈值不变，实测 TPR 和 FPR 仍可能改变。",
      "报告总体和关键子组的样本量、事件数、指标及置信区间。若结果偏离预期，先查标签、采集方式和人群构成。若用新订单调整阈值或重训，保留原验证结果，再找独立数据评价更新后的系统。",
    ],
    whenToUse: [
      "准备将模型用于训练数据之外的时间、地点、机构、设备或人群前。",
      "论文或产品声称模型具有可迁移性、鲁棒性或广泛适用性时。",
    ],
    limits: [
      "一次外部验证只覆盖所选场景，不能证明所有未来环境都可靠。",
      "外部队列若结局定义不同或标签质量差，指标变化不能简单解释为模型本身失效。",
    ],
    howToUse: [
      "在看外部结果之前明确模型版本、阈值、主要指标和目标子群。",
      "核对开发和外部 cohort 的变量含义、采集时点、缺失处理与标签 horizon。",
      "用 AUROC 或 Precision–Recall 曲线检查排序，用校准曲线对照预测概率与实际比例。另报概率误差 Brier Score 和当前阈值下各类错误的数量。",
      "按地点、年份、设备或人口子群展示表现和样本量，避免总平均掩盖失效。",
      "若需调整参数或重校准，把此队列标为适应数据，并用独立新队列确认调整效果。",
    ],
    tuning: [
      "外部队列选择由预期使用范围决定：时间外推用后续年份，地域外推用不同地点。",
      "样本量和事件数不足时估计不稳定；报告置信区间，不因单次数值好看而过度解读。",
      "指标需覆盖 ranking、probability 与行动阈值；阳性率变化时 PR 与阈值指标尤其要重算。",
    ],
    settings: [
      {
        name: "独立轴",
        start:
          "按预期迁移风险选择时间、地点、设备或人群中至少一个真正独立的轴。",
        adjust:
          "若声称能推广到新对象，按对象隔离训练与测试。复用开发时固定的处理规则，同时排查重复实体和测试信息是否参与拟合。",
      },
      {
        name: "冻结内容",
        start: "锁定模型、特征变换、阈值、标签映射和主要指标。",
        adjust:
          "任何外部结果驱动的修改都要记作 model update，并在额外独立队列检验。",
      },
      {
        name: "报告粒度",
        start: "同时报告样本数、事件数、置信区间、总体与预先定义的子群。",
        adjust: "子群数据稀少时合并或延长收集窗口，并明确估计不稳定。",
      },
    ],
    modifications: [
      "在线模型可做前瞻性 shadow evaluation，但仍要冻结用于比较的版本和分析计划。",
      "跨语言或跨模态迁移要检查任务定义是否仍相同，不能只看输入表面变化。",
    ],
    pitfalls: [
      "把同一数据源的另一随机折称为外部验证；它没有测试来源或时间变化。",
      "在外部集合上优化阈值后，将同一集合上的提升当作独立证据。",
    ],
    example:
      "用 2023 年工厂 A 的传感器训练故障模型，在 2025 年工厂 B 上固定模型测召回、误报和概率校准；若需要用 B 的标签重新校准，应再用 B 的之后月份或工厂 C 检验。",
    compareTo: ["model-evaluation", "domain-shift", "cohort-design"],
  },
  {
    id: "calibration-uncertainty",
    source: {
      label:
        "Guo et al.: On Calibration of Modern Neural Networks (ICML, 2017)",
      url: "https://proceedings.mlr.press/v70/guo17a.html",
    },
    supplementarySources: [
      {
        label:
          "Gupta & Ramdas · Top-label calibration and multiclass-to-binary reductions (ICLR 2022)",
        url: "https://arxiv.org/abs/2107.08353",
      },
    ],
    title: "模型的 90% 真的有九成把握吗",
    englishTitle: "Probability Calibration & Uncertainty",
    category: "training",
    level: "进阶",
    duration: "12 分钟",
    icon: "◔",
    summary:
      "100 单都报了 90% 的信心，恰好猜对 90 单。夜间的订单也有九成猜对吗？",
    intuition:
      "上一课数的是收到提醒的订单。这次把所有信心相同的预测放在一起，无论模型猜迟到还是准时，都对照事后的真实结果。Calibration 问的是这一批预测的信心和实际正确率能否对上。",
    introduction: {
      question: "总体正好九成，分开看呢？",
      caption:
        "模拟 100 单 · 每单预测中最高的概率都是 90%。上面九行是白天，最后一行是夜间。切换时段，数亮起的订单。",
      steps: "calibration-groups",
      explain:
        "这里先检查 Confidence Calibration。夜间只有 10 单，差距值得调查，还需要更多独立订单复验。即使这一档完全吻合，也要检查信心为 60%、70% 等其他档的表现。",
      check: [
        "为什么不能把两个时段的正确率直接取平均？",
        "两个时段的订单数相差九倍。按单数加权才得到 (84 + 6) / (90 + 10) = 90%。把 93.3% 和 60% 等权平均，回答的是两个时段各占一半时会怎样。",
      ],
      experiment:
        "下面换成一条三分类预测。把温度 T 从 1 调到 0.5，再调到 2。观察最高概率如何变化，以及排第一的类别有没有换。",
    },
    core: "如果关心的是迟到概率本身，就把所有给出相近迟到概率的订单放在一组，比较平均预测概率与真实迟到比例。若关心模型选出的类别是否正确，像上例一样按最大概率分组，比较平均信心与正确率。这叫 Confidence Calibration。再按预测出来的类别拆开，例如把猜迟到和猜准时的订单分开，各自按信心检查，就是更严格的 Top-label Calibration。",
    equation:
      "P(Y=1 | p̂≈p) ≈ p   ·   p̂_T = softmax(z/T), T > 0   ·   二分类 Brier = (1/n)Σ(p̂ᵢ−yᵢ)²",
    mechanicsSteps: [
      "先冻结模型。为每个样本保存原始分数 Logits 和真实标签。另留一份 Calibration Set 来选温度，保留最终 Test Set 检查效果。",
      "把相近信心的预测归为一档（Bin），每档记录样本数。画 Reliability Diagram，横轴是平均信心，纵轴是实际正确率。夜间组在 (0.90, 0.60)，低于对角线，说明这批预测过于自信。",
      "对每档取平均信心与正确率之差的绝对值，再按样本占比加权，得到 Expected Calibration Error（ECE）。上例若只按信心分箱，所有订单在同一档，ECE 为 0。再按时段拆开看才发现误差抵消。分箱太细会放大小样本波动。",
      "Temperature Scaling 用同一个正数 T 去除每条预测的各类 Logits，再用 Softmax 转为概率。T 大于 1 会缩小分数间距，T 小于 1 会拉开间距。同一样本内最大值所在的类别 Argmax 保持不变。",
      "在 Calibration Set 上选使负对数似然 NLL 最小的 T。给真实类别的概率越小，惩罚 −log(p) 越大。固定 T 后，在 Test Set 上比较校准前后的可靠性图、NLL 和 Brier Score。多分类的 Brier 对各类平方误差求和后再按样本平均。概率损失还受区分能力影响，不能单独证明校准改善。",
    ],
    whenToUse: [
      "输出概率会进入风险分层、资源分配、阈值决策或模型融合时。",
      "准确率不错但置信度过高、阈值跨环境失效，或需要比较不同子群的概率质量时。",
    ],
    limits: [
      "整体校准可以很好却在某些子群很差；因此需要分组检查并报告样本量。",
      "Temperature Scaling 不保证多分类中不同样本按某一类别概率的排序不变。它也不能测出模型因缺少知识产生的不确定性（Epistemic Uncertainty），或单独用于检测分布外输入（OOD）。换到新环境后需要重新验证。",
    ],
    howToUse: [
      "保留验证 logits，不要先只保存 argmax 类别；多类任务按任务需求检查 top-label 或 classwise 校准。",
      "画 reliability diagram，报告分箱和每箱样本数，并补充 Brier score 或 NLL。",
      "在独立验证集拟合 T；在测试集只应用固定 T，不让测试标签参与选择。",
      "按 cohort、时间、站点或关键群体复核校准，比较重新校准前后的概率质量。",
      "为决策阈值单独分析 precision/recall 与代价；不要把校准改进误作所有决策指标都提升。",
    ],
    tuning: [
      "温度 T=1 表示不变；T>1 通常软化过高置信度，但实际最优值须由验证集求得。",
      "分箱数量影响 ECE 方差与分辨率，展示多个合理分箱或采用平滑诊断避免单值误导。",
      "当验证集太小或目标域变化快时，再校准可能过拟合；优先补充数据并监测时段表现。",
    ],
    settings: [
      {
        name: "校准数据",
        start: "在训练之外保留与使用环境接近的有标签验证集。",
        adjust:
          "环境已变化时用新时间/地点的独立标签重新评估；重新拟合后另留测试。",
      },
      {
        name: "温度 T",
        start: "从 T=1 出发，在验证 logits 上优化 NLL 并约束 T>0。",
        adjust:
          "T 很大或很小时检查数据量、模型错误及标签质量，不能靠缩放修正错误排序。",
      },
      {
        name: "诊断粒度",
        start: "报告总体与关键子群的可靠性图、Brier/NLL 和样本数。",
        adjust: "分箱样本太少则合并箱或扩大数据；重要子群单独校验。",
      },
    ],
    modifications: [
      "二分类可考虑 Platt scaling 或 isotonic calibration，但更灵活的方法需要更多验证数据。",
      "若需要可信区间或 OOD 告警，应研究专门的不确定性与分布外方法，不把 softmax confidence 当作保证。",
    ],
    pitfalls: [
      "把 0.9 softmax 概率理解为模型有 90% 的“自知之明”，却没有用独立标签验证。",
      "在测试集拟合 T，或只报告总体 ECE 而忽略低基率与子群失准。",
    ],
    example:
      "一批图片预测中，模型说 0.9 的样本只有 0.7 实际正确。固定模型后在验证集上学习温度，让这批分数更接近频率；仍需在新相机数据上重新检查。",
    compareTo: ["model-evaluation", "domain-shift", "external-validation"],
  },
  {
    id: "class-imbalance",
    source: {
      label: "Lin et al.: Focal Loss for Dense Object Detection (ICCV, 2017)",
      url: "https://openaccess.thecvf.com/content_iccv_2017/html/Lin_Focal_Loss_for_ICCV_2017_paper.html",
    },
    title: "少数类稀少时怎么学",
    englishTitle: "Class Imbalance & Focal Loss",
    category: "training",
    level: "进阶",
    duration: "11 分钟",
    icon: "◕",
    summary:
      "多数类占据大部分梯度与指标时，先看每类错误，再决定权重、采样、focal loss 或阈值。",
    intuition:
      "一万张背景图里只有几十个目标，模型总说“没有”也能拿到好看的 accuracy。要让少数类的错被看见，同时留意误报会不会因此暴增。",
    core: "类别不平衡不自动代表要重采样。先报告基率、confusion matrix、每类 precision/recall 与 PR 曲线。类权重改变训练错误的相对代价；重采样改变 batch 组成；focal loss 的 (1−p_t)^γ 抑制易分类样本梯度；阈值选择改变预测决策而不改变训练模型。四者解决问题的层面不同，且都要在真实基率的独立验证/测试集评估。",
    equation: "Focal loss = −α_t(1−p_t)^γ log(p_t);  γ=0 时退回加权 CE",
    mechanicsSteps: [
      "统计训练、验证与预期部署的每类样本数和事件率，明确误报与漏报各自的代价。",
      "先用普通 cross-entropy 训练 baseline，检查 per-class recall、precision、PR 曲线及概率校准。",
      "若易负例淹没训练信号，比较 class weighting、训练集内重采样或 focal loss；它们分别改变代价、样本频率和难度权重。",
      "检查 weighting 改变的概率目标：synthetic constant-feature population 的 true positive rate r=.2，weighted Log Loss 用 w₁=3、w₀=1 时，population 最优报告 p*=w₁r/[w₁r+w₀(1−r)]=3/7，而非.2。它是此目标的解析 optimum，不是任意有限模型必然输出的值。",
      "在保持自然基率的验证集选择阈值，在独立测试集报告 confusion matrix、每类指标及误报数量。",
    ],
    whenToUse: [
      "稀有事件识别、异常检测、密集目标检测或多标签任务中，少数类性能被总体 accuracy 掩盖。",
      "需要明确调节 precision/recall 或不同类别错误代价时。",
    ],
    limits: [
      "极少正例会让验证指标方差很大，重加权无法替代更多高质量标注。",
      "采样或权重会改变训练概率与校准；若需要可靠风险概率，应在自然分布上检查并可能重新校准。",
      "Class weighting 与对 calibrated probabilities 作 cost-based thresholding 不是所有有限模型、regularization 和 capacity 条件下都等价；应分别验证概率质量与 action utility。",
    ],
    howToUse: [
      "先检查标签质量与各分区基率，确认少数类不是编码错误或 cohort 选择造成。",
      "用真实基率验证集报告 PR-AUC、少数类 precision/recall 与具体误报数，不只报告 accuracy。",
      "先试普通 CE 和阈值选择；训练时确实被多数类主导，再加入 class weight 或 focal loss。",
      "任何过采样、欠采样或合成样本只在训练 fold 内完成，避免跨分区泄漏。",
      "最终阈值结合场景成本选定，另做 calibration 与时间/群体分层检查。",
    ],
    tuning: [
      "class weight 从轻度上调开始，观察少数类召回与多数类误报的交换；不要盲目使用极端反频率。",
      "focal γ 从 0 的 CE 基线开始逐步增大；太大可能忽视大量有用的易样本。",
      "阈值用验证集在明确的 precision 或 recall 目标下选择，部署基率变化时需复核。",
    ],
    settings: [
      {
        name: "主要指标",
        start: "预先指定每类 recall/precision、PR-AUC 与单位样本误报数。",
        adjust: "误报代价更高时提高精度约束，漏报代价更高时提高召回约束。",
      },
      {
        name: "类权重 / α",
        start: "先设无权重 CE；若少数类学不到，再小步提高其权重。",
        adjust: "观察梯度和误报；权重过大导致多数类大幅退化时回退。",
      },
      {
        name: "Focal γ / 阈值",
        start: "γ=0 是 CE 参照；阈值在自然基率验证集上独立选择。",
        adjust:
          "易负例仍主导时试更大 γ；若 calibration 或整体表现变差，回到简单损失。",
      },
    ],
    modifications: [
      "多标签任务逐标签设阈值，并避免把每个标签出现率差异简单汇总。",
      "稀有事件的评估可增加置信区间和不同时间段的基率分析，以免一次幸运切分误导。",
    ],
    pitfalls: [
      "为平衡类别而改变测试集比例，却把该测试 precision 当成实际使用结果。",
      "把 focal loss 当成万能默认值；样本难度可能来自错误标签，过度关注它们会更糟。",
    ],
    example:
      "1% 的图像含目标，永远预测背景可得 99% accuracy。先记录目标召回与每千张误报，再比较 CE、类权重和 focal loss；最终在保持 1% 基率的测试集复核阈值。",
    compareTo: [
      "loss-functions",
      "model-evaluation",
      "calibration-uncertainty",
      "proper-scoring-rules",
      "bayes-decision-thresholds",
      "label-shift-correction",
    ],
  },
];
