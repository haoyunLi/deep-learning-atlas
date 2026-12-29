// Run against the site root (argv[2]) with Playwright on NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const id = "conformal-selective-prediction";
const cal = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.6, 0.8];
const probabilities = [0.6, 0.3, 0.1];
const scores = [0.4, 0.7, 0.9];

function expected(alpha) {
  // Work in integer percent to avoid rounding a rank up at an exact tie.
  const k = 10 - Math.floor(Math.round(alpha * 100) / 10);
  const q = cal[k - 1];
  const keep = scores.map((s) => Number(s <= q));
  return {
    k,
    q,
    keep,
    stages: [cal, [q], scores, keep],
    outcomes: [keep.reduce((a, b) => a + b, 0), q],
  };
}

function compare(numbers, target) {
  assert.equal(numbers.length, target.length);
  numbers.forEach((v, i) =>
    assert.ok(Math.abs(v - target[i]) < 0.00001, v + " vs " + target[i]),
  );
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const mobile = width < 500;
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    const one = (selector) => p.locator(selector).first();
    const go = async (target) => {
      const el = typeof target === "string" ? one(target) : target;
      await el.waitFor();
      if (mobile) await el.tap();
      else await el.press("Enter");
    };
    const slider = one(".complete-controls input");
    const next = ".first-calculation nav a";
    const demo = one(".conformal-demo");
    const chart = one(".complete-chart-scroll");
    const preset = (i) => go(demo.locator(".conformal-presets button").nth(i));
    const truth = (i) => go(demo.locator(".conformal-truth button").nth(i));
    const stage = (n) => go(p.locator(".complete-stages button").nth(n - 1));
    const comparison = (n) =>
      go(p.locator(".complete-comparison-controls button").nth(n - 1));

    async function check(alpha, reference, y = -1) {
      const state = await demo.evaluate((el) => {
        const list = (s) => Array.from(el.querySelectorAll(s));
        return {
          width: document.documentElement.scrollWidth,
          rankLabelsFit: list(".conformal-order li span").every(
            (span, i, all) => {
              const rect = span.getBoundingClientRect();
              return (
                rect.height <
                  parseFloat(getComputedStyle(span).lineHeight) + 1 &&
                (i === 0 ||
                  all[i - 1].getBoundingClientRect().right < rect.left)
              );
            },
          ),
          alpha: document.querySelector(".complete-controls input")
            .valueAsNumber,
          ranks: list(".conformal-order li").map(
            (item) => item.getAttribute("aria-current") === "true",
          ),
          keep: list(".conformal-labels li").map((item) => item.dataset.keep),
          truth: list(".conformal-truth button").map(
            (button) => button.getAttribute("aria-pressed") === "true",
          ),
          feedback: el.querySelector(".conformal-feedback")?.innerText,
          outcomes: Array.from(
            document.querySelectorAll(".outcome-row:not(:first-child)"),
            (row) =>
              Array.from(row.querySelectorAll("span"), (cell) =>
                Number(cell.textContent),
              ).slice(1),
          ),
        };
      });
      const current = expected(alpha),
        base = expected(reference);
      assert.equal(state.width, width);
      assert.ok(
        state.rankLabelsFit,
        "rank scores need separate single-line labels",
      );
      assert.equal(state.alpha, alpha);
      assert.deepEqual(
        state.ranks,
        cal.map((_, i) => i + 1 === current.k),
      );
      assert.deepEqual(
        state.keep,
        current.keep.map((v) => String(Boolean(v))),
      );
      assert.deepEqual(
        state.truth,
        scores.map((_, i) => i === y),
      );
      if (y >= 0)
        assert.match(state.feedback, current.keep[y] ? /包含/ : /漏掉/);
      assert.equal(state.outcomes.length, current.outcomes.length);
      current.outcomes.forEach((v, i) =>
        compare(state.outcomes[i], [v, base.outcomes[i], v - base.outcomes[i]]),
      );
    }

    async function verifyStage(n, alpha, reference) {
      const step = one(".complete-stages [aria-current=step] span");
      assert.equal(await step.innerText(), String(n));
      const base = expected(reference).stages[n - 1];
      const values = expected(alpha).stages[n - 1].flatMap((v, i) => [
        v,
        base[i],
      ]);
      const table = await one(".complete-player > .complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.flatMap((r) =>
            Array.from(r.querySelectorAll("td"), (c) =>
              Number(c.innerText),
            ).slice(0, 2),
          ),
        );
      compare(table, values);
      const full = await chart
        .locator("svg rect")
        .evaluateAll((bars) =>
          bars.map((b) => Number(b.getAttribute("width"))),
        );
      const compact = await p
        .locator(".compact-bar > div span")
        .evaluateAll((bars) => bars.map((b) => parseFloat(b.style.width)));
      for (const bars of [full, compact]) {
        const max = Math.max(...bars);
        assert.ok(max > 0);
        compare(
          bars.map((v) => v / max),
          values.map((v) => v / Math.max(...values)),
        );
      }
    }

    async function verifyExport(alpha, reference, y) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const result = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(result.lessonId, id);
      assert.equal(result.parameters.p, alpha);
      assert.equal(result.referenceParameters.p, reference);
      assert.equal(result.conformalTruth, y);
      for (const [data, a] of [
        [result.current, alpha],
        [result.reference, reference],
      ]) {
        const test = expected(a),
          entry = data.conformal;
        assert.equal(entry.k, test.k);
        compare([entry.q], [test.q]);
        compare(entry.cal, cal);
        compare(entry.probabilities, probabilities);
        compare(entry.scores, scores);
        assert.deepEqual(entry.keep, test.keep);
      }
    }

    await p.goto(new URL("#/lesson/deep-ensembles", root).href);
    await go(next);
    await p.waitForURL("**/lesson/" + id);
    await demo.waitFor();
    await go(".first-calculation summary");
    await one(".first-calculation details p").waitFor();
    await go(".first-calculation nav button");
    await check(0.2, 0.2);
    for (const i of [2, 0, 1]) {
      await truth(i);
      await check(0.2, 0.2, i);
    }
    await slider.press("Home");
    for (let percent = 10; percent <= 50; percent += 5) {
      if (percent > 10) await slider.press("ArrowRight");
      await check(percent / 100, 0.2, 1);
    }
    for (const i of [1, 2, 3, 0]) {
      await preset(i);
      await check((i + 1) / 10, 0.2, 1);
    }
    await comparison(1);
    await preset(3);
    await check(0.4, 0.1, 1);
    for (const n of [1, 2, 3, 4]) {
      await stage(n);
      await verifyStage(n, 0.4, 0.1);
    }
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    const pos = await chart.evaluate((el) => {
      el.scrollLeft = 143;
      return el.scrollLeft;
    });
    if (mobile) assert.ok(pos > 70);
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((el) => document.activeElement === el));
    await preset(2);
    await truth(0); // s_A = q = 0.40, so A must be kept.
    await check(0.3, 0.1, 0);
    await verifyExport(0.3, 0.1, 0);

    const questions = [
      ["mechanism", "{A,B}"],
      ["decision", "交换性可能被破坏"],
    ];
    const question = (key) => one("#question-" + id + "-" + key);
    for (const [key, answer] of questions) {
      const q = question(key);
      if (key === "mechanism") {
        await q.locator("label").filter({ hasText: "argmax" }).click();
        await q.locator(".practice-button").first().click();
        await q.locator('.exercise-feedback[data-result="wrong"]').waitFor();
        await q.locator(".practice-button").first().click();
      }
      await q.locator("label").filter({ hasText: answer }).click();
      await q.locator(".practice-button").first().click();
      await q.locator('.exercise-feedback[data-result="right"]').waitFor();
    }
    for (const action of ["edit", "return", "reload", "next and back"]) {
      if (action === "return") {
        await go(".brand");
        await go(".finder-resume");
      } else if (action === "reload") {
        await p.reload();
      } else if (action === "next and back") {
        await go(next);
        await p.waitForURL("**/lesson/quantization");
        await one("#animation").waitFor();
        await p.goBack();
      }
      await demo.waitFor();
      for (const [key] of questions)
        await question(key)
          .locator('.exercise-feedback[data-result="right"]')
          .waitFor();
      await check(0.3, 0.1, 0);
      await verifyStage(4, 0.3, 0.1);
      assert.equal(await chart.evaluate((el) => el.scrollLeft), pos);
    }
    await comparison(2);
    await check(0.1, 0.1, 0);
    await verifyStage(4, 0.1, 0.1);
    await comparison(3);
    await check(0.2, 0.2);
    await verifyStage(1, 0.2, 0.2);
    await stage(4);
    assert.equal(await chart.evaluate((el) => el.scrollLeft), 0);
    await verifyExport(0.2, 0.2, -1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "22→23, all 9 α, rank, tie, empty set, truth, four stages, both plots, export, reference, quizzes, resume, 24 and back, reset",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
