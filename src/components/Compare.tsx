import { useLayoutEffect, useRef, useState } from "react";
import { categories, lessons, type Lesson } from "../data/lessons";
import { lessonSearchRank, matchesLesson } from "../lib/search";
import { replaceHash, resultLink } from "../lib/routing";
import { linkedLabForLesson } from "../data/linkedLabs";
import "./compare.css";

const pairs = [
  ["bio-gcn-propagation", "bio-gat-attention", "Spatial GCN ↔ GAT"],
  ["expectation-maximization", "spatial-mdp-design", "EM ↔ Spatial RL"],
  ["count-likelihoods", "scvi", "Count likelihood ↔ scVI"],
  ["agent-workflows", "react-agent-loop", "Workflow ↔ ReAct"],
  ["few-shot-learning", "meta-learning-maml", "Few-shot ↔ MAML"],
  ["rnn", "transformer", "RNN ↔ Transformer"],
  ["bert", "gpt-language-model", "BERT ↔ GPT"],
  ["resnet", "vit", "ResNet ↔ ViT"],
  ["unet", "nnunet", "U-Net ↔ nnU-Net"],
  ["simclr", "moco", "SimCLR ↔ MoCo"],
  ["simclr", "byol", "SimCLR ↔ BYOL"],
  ["q-learning", "sarsa", "Q-learning ↔ SARSA"],
  ["dqn", "ppo", "DQN ↔ PPO"],
  ["ppo", "sac", "PPO ↔ SAC"],
  ["knn", "svm", "kNN ↔ SVM"],
  ["gan", "diffusion", "GAN ↔ Diffusion"],
  ["gradient-descent", "adamw", "SGD ↔ AdamW"],
  ["prediction-heads", "attention-heads", "输出 Head ↔ Attention Head"],
  ["zero-shot-learning", "few-shot-learning", "Zero-shot ↔ Few-shot"],
  ["few-shot-learning", "in-context-learning", "Few-shot ↔ ICL"],
  ["cohort-design", "data-leakage", "Cohort ↔ Leakage"],
  ["domain-shift", "external-validation", "Shift ↔ 外部验证"],
  ["batch-normalization", "layer-normalization", "BatchNorm ↔ LayerNorm"],
  ["random-forest", "xgboost", "Random Forest ↔ XGBoost"],
  ["gcn", "graphsage", "GCN ↔ GraphSAGE"],
  ["ddpm", "ddim", "DDPM ↔ DDIM"],
  ["latent-diffusion", "flow-matching", "Latent diffusion ↔ Flow matching"],
  ["retrieval-augmented-generation", "transfer-lora", "RAG ↔ LoRA"],
  ["offline-rl", "off-policy-evaluation", "Offline RL ↔ OPE"],
] as const;

