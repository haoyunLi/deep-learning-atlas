import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

// Each loader gets a fresh module cache, allowing isolated storage sessions.
// Browser globals are injected into module scope rather than changing Node globals.
function createLoader(environment = {}) {
  const cache = new Map();
  function load(input) {
    let file = resolve(input);
    if (extname(file) === ".css") return {};
    if (!extname(file))
      file = [file + ".ts", file + ".tsx", file + "/index.ts"].find(existsSync);
    assert.ok(file, `Cannot resolve ${input}`);
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} };
    cache.set(file, module);
    const code = ts.transpileModule(readFileSync(file, "utf8"), {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    const localRequire = (path) => {
      if (path.startsWith(".")) return load(resolve(dirname(file), path));
      if (path === "react" && environment.react) return environment.react;
      return require(path);
    };
    new vm.Script(
      `(function(require,module,exports,window,localStorage,HashChangeEvent){${code}\n})`,
      { filename: file },
    ).runInThisContext()(
      localRequire,
      module,
      module.exports,
      environment.window,
      environment.localStorage,
      environment.HashChangeEvent,
    );
    return module.exports;
  }
  return load;
}

const load = createLoader();
const { assignmentRisk } = load("src/components/AssignmentRisk.tsx");
for (let share = 5; share <= 95; share += 5) {
  const p = share / 100,
    q = 0.25;
  const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + " != " + y);
  const joints = [Math.max(0, p + q - 1), p * q, Math.min(p, q)];
  for (const [mode, joint] of joints.entries()) {
    const { weights, counts, mean, variance } = assignmentRisk(share, mode);
    assert.ok(weights.every((w) => w >= 0 && w <= 1));
    close(
      weights.reduce((s, w) => s + w),
      1,
    );
    close(weights[0] + weights[1], p);
    close(weights[0] + weights[2], q);
    for (const cutoff of [6, 10, 12]) {
      const trial = assignmentRisk(share, mode, cutoff);
      const expected = cutoff === 6 ? p + q - joint : cutoff === 10 ? p : joint;
      close(trial.chances[mode], expected);
      close(trial.mean, mean);
      close(trial.variance, variance);
      assert.deepEqual([...trial.included], [...counts].map((n) => n >= cutoff));
    }
    close(
      weights.reduce((s, w, i) => s + (counts[i] >= 12 ? w : 0), 0),
      joint,
    );
    close(
      weights.reduce((s, w, i) => s + w * counts[i], 0),
      mean,
    );
    close(mean, 10 * p + 6 * q);
    close(
      variance,
      100 * p * (1 - p) + 36 * q * (1 - q) + 120 * (joint - p * q),
    );
  }
}
for (const args of [
  [4, 1],
  [52, 1],
  [100, 1],
  [80, -1],
  [80, 3],
  [80, 0.5],
]) {
  assert.throws(() => assignmentRisk(...args), /Unknown probability/);
}
assert.throws(() => assignmentRisk(80, 1, 7), /threshold/);
const trialValues = new Map();
const history = {
  state: { course: "attention" },
  replaceState(next) {
    this.state = next;
  },
};
const env = {
  sessionStorage: {
    getItem: (name) => trialValues.get(name),
    setItem: (name, value) => trialValues.set(name, value),
  },
  history,
  location: { hash: "#/mix" },
};
const examples = createLoader({ window: env })("src/lib/exampleSession.ts");
for (const [kind, route] of [
  ["mixTrial", "#/mix"],
  ["assignment", "#/assignment-risk"],
]) {
  env.location.hash = route;
  const trial = { initial: 20, share: 75, open: true };
  examples.writeExample(kind, trial);
  assert.equal(history.state.course, "attention");
  assert.equal(examples.readExample(kind, 20, true).share, 75);
  history.state = { course: "attention" };
  assert.equal(
    examples.readExample(kind, 20, true),
    null,
    "Cross-site preset takes precedence",
  );
  assert.equal(examples.readExample(kind, 20, false).share, 75);
  env.location.hash = "#/lesson/attention";
  examples.writeExample(kind, { ...trial, share: 80 });
  assert.equal(examples.readExample(kind, 20, false).share, 75);
}
const { comparison } = load("src/components/MixExperiment.tsx");
for (let p = 5; p <= 95; p += 5) {
  const { a, b, adjusted, delta } = comparison(80, p);
  assert.deepEqual([a, b, adjusted], [720, 500 + 4 * p, 820]);
  assert.equal(Math.sign(delta), Math.sign(p - 55));
}
const { lessons } = load("src/data/lessons.ts");
const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const { glossaryEntries, glossaryGroups, filterGlossary } = load(
  "src/data/glossary.ts",
);
const { guideTasks } = load("src/data/modelGuide.ts");

