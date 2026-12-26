// Optional. Run with Playwright on NODE_PATH and the served site root as argv[2].
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bio = existsSync(new URL("../textbook.html", import.meta.url));
const entry = new URL(
  (bio ? "paper-lab.html" : "#/papers") +
    "?case=omiclip&similarity=90&part=pairing",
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
    const one = (s) => page.locator(s).first();
    const click = (s) => width < 500 ? one(s).tap() : one(s).click();
    const lab = one(".pl-pairing[open]");
    const verdict = one(".pl-pair-verdict");
    const slider = one("#pl-slider");
    const aligned = one(".pl-pair-output [data-aligned]");
    const shuffled = one(".pl-pair-output [data-shuffled]");
    const fit = async () => {
      assert.ok(await lab.isVisible());
      assert.ok(await lab.evaluate((el) =>
        document.documentElement.scrollWidth <= innerWidth &&
        el.scrollWidth <= el.clientWidth + 1
      ), "pairing overflow at " + width);
    };
    const ready = async () => {
      await lab.waitFor();
      assert.equal(await slider.inputValue(), "0.9");
      await fit();
    };
    const revealed = async (a, b) => {
      await verdict.waitFor();
      assert.match(await verdict.innerText(), /判断正确/);
      assert.ok(await aligned.isVisible() && await shuffled.isVisible());
      assert.equal((await aligned.innerText()).trim(), a);
      assert.equal((await shuffled.innerText()).trim(), b);
      await fit();
    };
    await page.goto(entry.href);
    await ready();
    assert.ok(await aligned.isHidden() && await shuffled.isHidden());
    await click('[data-predict="down"]');
    await revealed("5.60", "4.40");
    await page.reload();
    await ready();
    await revealed("5.60", "4.40");
    await click('[data-pair-sim="60"]');
    assert.equal(await slider.inputValue(), "0.6");
    assert.ok(await verdict.isHidden() || !(await verdict.innerText()).trim());
    await click('[data-predict="same"]');
    await revealed("5.00", "5.00");

    // Drive the actual slider input handler and grade all 15 grid points.
    const results = await page.evaluate(() => {
      const q = (selector) => document.querySelector(selector);
      const range = q("#pl-slider");
      const visible = (el) => el && el.getClientRects().length &&
        getComputedStyle(el).visibility !== "hidden";
      const output = (key) => {
        const el = q(".pl-pair-output [data-" + key + "]");
        return visible(el) ? el.innerText.trim() : null;
      };
      const rows = [];
      for (let n = 20; n <= 90; n += 5) {
        range.value = String(n / 100);
        range.dispatchEvent(new Event("input", { bubbles: true }));
        const old = q(".pl-pair-verdict");
        if (visible(old) && old.innerText.trim())
          throw Error("old prediction still visible at " + n);
        const answer = n < 60 ? "up" : n === 60 ? "same" : "down";
        q('[data-predict="' + answer + '"]').click();
        const feedback = q(".pl-pair-verdict");
        if (!visible(feedback) || !feedback.innerText.includes("判断正确"))
          throw Error("wrong grading at " + n + " for " + answer);
        if (document.documentElement.scrollWidth > innerWidth)
          throw Error("horizontal overflow at " + n);
        rows.push([range.valueAsNumber, output("aligned"), output("shuffled")]);
      }
      return rows;
    });
    assert.equal(results.length, 15);
    results.forEach((row, i) => {
      const s = (20 + 5 * i) / 100;
      assert.deepEqual(row, [
        s,
        ((0.6 * 2 + s * 8) / (0.6 + s)).toFixed(2),
        ((0.6 * 8 + s * 2) / (0.6 + s)).toFixed(2),
      ], "paired predictions at similarity " + s);
    });
    assert.deepEqual(errors, []);
    console.log("PASS", bio ? "bio" : "ai", width, "pairing, reload, 15 similarities");
    await page.close();
  }
} finally {
  await browser.close();
}