const comparisonInsights: Record<string, string> = {
  "bio-gat-attention|bio-gcn-propagation":
    "固定同一张图，只改邻居的权重。GCN 按图的度做归一化，GAT 从特征学习分数，再对邻居做 softmax。先看跨边界的权重，再看两侧 feature gap。若错误连边太多，先检查建图。Attention 大小不能证明细胞间有信号传递。",
  "expectation-maximization|spatial-mdp-design":
    "一个 bin 与两颗细胞都相似时，EM 能在给定混合模型下交替更新归属概率与参数。若一次分配会改变下一步的可选动作，才有理由研究序列决策。先用固定规则和 EM 作参照，再检验 RL 的延迟奖励与独立标注是否一致。",
  "count-likelihoods|scvi":
    "想解释某个基因的计数方差，可从 Poisson 与 Negative Binomial 的均值和方差关系开始。想联合学习很多基因的低维表示，可把计数分布放进 scVI 的 decoder。两者处在不同层次。比较时保留原始 counts，分开检查拟合和下游任务表现。",
  "agent-workflows|react-agent-loop":
    "路径已知、检查项固定时，先把每一步的输入输出写成 Workflow。工具返回值会改变下一步时，可以试 ReAct。固定题集和工具权限，记录任务成功率、调用次数与失败后能否退出。",
  "few-shot-learning|meta-learning-maml":
    "Few-shot 描述新任务只有少量标注的情形。MAML 是一种利用多项训练任务学习初始化的方法。先固定 support 和 query 的划分，比较冻结表征加简单分类器与少步微调。训练任务不足时，要格外关注跨任务泛化。",
  "batch-normalization|layer-normalization":
    "BatchNorm 对指定通道跨 batch/空间求统计，通常在 eval 使用 running statistics；LayerNorm 对每个样本/token 的特征轴现算统计。先核对输入形状、统计轴与预训练架构；梯度累积不会合并 BN 每次 forward 的统计量。",
  "random-forest|xgboost":
    "随机森林用 bootstrap 与特征随机性训练多棵树并平均，XGBoost 顺序添加新树来修正当前目标的梯度。表格任务先比较两种基线，固定数据切分、缺失值处理与搜索预算；XGBoost 的学习率、深度和轮数需要联合控制。",
  "gcn|graphsage":
    "GCN 使用归一化邻接聚合；GraphSAGE 强调邻居采样和共享的聚合函数，适合大图上的批量训练与新节点表示。归纳能力还取决于特征、可见边和评估设计，不能仅靠模型名称判断是否泄漏。",
  "ddim|ddpm":
    "DDPM 常采用随机反向采样；DDIM 可复用相同噪声预测训练目标，用不同的路径与时间子序列生成。η=0 时，固定初始噪声与条件的 DDIM 轨迹是确定的；减少步数后仍需评估质量和实际延迟。",
  "flow-matching|latent-diffusion":
    "Latent diffusion 说明去噪在压缩的 latent 表示中进行；flow matching 说明以速度场为训练目标并通过积分生成。两者描述不同设计轴，flow matching 也可以在 latent 空间中工作，不能把它们视作完全互斥的家族。",
  "retrieval-augmented-generation|transfer-lora":
    "RAG 在推理时检索外部资料，再据此生成；LoRA 通过低秩参数更新改变模型行为。知识需要更新、追溯来源时先检查检索，输出格式或任务行为需稳定适配时比较微调；两种方式可以组合，并分别评估检索与生成错误。",
  "off-policy-evaluation|offline-rl":
    "Offline RL 从固定日志学习策略；OPE 估计指定策略的预期回报，是评估工具。两者都受日志覆盖影响；没有 action support 或可信行为概率时，重要性采样不能凭空补齐缺失证据。",
  "attention-heads|prediction-heads":
    "Attention head 是注意力模块里的并行 Q/K/V 分支，用来从不同表示子空间汇聚上下文；prediction head 是 backbone 后接的任务输出模块，把表示转成类别、数值、token 或 mask。它们可以同时出现在一个模型中，但位置与作用不同。",
  "few-shot-learning|zero-shot-learning":
    "Zero-shot 的目标任务没有标注示例；few-shot 允许少量示例。比较时固定任务、模型、测试集与标签空间，明确示例是放进 prompt、用于参数适配还是用于原型计算；这三种 few-shot 实现方式不同。",
  "few-shot-learning|in-context-learning":
    "Few-shot 描述可用标注样例很少的任务设置；in-context learning 是把示例放入 prompt、在推理时不更新权重的一种实现。Few-shot 也可以通过微调或 metric-based 方法完成。",
  "cohort-design|data-leakage":
    "Cohort 先定义哪些个体在什么时间进入研究、何时预测、观察什么结局；leakage 检查模型是否读取了预测时不可用的信息，或让同一个体同时进入训练与测试。时间窗口和切分单位要一起设计。",
  "domain-shift|external-validation":
    "Domain shift 指部署环境的数据关系与训练时不同；external validation 用新时间、地点或人群的独立数据测这种变化对性能的影响。外部验证能揭示问题，但不能单独证明漂移的原因。",
  "rnn|transformer":
    "RNN 逐步更新 hidden state，适合流式输入或较小序列基线；Transformer 用 attention 直接连接位置，训练时更容易并行，但长序列的注意力成本要单独测。",
  "bert|gpt-language-model":
    "BERT 双向读取完整输入，优先用于分类、抽取和表示；GPT 式 LM 用因果掩码预测下一个 token，优先用于开放式生成。两者的预训练目标与可见上下文不同。",
  "resnet|vit":
    "ResNet 的卷积先验适合从局部纹理逐层建特征；ViT 把 patch 当 token 交给 attention。先用相近参数量、预训练数据和输入分辨率比较，不能只比模型名称。",
  "nnunet|unet":
    "U-Net 是编码器、解码器和跳接构成的分割架构；nnU-Net 是依据数据指纹自动配置预处理、网络、训练与后处理的完整流程。需要强医学分割基线时先跑 nnU-Net，再决定改哪里。",
  "moco|simclr":
    "SimCLR 主要使用同一 batch 内的负例，依赖批量和增强质量；MoCo 以动量编码器维护跨 batch 队列。显存限制 batch 时先比较 MoCo，同时检查队列负例是否过时。",
  "byol|simclr":
    "SimCLR 明确拉近正例、拉远负例；BYOL 用在线网络预测动量目标网络，不依赖显式负例。比较时固定 encoder、数据增强和下游评估，避免把训练配方差异误当作目标函数差异。",
  "q-learning|sarsa":
    "Q-learning 的目标使用下一状态最大 Q，是 off-policy；SARSA 使用当前行为策略实际选出的下一动作，是 on-policy。探索动作有风险时，SARSA 会把这种风险纳入学习目标。",
  "dqn|ppo":
    "DQN 用 replay 训练离散动作的 Q 网络，属于 off-policy value-based；PPO 用新采轨迹更新策略，属于 on-policy policy-based。先看动作空间和交互成本，再比较样本效率与训练稳定性。",
  "ppo|sac":
    "PPO 反复用一批新 rollout 做有限更新，随后重采；SAC 可复用旧经验并加入 entropy 目标。连续控制且交互昂贵时先比较 SAC，有大规模稳定模拟器时 PPO 常是清晰基线。",
  "knn|svm":
    "kNN 预测时查训练样本的邻居，表现取决于距离和存储库；SVM 在训练时学习最大间隔边界。小数据先同时跑，两者都要在训练集内完成缩放和选参。",
  "diffusion|gan":
    "GAN 通过生成器与判别器对抗训练，采样通常较快；扩散模型学逐步去噪，采样通常需要多步。比较质量时同时报告多样性、失败案例、训练稳定性与推理延迟。",
  "adamw|gradient-descent":
    "SGD 按梯度与全局学习率更新，可加入 momentum；AdamW 用梯度一、二阶动量做参数级自适应更新，并把 weight decay 解耦。两者都要认真调学习率和调度。",
};

