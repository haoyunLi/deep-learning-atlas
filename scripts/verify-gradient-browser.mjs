// Playwright on NODE_PATH, site root URL in argv[2].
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
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(18000);
    const one = (s) => p.locator(s).first();
    const go = (s) => (width < 500 ? one(s).tap() : one(s).press("Enter"));
    const slide = one("#lab-gradient-descent");
    const next = ".first-calculation nav a";
    const values = async (s) =>
      (await p.locator(s + " dd").allTextContents()).map(Number);
    const rounded = (n) => Number(n.toFixed(8));
    await p.goto(new URL("#/lesson/learning-paradigms", root).href);
    await go(next);
    await slide.waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /0\.72/,
    );
    await go(".first-calculation button");
    await slide.press("Home");
    for (let k = 1; k <= 22; k++) {
      if (k > 1) await slide.press("ArrowRight");
      const eta = k / 10;
      assert.equal(Number(await slide.inputValue()), eta);
      // Update the price directly, independently of the chart's closed form.
      let price = 5.4;
      const history = [price - 3];
      for (let j = 1; j <= 3; j++) {
        price -= eta * (price - 3);
        history.push(price - 3);
      }
      const [first, loss, last] = await values(".lab-computed-readout");
      assert.deepEqual(
        [first, loss, last],
        [
          rounded(history[1]),
          rounded(history[1] ** 2 / 2),
          rounded(history[3] ** 2 / 2),
        ],
      );
      const trend = await one(
        ".lab-computed-readout dl div:last-child dd",
      ).textContent();
      assert.match(
        trend,
        k < 10
          ? /靠近/
          : k === 10
            ? /一步/
            : k < 20
              ? /越近/
              : k === 20
                ? /不变/
                : /越远/,
      );
      if ([1, 5, 9, 10, 15, 20, 22].includes(k)) {
        for (let j = 0; j <= 3; j++) {
          await go(".animated-step-jumps button:nth-child(" + (j + 1) + ")");
          const t = history[j];
          assert.deepEqual(await values(".gd-values"), [
            rounded(t),
            rounded((t * t) / 2),
          ]);
          assert.equal(
            await p
              .locator(".gd-trajectory svg text")
              .filter({ hasText: /^θ\d$/ })
              .count(),
            1,
          );
          const x = Number(await one(".gd-current").getAttribute("cx"));
          assert.ok(Math.abs(x - 158 - 27 * t) < 1e-6);
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            width,
          );
          assert.ok(
            await one(".gd-trajectory").evaluate(
              (e) => e.scrollWidth <= e.clientWidth + 1,
            ),
          );
        }
      }
    }
    await go(".animation-mode-tabs button:last-child");
    await go(".animation-mode-tabs button:first-child");
    assert.match(await one(".gd-values").innerText(), /负数/);
    await go(".brand");
    await go(".finder-resume");
    for (let j = 0; j < 2; j++) {
      if (j) await p.reload();
      await slide.waitFor();
      assert.equal(await slide.inputValue(), "2.2");
      assert.deepEqual(await values(".gd-values"), [-4.1472, 8.59963392]);
    }
    await go(".walk-reset");
    assert.equal(await slide.inputValue(), "0.5");
    assert.deepEqual(await values(".gd-values"), [2.4, 2.88]);
    const question = p.locator(".exercise-card").first();
    await question.locator("label").filter({ hasText: "1.5" }).click();
    await question.locator(".practice-button").first().click();
    assert.match(await question.innerText(), /答对了/);
    await p.reload();
    await one(".exercise-correct").waitFor();
    assert.match(await question.innerText(), /2−0.25×2=1.5/);
    await go(next);
    await one("#lab-adamw").waitFor();
    await p.goBack();
    await slide.waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "05→06, 22 rates, 7 full trajectories, mode switch, revisit, reset, AdamW and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
