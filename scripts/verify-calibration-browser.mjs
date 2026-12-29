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
    const slider = one("#lab-calibration-uncertainty");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/external-validation", root).href);
    await go(next);
    await p.waitForURL("**/lesson/calibration-uncertainty");
    await slider.waitFor();
    const sample = async (i) => {
      const d = await one(".calibration-groups").evaluate((e) => ({
        denominator: e.querySelectorAll("[data-muted=false]").length,
        correct: e.querySelectorAll("[data-muted=false][data-correct=true]")
          .length,
        observed: e.querySelector(".calibration-bars>b:last-child").textContent,
        selection: e.querySelector("[aria-pressed=true]").textContent,
        fits: e.scrollWidth <= e.clientWidth,
      }));
      assert.deepEqual(d, {
        denominator: [100, 90, 10][i],
        correct: [90, 84, 6][i],
        observed: ["90%", "93.3%", "60%"][i],
        selection: ["全部订单", "白天", "夜间"][i],
        fits: true,
      });
    };
    await sample(0);
    for (const i of [1, 2, 0, 2]) {
      await go(".calibration-groups button:nth-child(" + (i + 1) + ")");
      await sample(i);
    }
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /84 \+ 6/,
    );
    await go(".first-calculation nav button");
    await go(".animated-step-jumps button:nth-child(3)");
    const offset = () =>
      one(".lab-canvas-scroll").evaluate((e) => e.scrollLeft);
    if (width < 500) {
      await go(".walk-pan button:last-child");
      await p.waitForFunction(
        () => document.querySelector(".lab-canvas-scroll").scrollLeft > 50,
      );
    }
    const x = await offset();
    const check = async (t) => {
      const d = await p.evaluate(() => ({
        display: [...document.querySelectorAll(".lab-computed-readout dd")].map(
          (e) => parseFloat(e.textContent),
        ),
        logits: [...document.querySelectorAll(".lab-computed-readout dt")].map(
          (e) => parseFloat(e.textContent.split(" ").pop()),
        ),
        svg: document.querySelector(".lab-canvas").getAttribute("aria-label"),
        width: document.documentElement.scrollWidth,
      }));
      assert.equal(d.width, width);
      assert.equal(Number(await slider.inputValue()), t);
      assert.equal(await offset(), x);
      const z = [1.8 / t, 0.6 / t, -0.3 / t];
      const probs = z.map(
        (v) => Math.exp(v) / z.reduce((sum, n) => sum + Math.exp(n), 0),
      );
      assert.equal(d.display.length, 3);
      for (let j = 0; j < 3; j++) {
        assert.ok(Math.abs(d.display[j] - probs[j] * 100) < 0.00501);
        assert.ok(Math.abs(d.logits[j] - z[j]) <= 0.00501);
      }
      assert.ok(d.svg.includes(probs[0].toFixed(3)));
      assert.ok(d.display[0] > d.display[1] && d.display[1] > d.display[2]);
    };
    await slider.press("Home");
    for (let tick = 5; tick <= 30; tick++) {
      if (tick > 5) await slider.press("ArrowRight");
      await check(tick / 10);
    }
    for (let tick = 0; tick < 10; tick++) await slider.press("ArrowLeft");
    await check(2);
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      await sample(2);
      await check(2);
      assert.match(await one(".animated-step-copy").innerText(), /灰柱/);
    }
    await go(".walk-reset");
    assert.equal(await slider.inputValue(), "1");
    assert.equal(await offset(), 0);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "不改变 argmax" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/class-imbalance");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await sample(2);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "13→14, three groups, 26 temperatures, chart pan, resume, reload, reset, quiz and 15",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