assert.equal(
  glossaryEntries.length,
  124,
  "Glossary keeps the audited 124 terms",
);
assert.equal(
  glossaryGroups.length,
  8,
  "Glossary exposes eight knowledge groups",
);
assert.equal(
  new Set(glossaryEntries.map((entry) => entry.id)).size,
  glossaryEntries.length,
  "Glossary term IDs are unique",
);
const glossaryGroupIds = new Set(glossaryGroups.map((group) => group.id));
for (const entry of glossaryEntries) {
  assert.ok(
    entry.chinese && entry.english && entry.definition,
    `${entry.id}: complete glossary copy`,
  );
  assert.ok(
    glossaryGroupIds.has(entry.group),
    `${entry.id}: known glossary group`,
  );
  assert.ok(entry.aliases.length, `${entry.id}: searchable aliases`);
  assert.ok(entry.lessonIds.length, `${entry.id}: at least one course link`);
  for (const id of entry.lessonIds)
    assert.ok(lessonById.has(id), `${entry.id}: course link ${id} exists`);
}
for (const query of ["BN", "GQA", "KV cache", "Cohort", "OPE", "流匹配"])
  assert.ok(
    filterGlossary(query).length,
    `Glossary query ${query} returns a term`,
  );

assert.equal(guideTasks.length, 15, "Guide covers fifteen task families");
assert.equal(
  guideTasks.reduce((sum, task) => sum + task.contexts.length, 0),
  39,
  "Guide keeps 39 contextual branches",
);
assert.equal(
  new Set(guideTasks.map((task) => task.id)).size,
  guideTasks.length,
  "Guide task IDs are unique",
);
for (const task of guideTasks) {
  assert.ok(
    task.contexts.length >= 2 && task.contexts.length <= 3,
    `${task.id}: two or three contexts`,
  );
  assert.equal(
    new Set(task.contexts.map((context) => context.id)).size,
    task.contexts.length,
    `${task.id}: context IDs unique`,
  );
  const recommendations = new Map(
    task.recommendations.map((item) => [item.lessonId, item]),
  );
  for (const recommendation of task.recommendations) {
    assert.ok(
      lessonById.has(recommendation.lessonId),
      `${task.id}: course ${recommendation.lessonId} exists`,
    );
    assert.ok(
      recommendation.settings.length >= 2,
      `${task.id}/${recommendation.lessonId}: actionable settings`,
    );
    assert.ok(
      recommendation.reason && recommendation.limitation,
      `${task.id}/${recommendation.lessonId}: reason and limit`,
    );
  }
  for (const context of task.contexts) {
    assert.ok(
      context.baseline,
      `${task.id}/${context.id}: baseline is explicit`,
    );
    assert.ok(
      context.recommendationIds.length >= 2 &&
        context.recommendationIds.length <= 3,
      `${task.id}/${context.id}: two or three starting options`,
    );
    for (const id of context.recommendationIds)
      assert.ok(
        recommendations.has(id),
        `${task.id}/${context.id}: recommendation ${id} is defined`,
      );
  }
  assert.ok(task.evaluation.length >= 2, `${task.id}: evaluation guidance`);
  for (const id of task.preparationIds)
    assert.ok(
      lessonById.has(id),
      `${task.id}: preparation course ${id} exists`,
    );
}
const { parseStudyState, questionSignature } = load("src/lib/studyState.ts");
const empty = {
  completed: [],
  lastLesson: null,
  attempts: {},
  storageUnavailable: false,
};

for (const raw of [null, "", "{", "null", "[]", "42", '"knn"', "true"])
  assert.deepEqual(
    parseStudyState(raw),
    empty,
    `Recover malformed state: ${raw}`,
  );