function LessonOptions() {
  return categories.map((category) => (
    <optgroup label={category.label} key={category.id}>
      {lessons
        .filter((item) => item.category === category.id)
        .map((item) => (
          <option value={item.id} key={item.id}>
            {item.title}
          </option>
        ))}
    </optgroup>
  ));
}

const axes = [
  ["all", "全部"],
  ["mechanics", "原理"],
  ["usage", "选型"],
  ["tuning", "调参"],
  ["pitfalls", "排错"],
] as const;
const rows = [
  ["intuition", "一句话直觉", "mechanics"],
  ["core", "核心机制", "mechanics"],
  ["mechanicsSteps", "逐步推演", "mechanics"],
  ["whenToUse", "适用场景", "usage"],
  ["limits", "边界与替代", "usage"],
  ["howToUse", "上手步骤", "usage"],
  ["tuning", "优先调参", "tuning"],
  ["settings", "配置起点", "tuning"],
  ["modifications", "怎么改", "tuning"],
  ["pitfalls", "常见问题", "pitfalls"],
] as const;
type Field = (typeof rows)[number][0];
function Content({ lesson, field }: { lesson: Lesson; field: Field }) {
  if (field === "settings")
    return (
      <dl>
        {lesson.settings.map(({ name, start, adjust }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{start}</dd>
            <dd>{adjust}</dd>
          </div>
        ))}
      </dl>
    );
  const items = lesson[field];
  if (typeof items === "string") return <p>{items}</p>;
  const List = field === "mechanicsSteps" || field === "howToUse" ? "ol" : "ul";
  return (
    <List>
      {items.map((value, i) => (
        <li key={i}>{value}</li>
      ))}
    </List>
  );
}
function Picker({
  side,
  lesson,
  pick,
}: {
  side: string;
  lesson: Lesson;
  pick: (id: string) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const words = query?.trim() || "";
  const matches = words
    ? lessons
        .filter((l) => matchesLesson(l, words))
        .map((lesson) => ({ lesson, score: lessonSearchRank(lesson, words) }))
        .sort((a, b) => b.score - a.score)
        .map((o) => o.lesson)
    : [];
  function close() {
    setQuery(null);
    toggle.current?.focus({ preventScroll: true });
  }
  function select(id: string) {
    close();
    pick(id);
  }
  return (
    <div className="compare-picker">
      <div>
        <label htmlFor={"compare-" + side}>方法 {side}</label>
        <button
          ref={toggle}
          type="button"
          aria-expanded={query !== null}
          aria-label={(query === null ? "搜索" : "关闭搜索") + "方法 " + side}
          onClick={() => {
            if (query !== null) close();
            else {
              setQuery("");
              requestAnimationFrame(() => input.current?.focus());
            }
          }}
        >
          {query === null ? "搜索课程" : "关闭搜索"}
        </button>
      </div>
      <select
        value={lesson.id}
        id={"compare-" + side}
        onChange={(e) => {
          setQuery(null);
          pick(e.target.value);
        }}
      >
        <LessonOptions />
      </select>
      {query !== null && (
        <div
          className="compare-lookup"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
          }}
        >
          <input
            ref={input}
            type="search"
            aria-label={"查找方法 " + side}
            placeholder="中文、缩写或课号"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                matches.length
              ) {
                e.preventDefault();
                select(matches[0].id);
              }
            }}
          />
          {words && (
            <span role="status">
              {matches.length
                ? matches.length +
                  " 门匹配" +
                  (matches.length > 6 ? "，显示前 6 门" : "")
                : "无匹配，试试英文缩写或课号"}
            </span>
          )}
          {matches.slice(0, 6).map((item) => (
            <button
              key={item.id}
              data-pick={item.id}
              onClick={() => select(item.id)}
            >
              <strong>{item.title}</strong>
              <small>{item.englishTitle}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Compare({ routeQuery = "" }: { routeQuery?: string }) {
  const params = new URLSearchParams(routeQuery);
  const find = (id: string | null) => lessons.find((l) => l.id === id);
  const a = find(params.get("a")) || find("rnn")!;
  const b = find(params.get("b")) || find("transformer")!;
  const axis = axes.find(([id]) => id === params.get("axis"))?.[0] || "all";
  const shown = rows.filter((r) => axis === "all" || r[2] === axis);
  const insight = comparisonInsights[[a.id, b.id].sort().join("|")];
  const guide = params.has("guide")
    ? resultLink(new URLSearchParams({ guide: params.get("guide")! }))
    : null;
  const source = find(params.get("from"));
  const backSection = new URLSearchParams({ section: "related" });
  const reading = new URLSearchParams(params.get("reading") || "");
  for (const key of [
    "atlas",
    "path",
    "animations",
    "glossary",
    "guide",
    "practice",
    "transfer",
  ]) {
    if (reading.has(key)) backSection.set(key, reading.get(key) || "");
  }
  const preset = useRef<HTMLDetailsElement>(null);
  const pairTop = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const current = new URLSearchParams({ a: a.id, b: b.id });
  if (axis !== "all") current.set("axis", axis);
  if (guide) current.set("guide", params.get("guide")!);
  if (source) {
    current.set("from", source.id);
    current.set("reading", backSection.toString());
  }
  function focus(el: HTMLElement | null) {
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: "instant" });
  }
  const at =
    params.get("at") === "controls"
      ? "controls"
      : shown.find((row) => row[0] === params.get("at"))?.[0];
  useLayoutEffect(() => {
    if (!at) return;
    if (at === "controls") return focus(controls.current);
    const target = table.current?.querySelector<HTMLElement>(
      '[data-field="' + at + '"]',
    );
    if (target) focus(target);
  }, [at]);
  function pick(left: string, right: string) {
    current.set("a", left);
    current.set("b", right);
    replaceHash("/compare", current);
  }
  function lessonURL(lesson: Lesson, destination: string, field?: Field) {
    const back = new URLSearchParams(current);
    back.set("at", field || "controls");
    const next = new URLSearchParams({ compare: back.toString() });
    if (destination === "animation") {
      const lab = linkedLabForLesson(lesson.id);
      if (lab?.id.startsWith("bio-")) {
        next.set("focus", "parameters");
        return lab.href + "&" + next;
      }
      next.set("animation", "1");
    } else if (destination) next.set("section", destination);
    return "#/lesson/" + lesson.id + "?" + next;
  }
  function bookmark(event: React.MouseEvent<HTMLElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = (event.target as HTMLElement).closest("a");
    if (!link) return;
    const back = new URLSearchParams(link.hash.split("?")[1]).get("compare");
    if (back)
      window.history.replaceState(
        window.history.state,
        "",
        "#/compare?" + back,
      );
  }
  return (
    <main className="utility-page page-gutter compare-page" onClick={bookmark}>
      <div className="utility-heading">
        <a
          href={
            guide?.href ||
            (source ? "#/lesson/" + source.id + "?" + backSection : "#/atlas")
          }
        >
          ←{" "}
          {guide?.label ||
            (source ? "返回原课程 · " + source.title : "算法图谱")}
        </a>
        <h1>方法对比</h1>
        <p>选两门课，逐项看原理和调参依据。</p>
      </div>
      <details className="compare-favorites" ref={preset}>
        <summary>
          常用组合 <span>{pairs.length} 组</span>
        </summary>
        <div className="comparison-presets">
          {pairs.map(([left, right, name]) => (
            <button
              key={name}
              data-pair={left + "|" + right}
              aria-pressed={left === a.id && right === b.id}
              onClick={() => {
                pick(left, right);
                if (preset.current) preset.current.open = false;
                focus(pairTop.current);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </details>
      <div ref={pairTop} tabIndex={-1} className="comparison-pickers">
        <Picker side="A" lesson={a} pick={(id) => pick(id, b.id)} />
        <Picker side="B" lesson={b} pick={(id) => pick(a.id, id)} />
      </div>
      {a === b ? (
        <p className="comparison-same" role="status">
          两侧选了同一门课。更换一侧，再看差异。
        </p>
      ) : (
        insight && (
          <div className="comparison-insight" aria-live="polite">
            <strong>怎么选</strong>
            <p>{insight}</p>
          </div>
        )
      )}
      {a.category !== b.category && (
        <p className="comparison-axis-note">
          {categories.find((c) => c.id === a.category)?.label} 与{" "}
          {categories.find((c) => c.id === b.category)?.label}{" "}
          的任务可能不同。先对齐输入、预测目标和评价指标，再判断两者能否替换或组合。
        </p>
      )}
      <div
        className="compare-axes"
        role="group"
        aria-label="比较维度"
        ref={controls}
        tabIndex={-1}
      >
        {axes.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={axis === id}
            onClick={(e) => {
              if (id === "all") current.delete("axis");
              else current.set("axis", id);
              replaceHash("/compare", current);
              if (
                controls.current &&
                controls.current.getBoundingClientRect().top >
                  window.innerHeight * 0.54
              )
                e.currentTarget.parentElement?.scrollIntoView({
                  block: "start",
                  behavior: "instant",
                });
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="comparison-course-links">
        {[a, b].map((item, i) => (
          <div key={i}>
            <span>{i ? "B" : "A"}</span>
            <a href={lessonURL(item, "")}>{item.title}</a>
            <a href={lessonURL(item, "animation")}>做实验 →</a>
          </div>
        ))}
      </div>
      <div
        className="comparison-table"
        role="table"
        aria-label="逐项比较"
        ref={table}
      >
        <div className="comparison-row comparison-head" role="row">
          <span role="columnheader">比较维度</span>
          {[a, b].map((item, i) => (
            <strong role="columnheader" key={i}>
              {i ? "B" : "A"} · {item.title}
              <small>{item.englishTitle}</small>
            </strong>
          ))}
        </div>
        {shown.map(([field, label, section]) => (
          <div
            className="comparison-row"
            data-field={field}
            role="row"
            key={field}
            tabIndex={-1}
          >
            <strong role="rowheader">{label}</strong>
            {[a, b].map((item, i) => (
              <div key={i} role="cell">
                <strong className="compare-mobile-title">
                  {i ? "B" : "A"} · {item.title}
                </strong>
                <Content field={field} lesson={item} />
                <a
                  className="compare-detail"
                  href={lessonURL(
                    item,
                    field === "modifications"
                      ? "modify"
                      : field === "intuition"
                        ? "intuition"
                        : section,
                    field,
                  )}
                >
                  回看 {i ? "B" : "A"} 的{label} →
                </a>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="compare-footer">
        <button onClick={() => focus(controls.current)}>↑ 切换维度</button>
        <button onClick={() => focus(pairTop.current)}>↑ 更换方法</button>
        <span>复制当前网址即可分享这组对比。</span>
      </div>
    </main>
  );
}
