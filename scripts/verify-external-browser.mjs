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
    await p.goto(new URL("#/lesson/domain-shift", root).href);
    await go(next);
    // Both neighboring labs have a slider. Wait for this lesson's own table
    // before opening its example, including during a cold asynchronous load.
    await p.waitForURL("**/lesson/external-validation");
    await one(".alert-counts").waitFor();
    await slider.waitFor();
    await go(home + " summary");
    assert.match(await one(home + " details p").innerText(), /135 条提醒/);
    await go(home + " nav button");
    await go(".complete-stages button:nth-child(3)");
    const check = async (tick, ref = 4) => {
      const data = await p.evaluate(() => ({
        rows: [
          ...document.querySelectorAll(
            ".alert-counts tbody tr,.alert-counts tfoot tr",
          ),
        ].map((row) =>
          [...row.querySelectorAll("td")].map((e) => e.textContent),
        ),
        live: document.querySelector(".complete-interpretation").innerText,
        results: [...document.querySelectorAll(".outcome-row")]
          .slice(1)
          .map((row) =>
            [...row.children].slice(1).map((e) => Number(e.textContent)),
          ),
        fraction:
          parseFloat(
            document.querySelector(".alert-proportion span").style.width,
          ) / 100,
        fits:
          document.querySelector(".alert-counts").scrollWidth <=
          document.querySelector(".alert-counts").clientWidth,
      }));
      assert.equal(Number(await slider.inputValue()), tick / 20);
      const tp = 40 * tick,
        fn = 10 * tick,
        fp = 5 * (20 - tick),
        tn = 45 * (20 - tick);
      assert.deepEqual(data.rows, [
        ["TP " + tp, "FN " + fn, String(50 * tick)],
        ["FP " + fp, "TN " + tn, String(1000 - 50 * tick)],
        [String(tp + fp), String(fn + tn), "1000"],
      ]);
      const ratio = (n) => (8 * n) / (20 + 7 * n);
      const ppv = ratio(tick),
        base = ratio(ref);
      assert.ok(data.live.includes("PPV = " + tp + " / " + (tp + fp)));
      assert.ok(Math.abs(data.fraction - ppv) < 0.00001);
      [ppv, base, ppv - base].forEach((v, i) =>
        assert.ok(Math.abs(data.results[0][i] - v) < 0.000051),
      );
      assert.deepEqual(data.results[1], [fp, 100 - 5 * ref, 5 * (ref - tick)]);
      assert.ok(data.fits);
      await fits();
    };
    await check(4);
    await slider.press("Home");
    for (let i = 1; i <= 19; i++) {
      if (i > 1) await slider.press("ArrowRight");
      await check(i, i > 1 ? 1 : 4);
      if (i === 1) await go(".complete-comparison-controls button:first-child");
    }
    await slider.press("Home");
    await slider.press("ArrowRight");
    await check(2, 1);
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
      await check(2, 1);
      assert.match(
        await one(".complete-reference").innerText(),
        /Prevalence=0.05/,
      );
    }
    assert.match(
      await one(".complete-stage-copy h3").innerText(),
      /只数发出的提醒/,
    );
    await go(".complete-stages button:nth-child(4)");
    assert.match(await one(".complete-formula").innerText(), /80 \/ 100/);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await slider.inputValue(), "0.2");
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "预处理、阈值" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/calibration-uncertainty");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "12→13, all 19 prevalence levels, counts, PPV, references, jumps, reload, quiz, 14 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