assert.deepEqual(
  parseStudyState("{", "{"),
  empty,
  "Malformed legacy JSON also recovers",
);
assert.deepEqual(
  parseStudyState(null, '["knn","knn","attention","missing",null,42]'),
  { ...empty, completed: ["knn", "attention"] },
  "Legacy completion migrates, deduplicates, and filters unknown IDs",
);
assert.deepEqual(
  parseStudyState('{"completed":[]}', '["knn"]'),
  empty,
  "An explicit empty new-format list takes precedence over legacy progress",
);
assert.deepEqual(
  parseStudyState(
    '{"completed":"invalid","lastLesson":"knn"}',
    '["attention"]',
  ),
  { ...empty, completed: ["attention"], lastLesson: "knn" },
  "Invalid completion data can recover independently from a valid last lesson",
);
assert.deepEqual(
  parseStudyState(
    '{"completed":["knn","knn","missing",42,null],"lastLesson":"missing","storageUnavailable":true}',
  ),
  { ...empty, completed: ["knn"] },
  "Only known lessons persist and storage failure is a live runtime status",
);

const exampleQuestion = {
  question: "Which neighbors vote?",
  options: ["Nearest three", "All samples", "Only class A"],
  answer: 0,
};
const signature = questionSignature(exampleQuestion);
assert.equal(
  signature,
  questionSignature({
    ...exampleQuestion,
    options: [...exampleQuestion.options],
  }),
);
for (const changed of [
  { ...exampleQuestion, question: "Which neighbors are selected?" },
  {
    ...exampleQuestion,
    options: ["Nearest five", ...exampleQuestion.options.slice(1)],
  },
  { ...exampleQuestion, options: [...exampleQuestion.options].reverse() },
  { ...exampleQuestion, answer: 1 },
])
  assert.notEqual(
    signature,
    questionSignature(changed),
    "Question changes invalidate old attempts",
  );

const attempt = {
  selected: 1,
  correct: false,
  signature,
  updatedAt: 1770000000000,
};
const validAttempt = parseStudyState(
  JSON.stringify({ attempts: { "knn-mechanism": attempt } }),
);
assert.deepEqual(validAttempt.attempts, { "knn-mechanism": attempt });
for (const invalid of [
  null,
  [],
  "invalid",
  {},
  { ...attempt, selected: -1 },
  { ...attempt, selected: 0.5 },
  { ...attempt, selected: 8 },
  { ...attempt, selected: "1" },
  { ...attempt, correct: "false" },
  { ...attempt, signature: 42 },
  { ...attempt, signature: "x".repeat(32) },
  { ...attempt, updatedAt: "yesterday" },
  { ...attempt, updatedAt: null },
]) {
  assert.deepEqual(
    parseStudyState(JSON.stringify({ attempts: { "knn-mechanism": invalid } }))
      .attempts,
    {},
    "Malformed attempt must not become a saved answer",
  );
}
assert.deepEqual(
  parseStudyState(
    '{"attempts":{"knn-mechanism":{"selected":1,"correct":false,"signature":"a","updatedAt":1e400}}}',
  ).attempts,
  {},
  "Non-finite numeric timestamps are rejected",
);
assert.deepEqual(
  parseStudyState(
    JSON.stringify({
      attempts: {
        knn: attempt,
        "knn-unrecognized": attempt,
        "missing-mechanism": attempt,
        "constructor-decision": attempt,
        "__proto__-mechanism": attempt,
      },
    }),
  ).attempts,
  {},
  "Unknown exercises and inherited property names are not course IDs",
);
assert.deepEqual(
  parseStudyState(
    '{"__proto__":{"completed":["knn"]},"completed":["__proto__","constructor","toString"],"lastLesson":"constructor","attempts":{"__proto__":{"polluted":true},"constructor":{},"toString":{}}}',
  ),
  empty,
  "Prototype-like JSON does not create valid progress or attempts",
);
assert.equal(
  {}.polluted,
  undefined,
  "Parsing does not pollute object prototypes",
);

function createStudySession(
  initial = {},
  { readDenied = false, writeDenied = false } = {},
) {
  const data = new Map(Object.entries(initial));
  const eventListeners = new Map();
  const access = { readDenied, writeDenied, writes: 0 };
  let subscription;
  const localStorage = {
    getItem(key) {
      if (access.readDenied) throw new Error("Storage access denied");
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      if (access.writeDenied) throw new Error("Storage quota exceeded");
      access.writes++;
      data.set(key, value);
    },
  };
  const window = {
    addEventListener(type, listener) {
      eventListeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (eventListeners.get(type) === listener) eventListeners.delete(type);
    },
  };
  const react = {
    useSyncExternalStore(subscribe, snapshot) {
      subscription = subscribe;
      return snapshot();
    },
  };
  const api = createLoader({ window, localStorage, react })(
    "src/lib/studyState.ts",
  );
  return {
    api,
    data,
    access,
    snapshot: () => api.useStudyState(),
    subscribe(listener) {
      api.useStudyState();
      return subscription(listener);
    },
    storageEvent(key) {
      eventListeners.get("storage")?.({ key });
    },
  };
}

