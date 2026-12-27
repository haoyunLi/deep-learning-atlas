// Playwright on NODE_PATH, site root URL as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (q) => p.locator(q).first();
    const go = async (q) => {
      await one(q).waitFor();
      if (width < 500) await one(q).tap();
      else await one(q).press("Enter");
    };
    const slider = one("#lab-data-leakage");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/cohort-design", root).href);
    await go(next);
    await slider.waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /可用日期/,
    );
    await go(".first-calculation nav button");
    const check = async (n) => {
      const eligible = n < -10 ? 1 : 2,
        leak = n < 5 ? 0 : n < 30 ? 1 : 2;
      assert.equal(Number(await slider.inputValue()), n);
      const state = await p.evaluate(() => ({
        totals: [...document.querySelectorAll(".lab-computed-readout dd")].map(
          (e) => Number(e.textContent),
        ),
        dots: [...document.querySelectorAll(".cohort-time circle")].map(
          (e) => e.getAttribute("fill") !== "white",
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.deepEqual(state.totals, [eligible + leak, eligible, leak]);
      assert.deepEqual(
        state.dots,
        [-40, -10, 5, 30].map((d) => d <= n),
      );
      assert.equal(state.overflow, 0);
    };
    await go(".animated-step-jumps button:nth-child(2)");
    await slider.press("Home");
    for (let i = -40; i <= 30; i += 5) {
      if (i > -40) await slider.press("ArrowRight");
      await check(i);
    }
    assert.match(await one(".cohort-time").innerText(), /治疗反应和出院编码/);
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      await check(30);
      assert.match(await one(".cohort-time").innerText(), /治疗反应和出院编码/);
    }
    await go(".animated-step-jumps button:nth-child(3)");
    assert.match(await one(".cohort-time").innerText(), /均值变成 6/);
    await go(".walk-reset");
    await check(0);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "Holdout" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/domain-shift");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "10→11, 15 cutoff positions, counts, reset, resume, quiz, 12 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
