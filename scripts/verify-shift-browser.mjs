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
    await p.goto(new URL("#/lesson/data-leakage", root).href);
    await go(next);
    await slider.waitFor();
    await go(home + " summary");
    assert.match(await one(home + " details p").innerText(), /190 单/);
    await go(home + " nav button");
    await go(".complete-stages button:nth-child(3)");
    const check = async (tick, reference = 10) => {
      const results = await p.evaluate(() => ({
        rows: [...document.querySelectorAll(".shift-counts tbody tr")].map(
          (r) => [...r.querySelectorAll("td")].map((c) => c.textContent),
        ),
        live: document.querySelector(".complete-interpretation").innerText,
        outcomes: [...document.querySelectorAll(".outcome-row")]
          .slice(1)
          .map((r) =>
            [...r.children].slice(1).map((c) => Number(c.textContent)),
          ),
        within:
          document.querySelector(".shift-counts").getBoundingClientRect()
            .right <= innerWidth,
      }));
      assert.equal(Number(await slider.inputValue()), tick / 20);
      assert.deepEqual(results.rows, [
        [String(1000 - 50 * tick), "10%", String(100 - 5 * tick)],
        [String(50 * tick), "40%", String(tick * 20)],
      ]);
      const count = 100 + tick * 15,
        base = 100 + reference * 15;
      assert.ok(results.live.includes("预计错 " + count + " 单"));
      assert.ok(
        results.live.includes(
          tick === 4
            ? "持平"
            : (tick < 4 ? "少" : "多") + "错 " + Math.abs(count - 160) + " 单",
        ),
      );
      assert.deepEqual(results.outcomes, [
        [count / 1000, base / 1000, (count - base) / 1000],
        [(count - 160) / 1000, (base - 160) / 1000, (count - base) / 1000],
      ]);
      assert.ok(results.within);
      await fits();
    };
    await slider.press("Home");
    for (let i = 0; i <= 20; i++) {
      if (i) await slider.press("ArrowRight");
      await check(i, i <= 4 ? 10 : 4);
      if (i === 4) await go(".complete-comparison-controls button:first-child");
    }
    await slider.press("ArrowLeft");
    await check(19, 4);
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
      await check(19, 4);
      assert.match(
        await one(".complete-reference").innerText(),
        /Target B=0.2/,
      );
    }
    assert.match(
      await one(".complete-stage-copy h3").innerText(),
      /算各组贡献/,
    );
    await go(".complete-stages button:nth-child(4)");
    assert.match(await one(".complete-formula").innerText(), /385/);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await slider.inputValue(), "0.5");
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "近似保持" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/external-validation");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "11→12, 21 mixtures, counts, two baselines, jumps, reload, quiz, 13 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
