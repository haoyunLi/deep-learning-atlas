// Independent checks for the optional, ungraded transfer questions.
// Run with: node scripts/validate-transfer-checks.mjs
import assert from "node:assert/strict";
import { createLoader } from "./lib/load-ts.mjs";
const load = createLoader();
const { exercises } = load("src/data/exercises.ts");
const { exerciseVariations: items } = load("src/data/exerciseVariations.ts");
const { lessons } = load("src/data/lessons.ts");
const original = new Map(
  lessons.flatMap((lesson) =>
    exercises[lesson.id].map((question) => [question.id, question]),
  ),
);
const unique = new Set();
for (const [id, problem] of Object.entries(items)) {
  const base = original.get(id);
  assert.ok(base, id + " must link to an existing exercise");
  assert.ok(id.endsWith("-" + base.kind));
  assert.ok(
    problem.question.length > 15 &&
      problem.question !== base.question &&
      !unique.has(problem.question),
    id + " must pose a new problem",
  );
  unique.add(problem.question);
  assert.equal(problem.options.length, 3, id);
  assert.equal(new Set(problem.options.map((x) => x.trim())).size, 3, id);
  assert.ok(
    Number.isInteger(problem.answer) && problem.options[problem.answer]?.trim(),
    id,
  );
  assert.equal(problem.steps.length, 2, id);
  assert.ok(
    problem.steps.every((x) => x.trim().length >= 12),
    id,
  );
  assert.doesNotMatch(JSON.stringify(problem), /NaN|undefined|Infinity/, id);
}
// Compare the selected text against independently calculated quantities rather
// than asserting fixed answer letters. Each prompt must carry its own inputs.
const checked = new Set();
function check(id, required, expected) {
  const item = items[id];
  assert.ok(item, id);
  for (const token of required)
    assert.ok(item.question.includes(token), id + " missing " + token);
  const selected = item.options[item.answer];
  if (expected instanceof RegExp) assert.match(selected, expected, id);
  else assert.equal(selected, String(expected), id);
  checked.add(id);
}
const m = (lesson, tokens, answer) =>
  check(lesson + "-mechanism", tokens, answer);
const d = (lesson, tokens, answer) =>
  check(lesson + "-decision", tokens, answer);
const sum = (xs) => xs.reduce((total, x) => total + x, 0);
const dot = (xs, ys) => sum(xs.map((x, i) => x * ys[i]));
const norm = (xs) => xs.map((x) => x / sum(xs));
const softmax = (xs) => norm(xs.map((x) => Math.exp(x - Math.max(...xs))));
const pct = (x) => Math.round(100 * x) + "%";
const signed = (x) => String(x).replace("-", "−");