const session = createStudySession({ "dla-progress": '["knn"]' });
assert.deepEqual(session.snapshot().completed, ["knn"]);
let notifications = 0;
const unsubscribe = session.subscribe(() => notifications++);
session.api.visitLesson("attention");
session.api.toggleCompleted("ppo");
session.api.recordAttempt("knn-mechanism", attempt);
assert.deepEqual(session.snapshot().completed, ["knn", "ppo"]);
assert.equal(session.snapshot().lastLesson, "attention");
assert.deepEqual(session.snapshot().attempts["knn-mechanism"], attempt);
assert.equal(notifications, 3, "Store mutations notify subscribers");
assert.deepEqual(
  createStudySession(Object.fromEntries(session.data)).snapshot(),
  session.snapshot(),
  "Progress and attempts survive a fresh store instance",
);
const writes = session.access.writes;
session.api.visitLesson("attention");
session.api.visitLesson("missing");
session.api.toggleCompleted("constructor");
assert.equal(
  session.access.writes,
  writes,
  "Unchanged visits and unknown courses do not write",
);
session.api.toggleCompleted("knn");
assert.deepEqual(
  session.snapshot().completed,
  ["ppo"],
  "Completion toggles back off",
);
session.data.set("dla-study-v1", '{"completed":["bert"],"lastLesson":"bert"}');
session.storageEvent("unrelated");
assert.deepEqual(
  session.snapshot().completed,
  ["ppo"],
  "Unrelated storage events preserve the cached state",
);
session.storageEvent("dla-study-v1");
assert.deepEqual(
  session.snapshot().completed,
  ["bert"],
  "Other tabs can replace saved progress",
);
session.data.delete("dla-study-v1");
session.data.delete("dla-progress");
session.storageEvent(null);
assert.deepEqual(
  session.snapshot(),
  empty,
  "A storage clear event resets progress",
);
unsubscribe();
const countAfterUnsubscribe = notifications;
session.api.visitLesson("knn");
assert.equal(
  notifications,
  countAfterUnsubscribe,
  "Unmounted subscribers are removed",
);

const denied = createStudySession({}, { readDenied: true, writeDenied: true });
assert.deepEqual(denied.snapshot(), { ...empty, storageUnavailable: true });
assert.doesNotThrow(() => {
  denied.api.toggleCompleted("knn");
  denied.api.visitLesson("attention");
  denied.api.recordAttempt("knn-mechanism", attempt);
});
assert.deepEqual(denied.snapshot().completed, ["knn"]);
assert.deepEqual(denied.snapshot().attempts["knn-mechanism"], attempt);
assert.equal(
  denied.snapshot().storageUnavailable,
  true,
  "Denied writes keep a visible failure state and in-memory progress",
);
denied.access.writeDenied = false;
denied.api.toggleCompleted("ppo");
assert.equal(
  denied.snapshot().storageUnavailable,
  false,
  "A later successful write clears the failure state",
);
assert.deepEqual(JSON.parse(denied.data.get("dla-study-v1")).completed, [
  "knn",
  "ppo",
]);

const { lessonSearchRank, matchesLesson, normalizeSearch } =
  load("src/lib/search.ts");
