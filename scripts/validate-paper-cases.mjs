import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function load(path, imports = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(
    code,
    {
      module,
      exports: module.exports,
      require: (id) => {
        assert.ok(
          Object.hasOwn(imports, id),
          `Unknown paper experiment import ${id}`,
        );
        return imports[id];
      },
    },
    { filename: path },
  );
  return module.exports;
}

const cases = load("../src/data/paperCases.ts");
const { paperSketch } = load("../src/components/paperSketch.ts", {
  "../data/paperCases": cases,
});
const { paperCases, projectReturn } = cases;
const sum = (items) => items.reduce((a, b) => a + b, 0);
const near = (got, want, tolerance = 1e-8) =>
  assert.ok(Math.abs(got - want) <= tolerance, `${got} != ${want}`);
const [c51, contrastive, distillation] = paperCases;
assert.deepEqual(
  Array.from(paperCases, (c) => c.id),
  ["c51", "contrastive", "distillation", "omiclip", "boundary"],
);

let settings = 0;
for (const lesson of paperCases) {
  const { min, max, step, initial } = lesson.control;
  const count = Math.round((max - min) / step);
  near(min + count * step, max);
  for (const x of [initial, ...lesson.presets.map((p) => p.value)]) {
    assert.ok(x >= min && x <= max);
    near((x - min) / step, Math.round((x - min) / step));
  }
  assert.ok(lesson.check.options[lesson.check.correct]);
  if (lesson.id === "omiclip")
    assert.equal(
      lesson.source.url,
      "https://doi.org/10.1038/s41592-025-02707-1",
    );
  else assert.match(lesson.source.url, /^https:\/\/.+#page=\d+$/);
  for (let i = 0; i <= count; i++) {
    const x = Number((min + i * step).toFixed(8));
    const { metrics, plot, steps } = lesson.run(x);
    assert.equal(metrics.length, 2);
    assert.equal(steps.length, 4);
    assert.ok(plot.rows.length >= 2 && plot.rows.length <= 5);
    for (const { a, b } of plot.rows) {
      assert.ok(a >= 0 && a <= plot.max && b >= 0 && b <= plot.max);
    }
    steps.forEach((item, index) => {
      assert.ok(item.title && item.body && item.math);
      if (item.row !== undefined) assert.ok(plot.rows[item.row]);
      const svg = paperSketch(lesson.id, x, index);
      assert.match(
        svg,
        /^<svg .*viewBox="0 0 320 120".*role="img" aria-label="[^"]+"/,
      );
      assert.match(svg, /<\/svg>$/);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|<script|onload=/i);
    });
    settings++;
  }
}

// Each source atom preserves both its mass and its clipped first moment.
for (let r = 0; r <= 3; r += 0.25) {
  const { contributions } = projectReturn(r);
  const { plot, metrics } = c51.run(r);
  [0.2, 0.5, 0.3].forEach((p, i) => {
    near(sum(contributions.map((row) => row[i])), p);
    near(
      sum(contributions.map((row, j) => row[i] * j * 2)),
      p * Math.min(4, r + i),
    );
  });
  near(sum(plot.rows.map((row) => row.b)), 100);
  const raw = r + 1.1;
  near(Number(metrics[0].value), raw);
  near(Number(metrics[1].value), raw - 0.3 * Math.max(0, r - 2));
  near(
    sum(plot.rows.map((row, i) => (row.b * 2 * i) / 100)),
    Number(metrics[1].value),
  );
}
assert.deepEqual(
  Array.from(c51.run(1.5).plot.rows, (row) => row.b),
  [5, 60, 35],
);
assert.deepEqual(
  Array.from(c51.run(3).plot.rows, (row) => row.b),
  [0, 10, 90],
);

// Compute d InfoNCE / d s_hard independently with central differences.
for (let n = 1; n <= 12; n++) {
  const tau = n / 20;
  const { plot, metrics } = contrastive.run(tau);
  const loss = (hard) =>
    Math.log(sum([0.9, hard, 0.6, 0.4].map((x) => Math.exp(x / tau)))) -
    0.9 / tau;
  const h = 1e-6;
  near(
    Number(metrics[1].value),
    (loss(0.8 + h) - loss(0.8 - h)) / (2 * h),
    0.000051,
  );
  near(sum(plot.rows.map((row) => row.b)), 100, 0.00016);
  const share = 100 / (1 + Math.exp(-0.2 / tau) + Math.exp(-0.4 / tau));
  near(plot.rows[0].b, share, 0.000051);
  near(Number.parseFloat(metrics[0].value), share, 0.0051);
  assert.ok(plot.rows[0].b > plot.rows[1].b && plot.rows[1].b > plot.rows[2].b);
}
const cold = contrastive.run(0.05),
  warm = contrastive.run(0.1);
assert.ok(cold.plot.rows[0].b > warm.plot.rows[0].b);
assert.ok(Number(cold.metrics[1].value) < Number(warm.metrics[1].value));

