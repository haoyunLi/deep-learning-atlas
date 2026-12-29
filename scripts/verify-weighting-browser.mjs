// Run against a site root (argv[2]) with Playwright on NODE_PATH.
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
    const next = ".first-calculation nav a";
    await p.goto(
      new URL("#/lesson/calibration-uncertainty?atlas=q%3DFocal", root).href,
    );
    await go(next);
    await one("#focal").waitFor();
    await slider.waitFor();
    const intro = one(".first-calculation");
    assert.match(await intro.innerText(), /Prevalence = 2 \/ 10/);
    assert.match(await intro.innerText(), /TPR）= 0 \/ 2/);
    await go(".first-calculation summary");
    assert.match(await intro.innerText(), /Precision = 2 \/ 10/);
    await go(".first-calculation nav button");
    const near = (a, b) =>
      assert.ok(Math.abs(a - b) < 0.000051, a + " vs " + b);
    const check = async (w, ref) => {
      const data = await p.evaluate(() => ({
        live: document.querySelector(".complete-interpretation").innerText,
        results: [...document.querySelectorAll(".outcome-row")]
          .slice(1)
          .map((row) =>
            [...row.children].slice(1).map((x) => Number(x.textContent)),
          ),
      }));
      const score = w / (w + 4),
        base = ref / (ref + 4);
      assert.equal(Number(await slider.inputValue()), w);
      assert.ok(data.live.includes((100 * score).toFixed(2) + "%"));
      assert.match(data.live, /仍是 20%/);
      assert.match(data.live, w >= 4 ? /命中 2 单，误报 8 单/ : /漏掉 2 单/);
      [score, base, score - base].forEach((v, i) => {
        near(data.results[0][i], v);
        near(data.results[1][i], v - (i === 2 ? 0 : 0.2));
      });
      await fits();
    };
    await check(3, 3);
    await slider.press("Home");
    await go(".complete-comparison-controls button:first-child");
    for (let i = 0; i < 17; i++) {
      if (i) await slider.press("ArrowRight");
      await check(1 + i * 0.5, 1);
    }
    await slider.press("Home");
    for (let i = 0; i < 4; i++) await slider.press("ArrowRight");
    const stages = (n) => ".complete-stages button:nth-child(" + n + ")";
    for (const n of [1, 2, 3, 4, 3]) {
      await go(stages(n));
      const values = await one(".complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.map((r) => Number(r.querySelector("td").textContent)),
        );
      const expected = [
        [2, 8],
        [6, 8],
        [0.2, 3 / 7],
        [-0.6 * Math.log(3 / 7), -0.8 * Math.log(4 / 7)],
      ][n - 1];
      assert.equal(values.length, 2);
      values.forEach((x, i) => near(x, expected[i]));
      await fits();
    }
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    await go(".complete-plot-group button");
    await go(".brand");
    await go(".finder-resume");
    await slider.waitFor();
    await check(3, 1);
    assert.match(
      await one(".complete-stage-copy h3").innerText(),
      /求最优分数/,
    );
    for (const g of [0, 1, 2, 3, 2]) {
      await go("#focal button:nth-child(" + (g + 1) + ")");
      const factors = await p
        .locator("#focal [role=status] .calibration-bars>b")
        .allTextContents();
      const bars = await p
        .locator("#focal i b")
        .evaluateAll((els) =>
          els.map((el) => parseFloat(el.style.width) / 100),
        );
      [0.1, 0.9].forEach((x, i) => {
        near(Number(factors[i].split(" ")[1]), x ** g);
        near(bars[i], x ** g);
      });
      await fits();
    }
    await go("#focal a");
    await one(".threshold-back").waitFor();
    assert.match(
      await one(".bench-picker [aria-pressed=true]").innerText(),
      /Threshold/,
    );
    await one(".experiment-bench input[type=range]").press("ArrowRight");
    await go(".threshold-back");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await one("#focal").waitFor();
      await p.waitForFunction(
        () =>
          document.activeElement?.id === "focal" &&
          document.activeElement.getBoundingClientRect().top < 150,
      );
      assert.match(p.url(), /atlas=q%3DFocal/);
      assert.match(await one("#focal [aria-pressed=true]").innerText(), /2/);
      await slider.waitFor();
      await check(3, 1);
    }
    await go(".complete-comparison-controls button:nth-child(3)");
    await check(3, 3);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "99% 与 0%" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/batch-normalization**");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "14→15, 17 weights, four steps, four gamma settings, threshold lab, saved search, resume, quiz, 16 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
