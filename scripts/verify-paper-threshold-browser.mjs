// Optional. Run with Playwright on NODE_PATH and the served site root as argv[2].
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const site = existsSync(new URL("../textbook.html", import.meta.url))
  ? "bio"
  : "ai";
const entry = new URL(
  (site === "bio" ? "paper-lab.html" : "#/papers") +
    "?case=boundary&cut=7&ref=5&part=threshold",
  process.argv[2],
).href;
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 850 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (s) => p.locator(s).first();
    const tap = (s) => (width < 500 ? one(s).tap() : one(s).click());
    if (width === 820)
      await p.addInitScript(() =>
        Object.defineProperty(window, "sessionStorage", {
          get() {
            throw Error("blocked");
          },
        }),
      );
    await p.goto(entry);
    const range = one("#pl-threshold"),
      feedback = one(".pl-verdict");
    await range.waitFor();
    await p.waitForFunction(() => {
      const y = document.querySelector(".pl-bridge").getBoundingClientRect().y;
      return y >= 60 && y <= 115;
    });
    assert.equal(await range.inputValue(), "7");
    assert.deepEqual(await p.locator(".pl-trial-row strong").allInnerTexts(), [
      "3 G · 未达",
      "8 G · 达到",
    ]);
    await tap('[data-threshold-test="value"]');
    assert.match(await feedback.innerText(), /再试一次/);
    await range.press("Home");
    assert.ok(await feedback.isHidden());
    for (let i = 0; i < 3; i++) await range.press("ArrowRight");
    await tap('[data-threshold-test="value"]');
    assert.match(await feedback.innerText(), /判断正确.*3 < T ≤ 8.*4/);
    assert.ok(!/answer|thresholdAnswer|stamp|threshold=/.test(p.url()));
    if (width !== 820) {
      await p.reload();
      await feedback.waitFor();
      assert.equal(await range.inputValue(), "4");
      assert.match(await feedback.innerText(), /判断正确/);
    }
    const count = one('[data-trial="count"]');
    await count.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const y = (await count.boundingBox()).y;
    await tap('[data-trial="count"]');
    assert.ok(
      Math.abs((await count.boundingBox()).y - y) < 3,
      "avoid vertical shift while changing pairs",
    );
    assert.ok(await feedback.isHidden());
    assert.equal(await one("#pl-slider").inputValue(), "8");
    assert.equal(await one(".pl-saved b").innerText(), "对照 7 列");
    assert.ok(
      (await one(".pl-transfer").getAttribute("href")).endsWith("cut=8&ref=7"),
    );
    await tap('[data-threshold-test="none"]');
    assert.match(await feedback.innerText(), /判断正确.*8 个 G/);
    await tap('[data-trial="score"]');
    assert.ok(await feedback.isHidden());
    const checks = await p.evaluate(() => {
      const q = (s) => document.querySelector(s),
        qa = (s) => Array.from(document.querySelectorAll(s));
      const value = (s, n) => {
        let el = q(s);
        el.value = String(n);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      const expect = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const g = [1, 2, 3, 6, 8, 8, 9],
        score = (n) =>
          (
            (Math.min(n, 6) / Math.max(n, 6) +
              Math.min(12 - n, 6) / Math.max(12 - n, 6)) *
            50
          ).toFixed(2);
      let cases = 0;
      for (const cut of [3, 4, 5, 6, 7, 8, 9]) {
        value("#pl-slider", cut);
        const pairs = qa(".pl-trial-row");
        expect(pairs[1].textContent.includes(score(cut) + "%"), "mean IoU");
        expect(
          pairs[1].querySelectorAll(".is-counted").length === g[cut - 3],
          "number of dots",
        );
        for (let t = 1; t <= 12; t++) {
          value("#pl-threshold", t);
          const expected = [3, g[cut - 3]];
          for (let i = 0; i < 2; i++) {
            const row = qa(".pl-trial-row")[i],
              list = [...row.querySelectorAll("i")];
            expect(
              list.length === 12 && list[t - 1].matches(".is-rule"),
              "rule",
            );
            expect(
              row
                .querySelector("strong")
                .textContent.endsWith(expected[i] >= t ? "达到" : "未达"),
              "threshold decision",
            );
          }
          for (const none of [true, false]) {
            q(
              '[data-threshold-test="' + (none ? "none" : "value") + '"]',
            ).click();
            const first = Array.from({ length: 12 }, (_, k) => k + 1).find(
              (h) => expected[0] >= h !== expected[1] >= h,
            );
            expect(
              q(".pl-verdict").textContent.startsWith("判断正确") ===
                (none ? first === undefined : first === t),
              "grade " + [cut, t, none],
            );
          }
          expect(
            document.documentElement.scrollWidth <= innerWidth,
            "overflow",
          );
          cases++;
        }
      }
      return cases;
    });
    assert.equal(checks, 84);
    if (width === 820) {
      const source = site === "ai" ? "segmentation-task-metrics" : "sp03";
      const url = entry.split("&cut")[0] + "&from=" + source;
      await p.goto(url);
      await p.locator("#pl-slider").waitFor();
      await tap("[data-open-threshold]");
      assert.ok(await range.isVisible());
      await tap('[data-trial="score"]');
      await range.press("End");
      await p.reload();
      await range.waitFor();
      assert.equal(await range.inputValue(), "12");
      assert.equal(await one("#pl-slider").inputValue(), "7");
      assert.equal(await one(".pl-saved b").innerText(), "对照 5 列");
      assert.ok((await one(".pl-back").getAttribute("href")).includes(source));
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      site,
      width,
      "84 cut/threshold pairs, 168 answers, deep link, retry and paired controls",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
