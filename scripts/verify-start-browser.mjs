// Run with Playwright on NODE_PATH and a production site root as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 870 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(22000);
    const one = (selector) => page.locator(selector).first();
    const go = async (selector) =>
      width < 500 ? one(selector).tap() : one(selector).press("Enter");
    const fits = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    const values = () =>
      page.locator(".lab-computed-readout dd").allInnerTexts();
    const first = ".first-calculation";
    if (width === 320) {
      const js = "**/assets/index-*.js";
      await page.route(js, (r) => r.abort(), { times: 1 });
      await page.goto(root.href);
      await one("#retry").waitFor();
      assert.match(await one("#startup").innerText(), /失败/);
      await go("#retry");
    } else await page.goto(root.href);
    await one(".finder-start").waitFor();
    assert.ok((await one(".finder-start").boundingBox()).y < 520);
    await go(".finder-start");
    for (const [idx, id] of [
      "neural-networks",
      "loss-functions",
      "backpropagation",
    ].entries()) {
      const slider = one("#lab-" + id);
      await slider.waitFor();
      await fits();
      assert.equal(new URL(page.url()).hash.split("?")[0], "#/lesson/" + id);
      assert.match(
        await one(first).innerText(),
        new RegExp("第 " + (idx + 1) + " 课"),
      );
      await go(first + " summary");
      assert.ok(await one(first + " details p").isVisible());
      assert.match(
        await one(first + " details p").innerText(),
        [/4 元/, /4 元²/, /1.8 元/][idx],
      );
      await go(first + " button");
      await page.waitForFunction(
        () => document.activeElement?.id === "animation",
      );
      await page.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#animation").getBoundingClientRect().top -
              90,
          ) < 66,
      );
      if (idx === 0) {
        assert.deepEqual(await values(), ["0.50", "0.50", "0.50", "0.20"]);
        await slider.press("Home");
        assert.deepEqual(await values(), ["-1.50", "0.00", "0.50", "-0.20"]);
        await go(".walk-reset");
      } else if (idx === 1) {
        assert.equal(await slider.inputValue(), "-1");
        assert.deepEqual(await values(), [
          "2.00 元",
          "少算 1.00 元",
          "1.00",
          "0.500",
        ]);
        await slider.press("End");
        assert.deepEqual(await values(), [
          "6.00 元",
          "多算 3.00 元",
          "9.00",
          "2.500",
        ]);
      } else {
        assert.deepEqual(await values(), [
          "2.00 → 2.40",
          "0.50 → 0.1800",
          "-2.00",
          "1.20",
        ]);
        for (let i = 0; i < 5; i++) await slider.press("ArrowRight");
        assert.equal((await values())[2], "0.00");
        await go(".animated-step-jumps button:nth-child(3)");
        await go(".brand");
        await one(".finder-resume").waitFor();
        assert.match(
          await one(".finder-resume").getAttribute("href"),
          /backpropagation\?section=animation/,
        );
        await go(".finder-resume");
        await slider.waitFor();
        assert.equal(await slider.inputValue(), "1.5");
        assert.equal(
          await one(".animated-step-jumps button:nth-child(3)").getAttribute(
            "aria-current",
          ),
          "step",
        );
        await go(".walk-reset");
        assert.equal(await slider.inputValue(), "1");
        const question = page.locator(".exercise-card").first();
        await question.locator("label").filter({ hasText: "−2" }).click();
        await question.locator(".practice-button").first().click();
        assert.match(await question.innerText(), /答对了/);
        await page.reload();
        await one(".exercise-correct").waitFor();
        assert.match(await question.innerText(), /答对了/);
      }
      await fits();
      if (idx < 2) await go(first + " nav a");
    }
    await go(first + " nav a");
    await one(".detail-main h1")
      .filter({ hasText: "Prediction head" })
      .waitFor();
    await fits();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "first visit, three examples, quick checks, live values, resume, answer and next lesson",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