m(
  "knn",
  ["[2, 4, 9]", "[3, 1, 1]"],
  dot([2, 4, 9], norm([3, 1, 1])).toFixed(1),
);
d("knn", ["k = 1", "缩放"], /更大的 k/);
m(
  "expectation-maximization",
  ["0.12", "0.08", "0.20"],
  norm([12, 8, 20])[0].toFixed(2),
);
m(
  "em-objective-diagnostics",
  ["[0, 2]", "[0.6, 0.2]"],
  dot([0, 2], norm([0.6, 0.2])),
);
const relative = softmax([-0.2, -1.2]);
const shifted = softmax([-3.2, -4.2]);
assert.ok(Math.abs(shifted[0] - relative[0]) < 1e-12);
m(
  "spatial-assignment",
  ["[0.2, 1.2]", "加 3"],
  "仍约 " + shifted[0].toFixed(3),
);
d("spatial-assignment", ["预算", "两次"], /下一次.*信息和预算/);
assert.ok(Math.abs(softmax([Math.log(3), 0])[0] - 3 / 4) < 1e-12);
m("attention", ["都是 0", "ln 3"], "3/4");
m(
  "attention-heads",
  ["512", "16", "总投影宽度也固定"],
  512 / 16 + " 和 " + 16 * (512 / 16),
);
m("transformer", ["长度固定为 1", "2L"], (1 * 128) / (1 * 64) + " 倍");
m(
  "reinforcement-learning",
  ["立刻得 3", "得 4", "0.5"],
  3 > 4 * 0.5 ? "A" : "B",
);
m(
  "ppo",
  ["1.4", "0.2", "−2"],
  signed(Math.min(1.4 * -2, Math.min(1.2, Math.max(0.8, 1.4)) * -2)),
);
const inside = [0, 14, 15].filter((day) => day > 0 && day <= 14);
assert.equal(inside.length, 1);
m("cohort-design", ["14 天", "0", "左开右闭"], "第 " + inside[0] + " 天");
m("gcn", ["[2, 0, 4]", "W = 1", "自环"], sum([2, 0, 4]) / 3);
m("gat", ["1 与 3", "设为 0"], dot(softmax([0, 0]), [1, 3]));
const points = [
  ["A", 0, 1],
  ["B", 3, 1],
  ["C", 10, 1],
  ["D", 0, 2],
];
const edges = points.flatMap(([from, x, section], i) =>
  points
    .slice(i + 1)
    .flatMap(([to, y, other]) =>
      section === other && Math.abs(x - y) <= 8 ? [from + "—" + to] : [],
    ),
);
m(
  "bio-graph-construction",
  ["0、3、10", "8 μm", "另一 donor"],
  edges.join(" 与 "),
);
const endpoints = [1, 9].map((x) => 0.8 * x + (0.2 * sum([1, 9])) / 2);
m(
  "bio-gcn-propagation",
  ["[1, 9]", "平均值", "0.8x + 0.2Sx"],
  (endpoints[1] - endpoints[0]).toFixed(1),
);
d("bio-gcn-propagation", ["跨 boundary", "边数"], /随机移除等量边/);
m(
  "bio-gat-attention",
  ["[ln 2, 0, 0]", "τ = 1", "[1, 4, 0]", "[1, 1, 0]"],
  dot(softmax([Math.log(2), 0, 0]), [1, 1, 0]),
);
d(
  "bio-gat-attention",
  ["两条同分边", "新增两条", "四条边的 logits 完全相同", "softmax"],
  "降为 1/" + softmax([0, 0, 0, 0]).length,
);
m(
  "bio-graphsage-sampling",
  ["20 个", "有放回", "5 次"],
  "约 " + (100 * (19 / 20) ** 5).toFixed(1) + "%",
);
m("bio-count-vae", ["μ = 4", "调到 8"], 4 + 4 ** 2 / 8);
m(
  "bio-contrastive-design",
  ["positive 排在首位", "[6, 3, 3]"],
  "仍是 ln " + 1 / norm([6, 3, 3])[0],
);

// Count actual valid windows, including left/right padding, for dilation 2.
const locations = Array.from({ length: 17 }, (_, i) => 2 * i).filter(
  (left) => left + 2 * (3 - 1) < 32 + 2,
);
m("cnn", ["32", "宽 3", "stride = 2", "padding 1", "改成 2"], locations.length);
const scoreCells = (patch) => ((224 / patch) ** 2) ** 2;
m(
  "vit",
  ["224 × 224", "16 减到 8", "不加特殊"],
  scoreCells(8) / scoreCells(16) + " 倍",
);
d("unet", ["面积占比", "前景和背景"], /标注的前景占比误差/);
m("detection-metrics-nms", ["另一类别", "按类别分别"], "A 与 B");
m(
  "xgboost",
  ["G = 4", "H = 2", "0.3", "提到 4"],
  signed(((-0.3 * 4) / (2 + 4)).toFixed(1)),
);
m(
  "class-imbalance",
  ["100 个阳性", "80 个阳性", "120 个阴性"],
  pct(80 / 100) + " 与 " + pct(80 / (80 + 120)),
);
const actions = [
  ["直接判正", (1 - 0.3) * 2],
  ["直接判负", 0.3 * 8],
  ["人工复核", 1.6],
];
m(
  "bayes-decision-thresholds",
  ["0.3", "误报成本为 2", "漏报成本为 8", "1.6"],
  actions.sort((a, b) => a[1] - b[1])[0][0],
);
d("pca", ["95%", "1 改成 2"], /训练折重拟合 PCA.*配对/);

// Enumerate the stopping paths of a two-attempt trial and all 3-of-5 subsets.
const paths = [
  { p: 0.8, ok: true, n: 1 },
  { p: 0.2 * 0.8, ok: true, n: 2 },
  { p: 0.2 * 0.2, ok: false, n: 2 },
];
m(
  "agent-reliability-budgets",
  ["独立", "0.8", "减到 2 次"],
  pct(sum(paths.filter((x) => x.ok).map((x) => x.p))) +
    " 和 " +
    sum(paths.map((x) => x.p * x.n)).toFixed(1) +
    " 次",
);
const recorded = [true, true, true, false, false],
  triples = [];
for (let i = 0; i < 3; i++)
  for (let j = i + 1; j < 4; j++)
    for (let k = j + 1; k < 5; k++)
      triples.push([recorded[i], recorded[j], recorded[k]]);
