// Run against a site root (argv[2]) with Playwright on NODE_PATH.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);

// Independent check via the product rule, not the lab's average of log losses.
function expected(prob, padding = 0) {
  const probabilities = [0.8, prob, 0.4];
  const losses = probabilities.map((v) => -Math.log(v));
  const joint = 0.8 * prob * 0.4;
  const geometric = Math.cbrt(joint);
  const meanLoss = -Math.log(geometric);
  const perplexity = 1 / geometric;
  const wrongPpl = joint ** (-1 / (3 + padding));
  const meanInverse = (1 / 0.8 + 1 / prob + 1 / 0.4) / 3;
  return {
    probabilities,
    losses,
    joint,
    geometric,
    meanLoss,
    perplexity,
    wrongPpl,
    stages: [probabilities, losses, [meanLoss], [perplexity, meanInverse]],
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
    const trace = one(".ppl-trace");
    const chart = one(".complete-chart-scroll");
    const token = (i) => go(trace.locator(".ppl-tokens button").nth(i));
    const pad = (n) =>
      go(trace.locator(".ppl-padding button").nth([0, 1, 3].indexOf(n)));

    async function check(prob, ref, selected = 1, padding = 0, open = false) {
      const data = await trace.evaluate((el) => {
        const values = (selector) =>
          Array.from(el.querySelectorAll(selector), (b) =>
            parseFloat(b.textContent),
          );
        return {
          prob: document.querySelector(".complete-controls input")
            .valueAsNumber,
          open: el.querySelector("details").open,
          tokens: Array.from(el.querySelectorAll(".ppl-tokens button"), (b) =>
            b.getAttribute("aria-pressed"),
          ),
          loss: values(".ppl-loss b"),
          summary: values(".ppl-summary b"),
          mask: values(".ppl-mask b"),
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
      assert.equal(data.prob, prob);
      assert.equal(data.open, open);
      assert.deepEqual(
        data.tokens,
        [0, 1, 2].map((i) => String(i === selected)),
      );
      const curr = expected(prob, padding),
        orig = expected(ref);
      const prefix = curr.probabilities.slice(0, selected + 1);
      compare(data.loss, [
        curr.probabilities[selected],
        curr.losses[selected],
        -Math.log(prefix.reduce((a, b) => a * b, 1)),
      ]);
      compare(data.summary, [curr.joint, curr.geometric, curr.perplexity]);
      if (open) compare(data.mask, [curr.perplexity, curr.wrongPpl]);
      assert.equal(data.outcomes.length, 2);
      for (const [i, key] of ["perplexity", "meanLoss"].entries()) {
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
        ["取出目标概率", "计算每步损失", "只平均有效位置", "求困惑度"][n - 1],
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
        n <= 2
          ? ["是", "晴天", "。"]
          : n === 3
            ? ["Mean NLL"]
            : ["Perplexity", "mean inverse p"],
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
    async function verifyExport(prob, ref, selected, padding) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const result = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(result.lessonId, "language-model-evaluation");
      assert.equal(result.parameters.p, prob);
      assert.equal(result.referenceParameters.p, ref);
      const s = result.scoring,
        e = expected(prob, padding);
      assert.equal(s.selected, selected);
      assert.equal(s.padding, padding);
      compare(s.probabilities, e.probabilities, 1e-12);
      compare(s.losses, e.losses, 1e-12);
      const fields = ["joint", "meanLoss", "perplexity", "wrongPpl"];
      compare(
        fields.map((k) => s[k]),
        fields.map((k) => e[k]),
        1e-12,
      );
    }

    await p.goto(new URL("#/lesson/mixed-precision", root).href);
    await go(next);
    await p.waitForURL("**/lesson/language-model-evaluation");
    await trace.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /2\.5/);
    await go(".first-calculation nav button");
    await check(0.2, 0.2);
    await go(".ppl-trace summary");
    await check(0.2, 0.2, 1, 0, true);
    for (const i of [0, 2, 1]) {
      await token(i);
      await check(0.2, 0.2, i, 0, true);
    }
    for (const n of [1, 0, 3]) {
      await pad(n);
      await check(0.2, 0.2, 1, n, true);
    }
    await slider.press("Home");
    for (let i = 1; i <= 19; i++) {
      if (i > 1) await slider.press("ArrowRight");
      await check(i / 20, 0.2, 1, 3, true);
    }
    await comparison(1);
    await slider.press("Home");
    await token(2);
    await check(0.05, 0.95, 2, 3, true);
    for (const n of [1, 2, 3, 4]) {
      await stage(n);
      await verifyStage(n, 0.05, 0.95);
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
    await verifyExport(0.1, 0.95, 2, 3);
    const q = one("#question-language-model-evaluation-mechanism");
    await q
      .locator("label")
      .filter({ hasText: /\b4\s*$/ })
      .click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    for (const action of ["edit", "return", "reload", "next and back"]) {
      if (action === "return") {
        await go(".brand");
        await go(".finder-resume");
      } else if (action === "reload") {
        await p.reload();
      } else if (action === "next and back") {
        await go(next);
        await p.waitForURL("**/lesson/deep-ensembles");
        await one("#animation").waitFor();
        await p.goBack();
      }
      await trace.waitFor();
      await q.locator(".exercise-correct").waitFor();
      await check(0.1, 0.95, 2, 3, true);
      await verifyStage(4, 0.1, 0.95);
      assert.equal(await chart.evaluate((el) => el.scrollLeft), pos);
    }
    await comparison(2);
    await check(0.95, 0.95, 2, 3, true);
    await verifyStage(4, 0.95, 0.95);
    await comparison(3);
    await check(0.2, 0.2);
    await verifyStage(1, 0.2, 0.2);
    await stage(4);
    assert.equal(await chart.evaluate((el) => el.scrollLeft), 0);
    await go(".ppl-trace summary");
    await check(0.2, 0.2, 1, 0, true);
    await verifyExport(0.2, 0.2, 1, 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "20→21, all 19 probabilities, prefix loss, padding, four stages and both plots, export, reference, quiz, resume, 22 and back, reset",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
