// Optional. Supply Playwright via NODE_PATH and pass a served site root as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const search = ".lesson-finder input",
  tryLink = ".finder-try",
  opener = "#paper-opener",
  first = "c51";
const home = new URL(process.argv[2]);
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--disable-back-forward-cache"],
});
try {
  for (const width of [320, 390, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 850 },
      locale: "zh-CN",
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => page.locator(s).first();
    const click = (s) => el(s).click();
    const ready = async (id) => {
      await el('.pl-tabs a[aria-current][href*="case=' + id + '"]').waitFor();
      await el("#pl-slider").waitFor();
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    };
    const visible = async (selector) => {
      await page.waitForFunction((s) => {
        const el = document.querySelector(s);
        if (!el) return false;
        const y = el.getBoundingClientRect().top;
        return y >= 0 && y < innerHeight - 24;
      }, selector);
    };
    const value = () => el("#pl-slider").inputValue();
    await page.goto(home.href);
    await el(search).fill("空间表达预测");
    await click(tryLink);
    await ready("omiclip");
    await click('[data-preset="1"]');
    assert.equal(await value(), "0.9");
    assert.match(await el(".pl-metrics").innerText(), /5\.60/);
    const url = await el(".pl-transfer").getAttribute("href");
    assert.match(url, /similarity=90&pass=[a-f0-9-]+$/);
    assert.doesNotMatch(url, /reading=|q=|from=/);
    await click(".pl-back");
    await visible(opener);
    await click(opener);
    await ready("omiclip");
    await page.goBack({ waitUntil: "commit" });
    await visible(opener);
    await page.goForward({ waitUntil: "commit" });
    await ready("omiclip");
    await el("#pl-slider").press("Home");
    assert.equal(await value(), "0.2");
    await click('[data-step="2"]');
    await click("[data-next]");
    await click('[data-option="1"]');
    await click('[data-answer="0"]');
    await page.reload();
    await ready("omiclip");
    assert.equal(await value(), "0.2");
    for (const selector of [
      '[data-step="3"]',
      '[data-answer="0"]',
      '[data-option="1"]',
    ])
      assert.equal(await el(selector).getAttribute("aria-pressed"), "true");
    const labels = await page
      .locator(".pl-row > span")
      .evaluateAll((list) => list.map((n) => n.lastChild.textContent));
    assert.equal(labels.length, 4);
    assert.ok(labels.every((s) => Number.isFinite(parseFloat(s))));
    await click(".pl-tabs a:first-of-type");
    await ready(first);
    await click('.pl-tabs a[href*="case=omiclip"]');
    await ready("omiclip");
    await click('[data-preset="0"]');
    await click("[data-clear]");
    await page.goBack({ waitUntil: "commit" });
    await ready(first);
    await page.goBack({ waitUntil: "commit" });
    await ready("omiclip");
    assert.equal(await value(), "0.6");
    assert.equal(await el("output").innerText(), "0.60");
    assert.equal(
      await el('[data-answer="0"]').getAttribute("aria-pressed"),
      "false",
    );
    await click("[data-next]");
    assert.equal(await value(), "0.6");
    await click("[data-pin]");
    await click("[data-challenge]");
    await click("[data-test-value]");
    assert.match(await el(".pl-verify p").innerText(), /符合目标/);
    await click('[data-task="1"]');
    await click("[data-test-value]");
    assert.match(await el(".pl-verify p").innerText(), /还不符合/);
    await click("[data-why]");
    await click("[data-solved]");
    assert.equal(await value(), "0.9");
    await click("[data-test-value]");
    await click("[data-practice-step]");
    const pinned = async () => {
      assert.match(await el(".pl-saved").innerText(), /0\.60/);
      assert.match(await el(".pl-was").innerText(), /0\.60/);
      assert.equal(await page.locator(".pl-track em:visible").count(), 4);
      assert.equal(await page.locator(".pl-before:visible").count(), 2);
      assert.match(await el('[data-task="0"]').innerText(), /✓/);
      assert.match(await el('[data-task="1"]').innerText(), /✓/);
      assert.equal(
        await el('[data-task="1"]').getAttribute("aria-pressed"),
        "true",
      );
      assert.equal(await value(), "0.9");
    };
    await pinned();
    await page.reload();
    await ready("omiclip");
    await pinned();
    await el(".pl-nudge").evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const y = async () => (await el(".pl-nudge").boundingBox()).y;
    const top = await y();
    await click('[data-nudge="-1"]');
    assert.equal(await value(), "0.85");
    assert.ok(Math.abs((await y()) - top) < 2);
    assert.equal(await el("[data-test-value]").isEnabled(), true);
    await click('[data-nudge="1"]');
    await click("[data-swap]");
    assert.equal(await value(), "0.6");
    assert.match(await el(".pl-saved").innerText(), /0\.90/);
    await click("[data-unpin]");
    await click("[data-retry]");
    assert.equal(await el(".pl-was").isVisible(), false);
    assert.doesNotMatch(await el('[data-task="1"]').innerText(), /✓/);
    assert.match(await el('[data-task="0"]').innerText(), /✓/);
    await click('[data-answer="0"]');
    if (await el("[data-reveal]").isVisible()) {
      assert.doesNotMatch(await el(".pl-feedback").innerText(), /正确选项/);
      await click("[data-examine]");
      await click('[data-jump="check"]');
      await click("[data-reveal]");
      assert.match(await el(".pl-feedback").innerText(), /正确选项/);
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      "PASS · " +
        width +
        "px · course return, history, reload, work and answers",
    );
  }
} finally {
  await browser.close();
}