m(
  "agent-evaluation",
  ["5 次", "3 次成功", "不放回"],
  pct(triples.filter((x) => x.some(Boolean)).length / triples.length) +
    " 与 " +
    pct(triples.filter((x) => x.every(Boolean)).length / triples.length),
);
d(
  "hybrid-retrieval-reranking",
  ["前 20", "第 8", "前 5"],
  /固定候选.*换到前 5/,
);
d(
  "agent-state-checkpoints",
  ["revision 7", "提交为 8", "独立新增项"],
  /读取 8.*合并.*条件提交/,
);
m(
  "batch-normalization",
  ["[8, 32, 16, 16]", "降到 1", "一个通道"],
  1 * 16 * 16,
);
const clipped = [3, 4].map((x) => Math.min(2, Math.max(-2, x)));
m(
  "gradient-clipping",
  ["[3, 4]", "[−2, 2]"],
  "[" + clipped.join(", ") + "]，范数 √" + dot(clipped, clipped),
);
let updates = 0;
for (let epoch = 0; epoch < 10; epoch++)
  for (let i = 1; i <= 401; i++) if (i % 4 === 0 || i === 401) updates++;
m(
  "learning-rate-schedules",
  ["401", "累积 4", "10 个", "单独更新"],
  updates.toLocaleString("en-US") + " 步",
);
d(
  "mixed-precision",
  ["forward 全部有限", "backward", "较小缩放倍数"],
  /跳过.*降低 loss scale.*unscale/,
);
const elementsPerLayer = 4096 * 8 * 128;
m(
  "kv-cache",
  ["32 层", "4096", "8 个 KV", "128", "2 字节", "增到 3"],
  ((elementsPerLayer * 2 * 2 * 3 * 32) / 1024 ** 2).toLocaleString("en-US") +
    " MiB",
);
m(
  "grouped-query-attention",
  ["8 个 query", "改成 4", "8 个 KV"],
  "1/" + 8 / 4 + "，每组 " + 8 / 4 + " 个",
);
const nll = -sum([0.25, 0.25, 0.25, 1 / 64].map(Math.log)) / 4;
m(
  "language-model-evaluation",
  ["4 个", "0.25", "1/64"],
  Math.exp(nll).toFixed(0),
);
d(
  "retrieval-augmented-generation",
  ["短证据", "仍低"],
  /固定正确证据.*实际输入.*摘取/,
);
m(
  "q-learning",
  ["Q(s,a) = 2", "r = 1", "0.5", "真正的终止"],
  (1 - 0.5) * 2 + 0.5 * 1,
);
const nextOnline = [5, 7],
  nextTarget = [2, 6];
m(
  "double-dqn",
  ["[2, 6]", "[5, 7]", "r = 0", "γ = 1"],
  nextTarget[nextOnline.indexOf(Math.max(...nextOnline))],
);
const ess = (weights) => sum(weights) ** 2 / dot(weights, weights);
assert.equal(ess([2, 1, 1, 0]), 8 / 3);
m("off-policy-evaluation", ["[2, 1, 1, 0]"], "8/3");
assert.equal(ess([1 / 0.001, ...Array(999).fill(0)]), 1);
d(
  "off-policy-evaluation",
  ["0.001", "1,000 次", "1 次选 A"],
  /唯一匹配样本.*1,000/,
);

// Equal totals can hide simultaneous instance errors.
const merged = 2 - 1,
  split = 2 - 1;
assert.equal(10 - merged + split, 10);
d(
  "segmentation-task-metrics",
  ["10 个对象", "2 个合并成 1 个", "拆成 2 个"],
  /一对一实例匹配.*merge.*split/,
);
// Padding a different token cannot change the first token's layer-wise statistics.
const token = [1, 1, 3, 3],
  padded = [0, 0, 0, 0, ...token];
const mean = (xs) => sum(xs) / xs.length;
assert.equal(mean(token), mean(padded.slice(-4)));
assert.notEqual(mean(token), mean(padded));
d(
  "layer-normalization",
  ["[B, T, D]", "输入向量", "参数不变"],
  /时间轴.*padding.*均值与方差/,
);
d(
  "agent-workflows",
  ["必填字段缺失", "请求补充", "等待"],
  /缺失检查.*等待状态.*恢复条件/,
);

assert.equal(
  checked.size,
  Object.keys(items).length,
  "Add a verification for each new transfer question",
);
console.log(
  "PASS",
  checked.size,
  "self-contained transfer checks linked to",
  original.size,
  "questions, including",
  Object.keys(items).filter((id) => id.endsWith("-decision")).length,
  "decision and troubleshooting tasks",
);