const searchCases = [
  ["batch-normalization", "BN"],
  ["batch-normalization", "BatchNorm"],
  ["batch-normalization", "Batch Norm"],
  ["layer-normalization", "LN"],
  ["gradient-descent", "SGD"],
  ["expectation-maximization", "EM"],
  ["ppo", "PPO"],
  ["unet", "U Net"],
  ["unet", "U-Net"],
  ["bert", "BERT"],
  ["bert", "burt"],
  ["grouped-query-attention", "GQA"],
  ["kv-cache", "KV cache"],
  ["batch-normalization", "batch normalization"],
  ["gradient-descent", "sgd gradient"],
  ["meta-learning-maml", "metalearning"],
  ["fomaml-reptile", "Reptile"],
  ["episodic-meta-learning", "support query"],
  ["domain-adaptation-dann", "GRL"],
  ["continual-learning", "catastrophic forgetting"],
  ["federated-learning", "FedAvg"],
  ["semi-supervised-self-training", "FixMatch"],
  ["automl-hpo-nas", "NAS"],
  ["gat", "图注意力"],
  ["count-mixture-background", "空间去卷积"],
  ["contrastive-learning", "对比学习"],
  ["reinforcement-learning", "强化学习"],
];
for (const [id, query] of searchCases) {
  assert.ok(lessonById.has(id), `Search fixture uses a known course: ${id}`);
  assert.ok(matchesLesson(lessonById.get(id), query), `${query} finds ${id}`);
}
assert.equal(normalizeSearch("  ＢＡＴＣＨ—ＮＯＲＭ_ / "), "batchnorm");
for (const [query, firstId] of [
  ["卷积", "cnn"],
  ["回归", "linear-regression-ols"],
  ["分配", "spatial-assignment"],
  ["零样本", "zero-shot-learning"],
  ["少样本", "few-shot-learning"],
  ["自注意力", "attention"],
  ["主成分分析", "pca"],
  ["大语言模型", "gpt-language-model"],
  ["空间转录组", "spatial-assignment"],
  ["队列", "cohort-design"],
  ["overfitting", "regularization"],
  ["GAT", "gat"],
  ["scRNA-seq", "scvi"],
  ["TF", "regulon-tf-activity"],
  ["空间 GAT", "bio-gat-attention"],
  ["图卷积", "gcn"],
  ["辛普森悖论", "domain-shift"],
  ["去卷积", "count-mixture-background"],
  ["图注意力", "gat"],
  ["ＥＭ", "expectation-maximization"],
  ["BN", "batch-normalization"],
  ["BERT", "bert"],
]) {
  const ordered = lessons
    .filter((lesson) => matchesLesson(lesson, query))
    .sort((a, b) => lessonSearchRank(b, query) - lessonSearchRank(a, query));
  assert.equal(
    ordered[0]?.id,
    firstId,
    `${query} puts its primary lesson first`,
  );
}
assert.equal(lessonSearchRank(lessonById.get("backpropagation"), "GAT"), 0);
assert.equal(matchesLesson(lessonById.get("backpropagation"), "GAT"), false);
assert.equal(
  matchesLesson(lessonById.get("nerf-gaussian-splatting"), "TF"),
  false,
);
assert.equal(matchesLesson(lessonById.get("svm"), "PPO"), false);
const tab = new Map();
const reading = createLoader({
  window: {
    sessionStorage: {
      setItem: (k, v) => tab.set(k, v),
      getItem: (k) => tab.get(k),
    },
  },
})("src/lib/readingPosition.ts");
reading.rememberReading("gat", "atlas=q%3DGAT&exercise=1", "tuning");
assert.equal(
  reading.resumeReading("gat"),
  "#/lesson/gat?atlas=q%3DGAT&section=tuning",
);
assert.equal(reading.tabLesson(), "gat");
assert.equal(reading.resumeReading("em"), "#/lesson/em");
reading.rememberReading("gat", "path=first&section=no-such-section&ignored=1");
assert.equal(reading.resumeReading("gat"), "#/lesson/gat?path=first");
for (const lesson of lessons) {
  assert.ok(
    matchesLesson(lesson, "  "),
    "An empty query includes every course",
  );
  assert.equal(
    matchesLesson(lesson, "not-a-topic-9zq87"),
    false,
    "Unrelated queries produce no results",
  );
}
assert.equal(
  matchesLesson(lessonById.get("knn"), "knn not-a-topic-9zq87"),
  false,
  "Every query term must match",
);
assert.ok(
  matchesLesson(lessonById.get("knn"), "custom lab", "Custom lab parameter"),
  "Directory-specific metadata participates in search",
);

const { hashParts } = load("src/lib/routing.ts");
for (const hash of ["", "#", "#/", "/"])
  assert.equal(
    hashParts(hash).path,
    "/",
    "Empty routes normalize to the home path",
  );
