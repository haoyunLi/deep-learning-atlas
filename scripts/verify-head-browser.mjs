// Run with Playwright on NODE_PATH and the site root as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 850 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    const one = (q) => p.locator(q).first();
    const go = (q) => (width < 500 ? one(q).tap() : one(q).press("Enter"));
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(20000);
    await p.goto(new URL("#/lesson/backpropagation", root).href);
    await go(".first-calculation nav a");
    const slider = one("#lab-prediction-heads");
    await slider.waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /每个像素/,
    );
    await go(".first-calculation button");
    await go(".animated-step-jumps button:nth-child(3)");
    await go(".carrier-scores summary");
    await slider.press("Home");
    const canvas = one(".carrier-scores .lab-canvas-scroll");
    // Unshifted exponentials computed independently of the normalized implementation.
    const exps = [
      0.9637632533912557, 1.5515862411361556, 0.19657264125141707,
      1.027416592274279, 1.0231012537847182,
    ];
    let offset = 0;
    for (let count = 2; count <= 5; count++) {
      if (count > 2) await slider.press("ArrowRight");
      const total = exps.slice(0, count).reduce((x, y) => x + y);
      const prob = ((exps[1] / total) * 100).toFixed(2) + "%";
      assert.deepEqual(
        await p.locator(".lab-computed-readout dd").allInnerTexts(),
        ["0.439", "1.552", total.toFixed(3), prob],
      );
      assert.ok((await one(".carrier-math").innerText()).includes("0.4393"));
      assert.equal(
        await one(".carrier-scores details strong").innerText(),
        prob,
      );
      assert.ok(
        (await one(".carrier-interpretation").innerText()).includes(prob),
      );
      assert.equal(await p.locator(".carrier-overview div").count(), count);
      const isWide = await canvas.evaluate(
        (e) => e.scrollWidth > e.clientWidth,
      );
      assert.equal(await one(".carrier-overview").isVisible(), isWide);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      if (isWide) {
        if (count === 2) {
          await go(".walk-pan button:last-child");
          await p.waitForTimeout(340);
          offset = await canvas.evaluate((e) => e.scrollLeft);
          assert.ok(offset > 80);
        }
        assert.equal(await canvas.evaluate((e) => e.scrollLeft), offset);
      }
    }
    await go(".animated-step-jumps button:nth-child(4)");
    assert.match(await one(".carrier-interpretation").innerText(), /1\.121/);
    await go(".brand");
    await go(".finder-resume");
    for (let visit = 0; visit < 2; visit++) {
      if (visit) await p.reload();
      await slider.waitFor();
      assert.equal(await slider.inputValue(), "5");
      assert.match(await one(".carrier-interpretation").innerText(), /1\.121/);
      assert.equal(await canvas.evaluate((e) => e.scrollLeft), offset);
    }
    await go(".walk-reset");
    assert.equal(await slider.inputValue(), "3");
    await go(".first-calculation nav a");
    await one(".detail-main h1")
      .filter({ hasText: "Learning Paradigms" })
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "regression to classification, 2–5 scores, normalization, loss, resume, reset and lesson 05",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