// Score the same fitted output against the 20 pairs and against a clean pair.
for (let wrong = 0; wrong <= 20; wrong++) {
  const { plot, metrics } = distillation.run(wrong * 5);
  const [a, b] = plot.rows.map((row) => row.b);
  near(a + b, 1);
  near(b, wrong / 20);
  const evaluate = (x, y) =>
    sum(
      Array.from({ length: 20 }, (_, i) =>
        i < wrong ? x * x + (y - 1) ** 2 : (x - 1) ** 2 + y * y,
      ),
    ) / 20;
  const trainingLoss = evaluate(a, b);
  near(Number(metrics[0].value), trainingLoss);
  near(Number(metrics[1].value), (a - 1) ** 2 + b * b);
  for (const delta of [-0.01, 0.01]) {
    assert.ok(
      evaluate(a + delta, b) > trainingLoss &&
        evaluate(a, b + delta) > trainingLoss,
    );
  }
}
assert.deepEqual(
  Array.from(distillation.run(100).metrics, (m) => Number(m.value)),
  [0, 2],
);
const { paperLinks } = load("../src/data/paperLinks.ts");
const { paperPairs } = load("../src/data/paperPairs.ts");
for (const paper of paperCases) {
  const paired = paperPairs[paper.id];
  assert.equal(paired.options.length, 2);
  assert.ok(paired.title && paired.where && paired.url.startsWith("https://"));
  assert.ok(paperLinks.some((l) => l.id === paper.id && l.lesson === paper.ai));
  assert.ok(
    paperLinks.some(
      (l) => l.id === paper.id && l.pair && l.lesson === paired.lesson,
    ),
  );
}
for (let s = 20; s <= 90; s += 5) {
  const { metrics, plot } = paperCases[3].run(s / 100);
  assert.equal(metrics[0].value, s === 60 ? "并列" : s < 60 ? "A" : "B");
  assert.ok(Math.abs(+metrics[1].value - (120 + 8 * s) / (60 + s)) < 0.00501);
  near(plot.rows[0].b + plot.rows[1].b, 100);
}
console.log(
  `PASS paper cases: ${settings} settings, ${settings * 4} SVG states, projected mass and means, InfoNCE gradients, paired feature alignment, OmiCLIP ties, reference weights and paired readings.`,
);
// Check the entire slider domain. Each inverse exercise must have exactly one
// reachable solution, and the figure and explanation must refer to that step.
for (const [i, entry] of paperCases.entries()) {
  const { practice, control } = entry;
  const ticks = Array.from(
    { length: 1 + Math.round((control.max - control.min) / control.step) },
    (_, i) => +(control.min + i * control.step).toFixed(5),
  );
  const rows = ticks.map((v) => entry.run(v));
  const solutions = [
    [
      (r, v) => v + 0.5 * 4 <= 4 && v + control.step + 2 > 4,
      (r) => Math.abs(+r.metrics[0].value - r.metrics[1].value - 0.15) < 1e-6,
    ],
    [(r) => r.plot.rows[0].b > 95, (r) => Number(r.metrics[1].value) > 2.5],
    [
      (r) => Number(r.metrics[0].value) === 0.5,
      (r) =>
        Number(r.metrics[0].value) === 0 && Number(r.metrics[1].value) === 2,
    ],
    [(r) => Number(r.metrics[1].value) === 5, (r) => r.plot.rows[1].b === 60],
    [
      (r) => r.plot.rows[0].b === 50,
      (r) => r.plot.rows[1].b === 83.33 && r.plot.rows[1].b < r.plot.rows[0].b,
    ],
  ];
  assert.equal(practice.tasks.length, 2);
  assert.ok(practice.clue.length >= 12 && rows[0].steps[practice.see]?.math);
  for (const [j, t] of practice.tasks.entries()) {
    assert.ok(t.prompt && t.hint && t.why && rows[0].steps[t.step]?.math);
    const matches = ticks.filter((v, k) => solutions[i][j](rows[k], v));
    assert.deepEqual(matches, [t.answer], entry.id + " task " + j);
  }
}
console.log(
  "PASS · 10 inverse exercises with unique solutions across all control values",
);

const expectedCounts = [1, 2, 3, 6, 8, 8, 9];
// Compare with the actual dot coordinates, not just the two displayed readouts.
for (let cut = 3; cut <= 9; cut++) {
  const drawing = paperSketch("boundary", cut, 1);
  const points = [...drawing.matchAll(/<circle cx="(\d+)"/g)].map((m) => +m[1]);
  assert.equal(points.length, 12);
  assert.equal(
    points.filter((x) => x < 16 + 24 * cut).length,
    expectedCounts[cut - 3],
  );
  const r = paperCases[4].run(cut);
  const iou = (n) => +((100 * Math.min(n, 6)) / Math.max(n, 6)).toFixed(2);
  assert.equal(r.plot.rows[0].b, iou(cut));
  assert.equal(r.plot.rows[1].b, iou(12 - cut));
  assert.equal(r.plot.rows[0].a, 100);
}
