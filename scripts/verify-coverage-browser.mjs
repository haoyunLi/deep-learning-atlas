// Run with Playwright on NODE_PATH and the served site root as argv[2].
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bio = existsSync(new URL("../textbook.html", import.meta.url));
const entry = new URL(
  bio
    ? "textbook.html?focus=coverage#sp08"
    : "#/lesson/conformal-selective-prediction?section=coverage",
  process.argv[2],
);
const scores = [99, 97, 95, 94, 92, 90, 85, 80, 75, 70];
const ids = scores.map((_, i) => i);
const groups = { all: ids, interior: ids.slice(0, 6), boundary: ids.slice(6) };
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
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
    const lab = page.locator(".rc-lab");
    const range = lab.locator("#rc-threshold");
    const select = async (mode) => {
      const button = lab.locator('[data-rc-case="' + mode + '"]');
      if (mobile) await button.tap();
      else await button.click();
    };
    const check = async (mode, threshold) => {
      const note = [width, mode, threshold].join(" / ");
      assert.equal(await range.inputValue(), String(threshold), note);
      // Only scores change hands. Group membership and errors stay with IDs.
      const s = scores.slice();
      if (mode === "swap") [s[0], s[9]] = [s[9], s[0]];
      const rows = await lab.evaluate((el) => {
        const result = {};
        for (const tr of el.querySelectorAll("tr[data-rc-row]")) {
          const read = (key) =>
            tr.querySelector("[data-rc-" + key + "]").innerText.replace(/\s/g, "");
          result[tr.dataset.rcRow] = [read("coverage"), read("risk")];
        }
        return result;
      });
      for (const [group, members] of Object.entries(groups)) {
        const accepted = members.filter((i) => s[i] >= threshold);
        const n = accepted.length;
        const errors = accepted.filter((i) => i >= 8).length;
        const [coverage, risk] = rows[group];
        const expected = n ? errors + "/" + n : "未定义";
        assert.ok(coverage.includes(n + "/" + members.length), note + " " + group + " " + coverage);
        assert.ok(risk.includes(expected), note + " " + group + " " + risk);
      }
      assert.ok(await lab.evaluate((el) =>
        document.documentElement.scrollWidth <= innerWidth &&
        el.scrollWidth <= el.clientWidth + 1
      ), "overflow at " + note);
    };
    await page.goto(entry.href);
    await range.waitFor();
    await check("base", 90);
    const feedback = lab.locator(".rc-feedback");
    const answer = (value) => lab.locator('[data-rc-answer="' + value + '"]').press("Enter");
    for (const mode of ["base", "swap"]) {
      await select(mode);
      assert.equal(await feedback.innerText(), "");
      await answer("90");
      assert.match(await feedback.innerText(), /再看/);
      await answer(mode === "base" ? "85" : "none");
      assert.match(await feedback.innerText(), /判断正确/);
      await range.press("Home");
      for (let t = 50; t <= 100; t += 5) {
        if (t !== 50) await range.press("ArrowRight");
        await check(mode, t);
        if (t === 85) {
          // At 85 the two orders differ, so stale state cannot pass unnoticed.
          await select(mode);
          await check(mode, t);
          await page.reload();
          await range.waitFor();
          assert.match(await feedback.innerText(), /判断正确/);
          await check(mode, t);
        }
      }
    }
    await select("base");
    await range.press("End");
    await range.press("ArrowLeft");
    await check("base", 95);
    assert.deepEqual(errors, []);
    console.log("PASS", bio ? "bio" : "ai", width, "risk/coverage, 22 settings, reload");
    await page.close();
  }
} finally {
  await browser.close();
}
