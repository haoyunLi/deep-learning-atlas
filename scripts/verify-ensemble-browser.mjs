// Run against a site root (argv[2]) with Playwright on NODE_PATH.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);

// Check disagreement independently as mean KL(member || mixture).
function expected(spread) {
  const probabilities = [0.5 - spread, 0.5, 0.5 + spread];
  const mean = (a) => a.reduce((sum, x) => sum + x, 0) / a.length;
  const positive = mean(probabilities);
  const losses = probabilities.map((p) => [-Math.log(p), -Math.log1p(-p)]);
  const entropies = losses.map(([yes, no], i) => {
    const p = probabilities[i];
    return p * yes + (1 - p) * no;
  });
  const predictive = Math.LN2;
  const within = mean(entropies);
  const disagreement = mean(
    probabilities.map(
      (p) =>
        p * Math.log(p / positive) +
        (1 - p) * Math.log((1 - p) / (1 - positive)),
    ),
  );
  return {
    probabilities,
    losses,
    entropies,
    positive,
    predictive,
    within,
    disagreement,
    stages: [
      probabilities,
      [positive, 1 - positive],
      entropies,
      [within, disagreement],
    ],
  };
}

function compare(actual, wanted, tolerance = 0.0000051) {
  assert.equal(actual.length, wanted.length);
  actual.forEach((v, i) => {
    assert.ok(
      Number.isFinite(v) && Math.abs(v - wanted[i]) < tolerance,
      v + " vs " + wanted[i],
    );
  });
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (s) => p.locator(s).first();
    const go = async (s) => {
      const el = typeof s === "string" ? one(s) : s;
      await el.waitFor();
      if (width < 500) await el.tap();
      else await el.press("Enter");
    };
    const slider = one(".complete-controls input");
    const next = ".first-calculation nav a";
    const stage = (n) => go(p.locator(".complete-stages button").nth(n - 1));
    const comparison = (n) =>
      go(p.locator(".complete-comparison-controls button").nth(n - 1));
    const trace = one(".ensemble-demo");
    const chart = one(".complete-chart-scroll");
    const member = (i) => go(trace.locator(".ensemble-members button").nth(i));
    const truth = (y) => go(trace.locator(".ensemble-truth button").nth(y));
    const preset = (n) => go(trace.locator(".ensemble-presets button").nth(n));

    async function check(spread, ref, selected = 0, actual = 0, open = false) {
      const data = await trace.evaluate((el) => {
        const values = (selector) =>
          Array.from(el.querySelectorAll(selector), (b) =>
            parseFloat(b.textContent),
          );
        return {
          prob: document.querySelector(".complete-controls input")
            .valueAsNumber,
          open: el.querySelector("details").open,
          members: Array.from(
            el.querySelectorAll(".ensemble-members button"),
            (b) => b.getAttribute("aria-pressed"),
          ),
          member: values(".ensemble-member b"),
          summary: values(".ensemble-sum b"),
          miss: values(".ensemble-miss b"),
          outcomes: Array.from(
            document.querySelectorAll(".outcome-row:not(:first-child)"),
            (row) =>
              Array.from(row.querySelectorAll("span"), (cell) =>
                Number(cell.textContent),
              ).slice(1),
          ),
          width: document.documentElement.scrollWidth,
        };
      });
      assert.equal(data.width, width);
      assert.equal(data.prob, spread);
      assert.equal(data.open, open);
      assert.deepEqual(
        data.members,
        [0, 1, 2].map((i) => String(i === selected)),
      );
      const curr = expected(spread),
        orig = expected(ref);
      compare(data.member, [
        curr.probabilities[selected],
        ...curr.losses[selected],
        curr.entropies[selected],
      ]);
      compare(data.summary, [curr.predictive, curr.within, curr.disagreement]);
      if (open) compare(data.miss, [0.9, -Math.log(actual ? 0.9 : 0.1)]);
      assert.equal(data.outcomes.length, 2);
      for (const [i, key] of ["disagreement", "positive"].entries()) {
        compare(
          data.outcomes[i],
          [curr[key], orig[key], curr[key] - orig[key]],
          0.000051,
        );
      }
    }
    async function verifyStage(n, prob, ref) {
      const button = one(".complete-stages [aria-current=step]");
      assert.equal(await button.locator("span").innerText(), String(n));
      const title = await one(".complete-stage-copy h3").innerText();
      assert.equal(
        title,
        ["成员概率", "平均概率", "计算成员熵", "算出成员分歧"][n - 1],
      );
      assert.ok((await button.innerText()).includes(title));
      const baseline = expected(ref).stages[n - 1];
      const values = expected(prob).stages[n - 1].flatMap((v, i) => [
        v,
        baseline[i],
      ]);
      const rows = one(".complete-player > .complete-table-scroll").locator(
        "tbody tr",
      );
      const labels = await rows.locator("th").allTextContents();
      assert.deepEqual(
        labels.map((v) => v.split(" · ")[0]),
        [
          ["模型 1", "模型 2", "模型 3"],
          ["迟到", "准时"],
          ["H₁", "H₂", "H₃"],
          ["平均熵", "分歧 MI"],
        ][n - 1],
      );
      const table = await rows.evaluateAll((rows) =>
        rows.flatMap((r) =>
          Array.from(r.querySelectorAll("td"), (c) =>
            Number(c.innerText),
          ).slice(0, 2),
        ),
      );
      compare(table, values, 0.000051);
      const full = await chart
        .locator("svg rect")
        .evaluateAll((bars) =>
          bars.map((b) => Number(b.getAttribute("width"))),
        );
      const compact = await p
        .locator(".compact-bar > div span")
        .evaluateAll((bars) => bars.map((b) => parseFloat(b.style.width)));
      compare([Math.max(...full), Math.max(...compact)], [416, 100]);
      for (const bars of [full, compact]) {
        const max = Math.max(...bars);
        assert.ok(max > 0);
        compare(
          bars.map((v) => v / max),
          values.map((v) => v / Math.max(...values)),
        );
      }
    }
    async function verifyExport(spread, ref, selected, actual) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const result = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(result.lessonId, "deep-ensembles");
      assert.equal(result.parameters.p, spread);
      assert.equal(result.referenceParameters.p, ref);
      const s = result.ensemble,
        e = expected(spread);
      assert.equal(s.selected, selected);
      assert.equal(s.truth, actual);
      compare(s.probabilities, e.probabilities, 1e-12);
      compare(s.entropies, e.entropies, 1e-12);
      const fields = ["predictive", "within", "disagreement"];
      compare(
        fields.map((k) => s[k]),
        fields.map((k) => e[k]),
        1e-12,
      );
    }

    await p.goto(new URL("#/lesson/language-model-evaluation", root).href);
    await go(next);
    await p.waitForURL("**/lesson/deep-ensembles");
    await trace.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /0\.5/);
    await go(".first-calculation nav button");
    await check(0.3, 0.3);
    for (const [i, d] of [0, 0.3, 0.45].entries()) {
      await preset(i);
      await check(d, 0.3);
    }
    await go(".ensemble-demo summary");
    await check(0.45, 0.3, 0, 0, true);
    for (const y of [1, 0, 1]) {
      await truth(y);
      await check(0.45, 0.3, 0, y, true);
    }
    for (const i of [1, 0, 2]) {
      await member(i);
      await check(0.45, 0.3, i, 1, true);
    }
    await slider.press("Home");
    for (let i = 0; i <= 9; i++) {
      if (i > 0) await slider.press("ArrowRight");
      await check(i / 20, 0.3, 2, 1, true);
    }
    await comparison(1);
    await slider.press("Home");
    await check(0, 0.45, 2, 1, true);
    for (const n of [1, 2, 3, 4]) {
      await stage(n);
      await verifyStage(n, 0, 0.45);
    }
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    const pos = await chart.evaluate((el) => {
      el.scrollLeft = 143;
      return el.scrollLeft;
    });
    if (width < 500) assert.ok(pos > 70);
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((el) => document.activeElement === el));
    await slider.press("ArrowRight");
    await verifyExport(0.05, 0.45, 2, 1);
    const questions = [
      ["mechanism", "平均每个成员的概率分布"],
      ["decision", "成员共享系统性偏差"],
    ];
    for (const [id, answer] of questions) {
      const q = one("#question-deep-ensembles-" + id);
      await q.locator("label").filter({ hasText: answer }).click();
      await q.locator(".practice-button").first().click();
      assert.match(await q.innerText(), /答对了/);
    }
    for (const action of ["edit", "return", "reload", "next and back"]) {
      if (action === "return") {
        await go(".brand");
        await go(".finder-resume");
      } else if (action === "reload") {
        await p.reload();
      } else if (action === "next and back") {
        await go(next);
        await p.waitForURL("**/lesson/conformal-selective-prediction");
        await one("#animation").waitFor();
        await p.goBack();
      }
      await trace.waitFor();
      for (const [id] of questions) {
        await one(
          "#question-deep-ensembles-" + id + " .exercise-correct",
        ).waitFor();
      }
      await check(0.05, 0.45, 2, 1, true);
      await verifyStage(4, 0.05, 0.45);
      assert.equal(await chart.evaluate((el) => el.scrollLeft), pos);
    }
    await comparison(2);
    await check(0.45, 0.45, 2, 1, true);
    await verifyStage(4, 0.45, 0.45);
    await comparison(3);
    await check(0.3, 0.3);
    await verifyStage(1, 0.3, 0.3);
    await stage(4);
    assert.equal(await chart.evaluate((el) => el.scrollLeft), 0);
    await go(".ensemble-demo summary");
    await check(0.3, 0.3, 0, 0, true);
    await verifyExport(0.3, 0.3, 0, 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "21→22, 10 spreads, all members, two outcomes, mean KL, four stages, both plots, export, reference, quiz, resume, 23 and back, reset",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