const route = hashParts(
  "#/concepts/knn?q=U+Net&section=sandbox%23note&query=a%3Fb%26c&filter=x&filter=y",
);
assert.equal(route.path, "/concepts/knn");
assert.equal(route.params.get("q"), "U Net");
assert.equal(route.params.get("section"), "sandbox#note");
assert.equal(route.params.get("query"), "a?b&c");
assert.deepEqual(route.params.getAll("filter"), ["x", "y"]);
assert.equal(
  hashParts("#/concepts/name%23part?x=1").path,
  "/concepts/name%23part",
  "Encoded hashes in the path stay in the path",
);
assert.equal(
  hashParts("#/concepts/knn?query=what?why").params.get("query"),
  "what?why",
  "Only the first question mark separates the query",
);
assert.equal(
  hashParts("#/library?bad=%E0%A4%A&bare&empty=&equals=a=b").params.get("bad"),
  "�%A",
  "Malformed percent encoding recovers without throwing",
);
assert.equal(hashParts("#/library?bare&empty=").params.get("bare"), "");
assert.equal(hashParts("#/library?equals=a=b").params.get("equals"), "a=b");

const historyCalls = [];
const events = [];
const routingWindow = {
  location: { hash: "#/library" },
  history: {
    replaceState(state, title, hash) {
      historyCalls.push([state, title, hash]);
      routingWindow.location.hash = hash;
    },
  },
  dispatchEvent(event) {
    events.push(event.type);
  },
};
const { replaceHash } = createLoader({
  window: routingWindow,
  HashChangeEvent: class {
    constructor(type) {
      this.type = type;
    }
  },
})("src/lib/routing.ts");
replaceHash("/library", new URLSearchParams());
assert.equal(historyCalls.length, 0, "Replacing the current hash is a no-op");
const params = new URLSearchParams({ q: "KV cache # 中文", category: "a&b" });
replaceHash("/library", params);
assert.equal(historyCalls.length, 1);
assert.deepEqual(
  events,
  ["hashchange"],
  "URL updates notify the application without adding a history entry",
);
assert.equal(
  hashParts(routingWindow.location.hash).params.get("q"),
  "KV cache # 中文",
);
assert.equal(
  hashParts(routingWindow.location.hash).params.get("category"),
  "a&b",
);
replaceHash("/library", params);
assert.equal(
  historyCalls.length,
  1,
  "Repeating the same filter state does not dispatch again",
);

// Practice choices must survive main-tab changes, reloads, and history traversal.
const practiceListeners = new Set();
const practiceHistory = [
  "#/practice?lab=transport&research=pathway&note=a%3Fb%26c",
];
let practicePosition = 0;
const practiceWindow = {
  location: { hash: practiceHistory[0] },
  addEventListener(type, listener) {
    assert.equal(type, "hashchange");
    practiceListeners.add(listener);
  },
  removeEventListener(type, listener) {
    assert.equal(type, "hashchange");
    practiceListeners.delete(listener);
  },
  dispatchEvent(event) {
    assert.equal(event.type, "hashchange");
    for (const listener of practiceListeners) listener();
  },
  history: {
    pushState(_state, _title, hash) {
      practiceHistory.splice(++practicePosition);
      practiceHistory.push(hash);
      practiceWindow.location.hash = hash;
    },
  },
};
const observedPracticeHashes = [];
let unsubscribePractice;
const practiceEnvironment = {
  window: practiceWindow,
  HashChangeEvent: class {
    constructor(type) {
      this.type = type;
    }
  },
  react: {
    useSyncExternalStore(subscribe, snapshot) {
      unsubscribePractice = subscribe(() =>
        observedPracticeHashes.push(snapshot()),
      );
      return snapshot();
    },
  },
};
const practiceRouting = createLoader(practiceEnvironment)(
  "src/lib/practiceRouting.ts",
);
const currentPractice = () =>
  practiceRouting.readPracticeRoute(practiceWindow.location.hash);
