// Run against the site root (argv[2]) with Playwright on NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const id = "quantization";
const raw = [-1, -0.3, 0.2, 0.9, 1.8];
function expected(bits) {
  const max = 2 ** (bits - 1) - 1;
  const x = raw.slice(0, 4);
  const integers = x.map((v) => Math.floor(v * max + 0.5));
  const restored = integers.map((v) => v / max);
  const errors = restored.map((v, i) => v - x[i]);
  const mse = errors.reduce((sum, v) => sum + v * v, 0) / 4;
  return {
    max,
    stages: [x, integers, restored, errors],
    outcomes: [mse, 1 / max],
  };
}
function compare(numbers, target, tolerance = 0.000051) {
  assert.equal(numbers.length, target.length);
  numbers.forEach((v, i) =>
    assert.ok(Math.abs(v - target[i]) < tolerance, v + " vs " + target[i]),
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
    const demo = one(".quant-demo");
    const chart = one(".complete-chart-scroll");
    const preset = (i) => go(demo.locator(".quant-bits button").nth(i));
    const selectWeight = (i) => go(demo.locator(".quant-values button").nth(i));
    const stage = (n) => go(p.locator(".complete-stages button").nth(n - 1));
    const comparison = (n) =>
      go(p.locator(".complete-comparison-controls button").nth(n - 1));

    async function check(bits, reference, selection = 1) {
      assert.equal(await slider.inputValue(), String(bits));
      const state = await demo.evaluate((el) => {
        const list = (selector) => Array.from(el.querySelectorAll(selector));
        return {
          width: document.documentElement.scrollWidth,
          pressed: list(".quant-values button").map(
            (b) => b.getAttribute("aria-pressed") === "true",
          ),
          calc: list(".quant-calc b").map((b) =>
            Number(b.textContent.replace("−", "-")),
          ),
          clipped: el.querySelector(".quant-axis").dataset.clipped,
          comparison: list(".quant-comparison span").map((span) =>
            Number(span.textContent.trim().split(/\s+/).pop()),
          ),
          marks: list(".quant-tick").map((t) => [
            t.getBoundingClientRect().left,
            t.getBoundingClientRect().right,
          ]),
          positions: list(".quant-axis i").map((i) => parseFloat(i.style.left)),
          outcomes: Array.from(
            document.querySelectorAll(".outcome-row:not(:first-child)"),
            (row) =>
              Array.from(row.querySelectorAll("span"), (c) =>
                Number(c.textContent),
              ).slice(1),
          ),
        };
      });
      assert.equal(state.width, width);
      assert.deepEqual(
        state.pressed,
        raw.map((_, i) => selection === i),
      );
      const current = expected(bits),
        base = expected(reference);
      const v = raw[selection],
        scaled = v * current.max,
        rounded = Math.floor(scaled + 0.5);
      const code = Math.min(current.max, rounded),
        restored = code / current.max;
      compare(state.calc, [scaled, rounded, restored, restored - v], 0.000001);
      compare(
        state.comparison,
        [base, current].map(({ stages }) =>
          selection === 4 ? 0.8 : Math.abs(stages[3][selection]),
        ),
        1e-6,
      );
      assert.equal(state.clipped, String(selection === 4));
      assert.ok(
        state.marks[0][0] >= 0 &&
          state.marks[0][1] < state.marks[1][0] &&
          state.marks[1][1] <= width,
      );
      compare(
        state.positions,
        selection === 4
          ? [86, 14]
          : [
              14 + 72 * (scaled - Math.floor(scaled)),
              14 + 72 * (code - Math.floor(scaled)),
            ],
      );
      current.outcomes.forEach((value, i) =>
        compare(state.outcomes[i], [
          value,
          base.outcomes[i],
          value - base.outcomes[i],
        ]),
      );
    }
    async function verifyStage(n, bits, reference) {
      const step = one(".complete-stages [aria-current=step] span");
      assert.equal(await step.innerText(), String(n));
      const base = expected(reference).stages[n - 1];
      const values = expected(bits).stages[n - 1].flatMap((v, i) => [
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
          values.map((v) => Math.abs(v) / Math.max(...values.map(Math.abs))),
        );
      }
    }

    async function verifyExport(bits, reference, y) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const result = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(result.lessonId, id);
      assert.equal(result.parameters.p, bits);
      assert.equal(result.referenceParameters.p, reference);
      assert.equal(result.quantIndex, y);
      for (const [data, b] of [
        [result.current, bits],
        [result.reference, reference],
      ]) {
        const fixture = expected(b);
        assert.equal(data.quantization.maxCode, fixture.max);
        compare(
          data.outcomes.map((m) => m.value),
          fixture.outcomes,
          1e-12,
        );
        fixture.stages.forEach((values, i) =>
          compare(data.stages[i].chart.values, values, 1e-12),
        );
        const outlier = data.quantization.rows[4];
        assert.equal(outlier.restored, 1);
        assert.equal(outlier.error, -0.8);
      }
    }
    await p.goto(new URL("#/lesson/conformal-selective-prediction", root).href);
    await go(next);
    await p.waitForURL("**/lesson/" + id);
    await demo.waitFor();
    await go(".first-calculation summary");
    await one(".first-calculation details p").waitFor();
    await go(".first-calculation nav button");
    await check(4, 4);
    await slider.press("Home");
    for (let bits = 2; bits <= 8; bits++) {
      if (bits > 2) await slider.press("ArrowRight");
      for (let i = 0; i < 5; i++) {
        await selectWeight(i);
        await check(bits, 4, i);
      }
    }
    await preset(1);
    await comparison(1);
    await preset(2);
    await selectWeight(1);
    await check(5, 4);
    for (const n of [1, 2, 3, 4]) {
      await stage(n);
      await verifyStage(n, 5, 4);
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
    await selectWeight(4);
    await check(5, 4, 4);
    await verifyExport(5, 4, 4);

    const questions = [
      ["mechanism", "相邻整数格"],
      ["decision", "实际 runtime"],
    ];
    const question = (key) => one("#question-" + id + "-" + key);
    for (const [key, answer] of questions) {
      const q = question(key);
      if (key === "mechanism") {
        await q.locator("label").filter({ hasText: "模型层数" }).click();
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
        await p.waitForURL("**/lesson/distillation-pruning");
        await one("#animation").waitFor();
        await p.goBack();
      }
      await demo.waitFor();
      for (const [key] of questions)
        await question(key)
          .locator('.exercise-feedback[data-result="right"]')
          .waitFor();
      await check(5, 4, 4);
      await verifyStage(4, 5, 4);
      assert.equal(await chart.evaluate((el) => el.scrollLeft), pos);
    }
    await comparison(2);
    await check(4, 4, 4);
    await comparison(3);
    await check(4, 4);
    await verifyStage(1, 4, 4);
    await stage(4);
    assert.equal(await chart.evaluate((el) => el.scrollLeft), 0);
    await verifyExport(4, 4, 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "23→24, all 35 combinations, rounding tie, clipping, 4 steps and plots, export, quiz, resume, 25 and back, reset",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
