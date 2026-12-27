// With Playwright on NODE_PATH, pass the served site root as argv[2].
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bio = existsSync(new URL("../textbook.html", import.meta.url));
const entry = (query) => new URL(
  (bio ? "paper-lab.html?" : "#/papers?") + query, process.argv[2],
).href;
const resume = bio ? "#paper-resume" : '.finder-routes a[href*="part=resume"]';
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1366]) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 850 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const one = (selector) => page.locator(selector).first();
    const activate = (selector) => mobile ? one(selector).tap() : one(selector).click();
    const checked = async (selector) => {
      assert.equal(await one(selector).getAttribute("aria-pressed"), "true", selector);
    };

    // Navigating home creates a new entry. Browser Back could mask a broken resume
    // link by restoring the old page's scroll offset instead.
    async function roundTrip(target) {
      await activate(".pl-top .pl-back");
      await one(resume).waitFor();
      assert.match(await one(resume).getAttribute("href"), /part=resume/);
      await one(resume).press("Enter");
      await one(target).waitFor();
      // Don't focus, click or scroll the target before inspecting the restored view.
      await page.waitForFunction((selector) => {
        const el = document.querySelector(selector);
        if (!el || el !== document.activeElement) return false;
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(
          box.left + box.width / 2, box.top + box.height / 2,
        );
        return box.top >= 0 && box.bottom <= innerHeight && el.contains(hit);
      }, target);
      assert.ok(await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth
      ), "overflow after resuming " + target + " at " + width);
    }

    const donor = '[data-choice="N"]';
    const pairing = '[data-predict="up"]';
    const compare = '[data-option="1"]';
    const threshold = '[data-threshold-test="none"]';
    // Hold back the chapter data. The home shortcut must already point at the
    // last paper while the rest of the biology curriculum is still arriving.
    if (bio && width === 320) {
      await page.goto(entry("case=omiclip&part=donor"));
      await activate(donor);
      let release;
      const gate = new Promise((done) => { release = done; });
      const block = "**/assets/js/textbook-data.js";
      await page.route(block, async (route) => {
        await gate;
        await route.continue().catch(() => {});
      });
      try {
        await page.goto(process.argv[2], { waitUntil: "commit" });
        await one(resume).waitFor();
        assert.match(await one(resume).getAttribute("href"), /case=omiclip&part=resume/);
        assert.match(await one(resume).innerText(), /donor MAE/);
      } finally {
        release();
        await page.unroute(block);
      }
    }
    await page.goto(entry("case=omiclip&part=donor"));
    await activate(donor);
    await roundTrip(donor);
    await checked(donor);
    assert.match(await one("[data-donor-feedback]").innerText(), /判断正确/);

    // Both panels stay open. Return to whichever was used last, in either order.
    await activate("[data-open-pairing]");
    await activate('[data-pair-sim="30"]');
    await activate(pairing);
    await roundTrip(pairing);
    await checked(pairing);
    await checked(donor);
    assert.match(await one(".pl-pair-verdict").innerText(), /判断正确/);
    assert.equal(await page.locator(".pl-bridge[open]").count(), 2);
    await one(donor).press("Enter");
    await roundTrip(donor);
    await checked(donor);
    await checked(pairing);

    await one(".pl-donor summary").press("Enter");
    await one(".pl-donor[open]").waitFor({ state: "detached" });
    await roundTrip(".pl-donor summary");
    assert.equal(await page.locator(".pl-donor[open]").count(), 0);
    assert.ok(await one(pairing).isVisible());

    await activate('[data-jump="compare"]');
    await activate(compare);
    await roundTrip(compare);
    await checked(compare);

    // Updating the main control takes priority even with an open sub-exercise.
    await one("#pl-slider").press("ArrowRight");
    const value = await one("#pl-slider").inputValue();
    await roundTrip("#pl-slider");
    assert.equal(await one("#pl-slider").inputValue(), value);

    await activate('[data-answer="1"]');
    await roundTrip('[data-answer="1"]');
    await checked('[data-answer="1"]');
    await page.goto(entry("case=boundary&part=threshold"));
    await activate('[data-trial="count"]');
    await one("#pl-threshold").press("ArrowRight");
    const t = await one("#pl-threshold").inputValue();
    await activate(threshold);
    await roundTrip(threshold);
    assert.equal(await one("#pl-threshold").inputValue(), t);
    assert.match(await one(".pl-bridge .pl-verdict").innerText(), /判断正确/);
    assert.deepEqual(errors, []);
    console.log("PASS", bio ? "bio" : "ai", width, "home resume, focus and answers");
    await page.close();
  }
} finally {
  await browser.close();
}