assert.deepEqual(
  practiceRouting.usePracticeRoute(),
  {
    tab: "bench",
    lab: "transport",
    research: "pathway",
  },
  "Existing lab-only deep links still select the bench",
);
practiceRouting.navigatePractice({ tab: "case" });
assert.equal(currentPractice().tab, "case");
assert.equal(
  currentPractice().lab,
  "transport",
  "A main-tab switch retains the selected lab",
);
assert.equal(
  currentPractice().research,
  "pathway",
  "A main-tab switch retains the research path",
);
assert.equal(
  hashParts(practiceWindow.location.hash).params.get("note"),
  "a?b&c",
);
assert.equal(
  observedPracticeHashes.at(-1),
  practiceWindow.location.hash,
  "Mounted selectors observe pushState navigation immediately",
);
const lengthBeforeNoOp = practiceHistory.length;
practiceRouting.navigatePractice({ tab: "case" });
assert.equal(
  practiceHistory.length,
  lengthBeforeNoOp,
  "Repeated selections do not pollute history",
);
practiceRouting.navigatePractice({ tab: "research" });
practiceRouting.navigatePractice({ tab: "research", research: "methylation" });
practiceRouting.navigatePractice({ tab: "bench", lab: "threshold" });
assert.deepEqual(currentPractice(), {
  tab: "bench",
  lab: "threshold",
  research: "methylation",
});
function traversePractice(delta) {
  practicePosition += delta;
  practiceWindow.location.hash = practiceHistory[practicePosition];
  practiceWindow.dispatchEvent({ type: "hashchange" });
}
traversePractice(-1);
assert.deepEqual(
  currentPractice(),
  {
    tab: "research",
    lab: "transport",
    research: "methylation",
  },
  "Back restores the earlier active tab and both independent choices",
);
traversePractice(-1);
assert.equal(currentPractice().research, "pathway");
traversePractice(1);
assert.equal(currentPractice().research, "methylation");
assert.equal(
  observedPracticeHashes.at(-1),
  practiceWindow.location.hash,
  "History traversal updates mounted selectors through hashchange",
);
unsubscribePractice();
assert.equal(practiceListeners.size, 0, "Unmount removes the URL subscription");
const reloadedPractice = createLoader({
  ...practiceEnvironment,
  react: {
    useSyncExternalStore(_subscribe, snapshot) {
      return snapshot();
    },
  },
})("src/lib/practiceRouting.ts");
assert.deepEqual(
  reloadedPractice.usePracticeRoute(),
  currentPractice(),
  "A fresh mount restores the same visible tab and selections from the URL",
);
assert.equal(
  practiceRouting.readPracticeRoute("#/practice?tab=bogus").tab,
  "research",
);
assert.equal(
  practiceRouting.readPracticeRoute("#/practice?tab=language&lab=transport")
    .tab,
  "language",
  "An explicit main tab takes precedence over a retained lab choice",
);
assert.equal(
  practiceRouting.practiceHash("#/atlas?q=knn", { tab: "research" }),
  "#/practice?tab=research",
  "Entering practice does not inherit unrelated atlas filters",
);

const catalog = load("src/data/animationCatalog.ts");
const labs = load("src/components/labs/index.ts");
const sandboxes = load("src/components/HandCalculationSandbox.tsx");
assert.deepEqual(
  Object.keys(catalog.animationCatalog).sort(),
  Object.keys(labs.parameterLabs).sort(),
  "Lightweight catalog has exactly the live parameter labs",
);
for (const [id, entry] of Object.entries(catalog.animationCatalog)) {
  assert.ok(
    lessonById.has(id),
    `${id}: catalog entry refers to a known course`,
  );
  assert.deepEqual(
    entry,
    {
      label: labs.parameterLabs[id].parameter.label,
      hint: labs.parameterLabs[id].parameter.hint,
    },
    `${id}: label and hint match the rendered experiment`,
  );
}
assert.deepEqual(catalog.legacyAnimationIds, labs.legacyAnimationIds);
assert.deepEqual(
  catalog.handCalculationLessonIds,
  sandboxes.handCalculationLessonIds,
);
assert.equal(catalog.mechanismCount, labs.mechanismCount);
for (const lesson of lessons)
  assert.equal(
    catalog.animationKind(lesson.id),
    labs.animationKind(lesson.id),
    `${lesson.id}: directory kind agrees with the live component`,
  );
assert.equal(catalog.animationKind("missing-course"), "steps");

console.log(
  `Validated experience: ${glossaryEntries.length} glossary terms, ${guideTasks.length} guide tasks/${guideTasks.reduce((sum, task) => sum + task.contexts.length, 0)} contexts, corrupted/legacy study recovery, denied storage and cross-tab updates, question signatures, ${searchCases.length} search aliases, encoded/malformed routes, practice URL selection/reload/history/subscription recovery, and ${Object.keys(catalog.animationCatalog).length} catalog entries against live labs.`,
);
