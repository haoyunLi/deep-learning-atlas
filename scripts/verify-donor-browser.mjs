// Run with Playwright on NODE_PATH and the served site root as argv[2].
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bio = existsSync(new URL("../textbook.html", import.meta.url));
const entry = new URL(
  (bio ? "paper-lab.html" : "#/papers") + "?case=omiclip&part=donor",
  process.argv[2],
);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 850 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const lab = page.locator(".pl-donor[open]");
    const feedback = lab.locator("[data-donor-feedback]");
    const click = (selector) => {
      const button = lab.locator(selector);
      return width < 500 ? button.tap() : button.click();
    };
    const fit = async () => {
      assert.ok(await lab.evaluate((el) =>
        document.documentElement.scrollWidth <= innerWidth &&
        el.scrollWidth <= el.clientWidth + 1
      ), "donor overflow at " + width);
    };
    const check = async (count, restored = false) => {
      await lab.waitFor();
      const pooled = (count + (10 - count) * 4) / 10;
      for (const [key, expected] of [["pooled", pooled], ["macro", (1 + 4) / 2]]) {
        const output = lab.locator("[data-" + key + "]");
        assert.ok(await output.isVisible());
        assert.equal((await output.innerText()).trim(), expected.toFixed(2));
      }
      if (restored) {
        assert.ok(await feedback.isVisible());
        assert.match(await feedback.innerText(), /判断正确/);
      } else {
        assert.equal((await feedback.textContent()).trim(), "");
      }
      await fit();
    };
    const answer = async (choice, correct) => {
      await click('[data-choice="' + choice + '"]');
      assert.ok(await feedback.isVisible());
      assert.match(await feedback.innerText(), correct ? /判断正确/ : /再看/);
      await fit();
    };
    await page.goto(entry.href);
    await check(8);
    await answer("M", false);
    await answer("N", true);
    for (const count of [5, 2]) {
      await click('[data-count="' + count + '"]');
      await check(count);
      await answer("unsure", false);
      await answer("N", true);
    }
    await click('[data-seen="1"]');
    await check(2);
    await answer("N", false);
    await answer("unsure", true);
    await page.reload();
    await check(2, true);
    await click('[data-count="8"]');
    await check(8);
    await answer("M", false);
    await answer("unsure", true);
    await click('[data-seen="0"]');
    await check(8);
    await answer("N", true);
    assert.deepEqual(errors, []);
    console.log("PASS", bio ? "bio" : "ai", width, "donor MAE, holdout, reload");
    await page.close();
  }
} finally {
  await browser.close();
}
