// Standalone Chrome check. Use the site root as argv[2] and Playwright on NODE_PATH.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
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
      await one(s).waitFor();
      if (width < 500) await one(s).tap();
      else await one(s).press("Enter");
    };
    const fits = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    const slider = one(".complete-controls input");
    const home = ".first-calculation";
    const next = home + " nav a";
    await p.goto(new URL("#/lesson/regularization", root).href);
    await go(next);
    await slider.waitFor();
    await go(home + " summary");
    assert.match(await one(home + " details p").innerText(), /50%/);
    await go(home + " nav button");
    await go(".complete-stages button:nth-child(3)");
    const check = async (tick) => {
      const results = await p.evaluate(() => ({
        rows: [...document.querySelectorAll(".decision-grid tbody tr")].map(
          (tr) => [...tr.querySelectorAll("td")].map((c) => c.textContent),
        ),
        cost: document.querySelector(".complete-interpretation").innerText,
        scores: [...document.querySelectorAll(".outcome-row")]
          .slice(1)
          .map((r) => Number(r.children[1].textContent)),
        grid: [
          ...document.querySelectorAll(
            ".compact-matrices>div:first-child [role=img]",
          ),
        ].map((c) => c.textContent),
        within:
          document.querySelector(".decision-grid").getBoundingClientRect()
            .right <= innerWidth,
      }));
      // Counts from the four score intervals, including exact ties.
      const [tp, fp, fn, tn] =
        tick <= 2
          ? [2, 2, 0, 0]
          : tick <= 6
            ? [2, 1, 0, 1]
            : tick === 7
              ? [1, 1, 1, 1]
              : [1, 0, 1, 2];
      const expected = [9, 6, 7, 2].map((v) => (v >= tick ? "1" : "0"));
      assert.equal(await slider.inputValue(), String(tick / 10));
      assert.deepEqual(results.rows[0], ["0.9", "0.6", "0.7", "0.2"]);
      assert.deepEqual(results.rows[1], ["1", "1", "0", "0"]);
      assert.deepEqual(results.rows[2], expected);
      assert.deepEqual(
        results.rows[3],
        expected.map((v, i) =>
          i < 2 ? (v === "1" ? "命中" : "漏报") : v === "1" ? "误报" : "放行",
        ),
      );
      assert.ok(results.cost.includes("共损失 " + (fp + 5 * fn) + " 元"));
      assert.equal(results.scores[0], (tp + tn) / 4);
      assert.ok(
        Math.abs(results.scores[1] - (2 * tp) / (2 * tp + fp + fn)) < 0.000051,
      );
      assert.deepEqual(results.grid, [
        "TN " + tn,
        "FP " + fp,
        "FN " + fn,
        "TP " + tp,
      ]);
      assert.ok(results.within);
      await fits();
    };
    await slider.press("Home");
    for (let i = 1; i <= 9; i++) {
      if (i > 1) await slider.press("ArrowRight");
      await check(i);
    }
    await go(".complete-comparison-controls button:first-child");
    await slider.press("ArrowLeft");
    await slider.press("ArrowLeft");
    await check(7);
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((e) => document.activeElement === e));
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      await check(7);
      assert.match(
        await one(".complete-reference").innerText(),
        /threshold=0.9/,
      );
    }
    await go(".complete-stages button:nth-child(4)");
    assert.match(await one(".complete-formula").innerText(), /F1 = 2/);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await slider.inputValue(), "0.5");
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "测试集已参与选择" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/cohort-design");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "08→09, 9 thresholds, decisions, matrix, costs, F1, reference, jumps, reload, quiz, 10 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
