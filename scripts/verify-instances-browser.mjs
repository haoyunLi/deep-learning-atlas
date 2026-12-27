// Run with Playwright on NODE_PATH and the served site root as argv[2].
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const bio = existsSync(new URL("../textbook.html", import.meta.url));
const entry = new URL(
  bio
    ? "textbook.html?focus=instances#sp03"
    : "#/lesson/segmentation-task-metrics?section=instances",
  process.argv[2],
);
const gaps = [1, 2, 3, 4, 5];
const truth = { A: [1, 2, 3], B: [4, 5, 6] };

// Build literal pixel sets rather than relying on the displayed instance IDs.
function expected(mask) {
  const cuts = gaps.map((gap) => Boolean(mask & (1 << (gap - 1))));
  const objects = [[1]];
  for (const gap of gaps) {
    if (cuts[gap - 1]) objects.push([]);
    objects.at(-1).push(gap + 1);
  }
  const pairs = {};
  let tp = 0,
    sum = 0;
  for (const [label, pixels] of Object.entries(truth)) {
    objects.forEach((prediction, i) => {
      const overlap = pixels.filter((p) => prediction.includes(p)).length;
      const union = new Set([...prediction, ...pixels]).size;
      const hit = 2 * overlap > union; // A merged mask gives 3/6 twice, neither a match.
      pairs[label + (i + 1)] = [overlap + "/" + union, String(hit)];
      if (hit) {
        tp++;
        sum += overlap / union;
      }
    });
  }
  const fp = objects.length - tp,
    fn = 2 - tp;
  const denominator = (objects.length + 2) / 2;
  return {
    cuts: cuts.map(String),
    pairs,
    metrics: {
      tp,
      fp,
      fn,
      dice: 1,
      rq: tp / denominator,
      sq: tp ? sum / tp : null,
      pq: sum / denominator,
    },
  };
}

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
    const lab = page.locator("#instances");
    const cut = (i) => lab.locator('button[data-cut="' + i + '"]');
    const check = async (mask) => {
      const note = width + "px, cuts " + mask.toString(2).padStart(5, "0");
      const want = expected(mask);
      const state = await lab.evaluate((el, gaps) => {
        const buttons = gaps.map((i) =>
          el.querySelector('button[data-cut="' + i + '"]'),
        );
        const pairs = [...el.querySelectorAll("[data-iou]")];
        return {
          cuts: buttons.map((b) => b.getAttribute("aria-pressed")),
          count: pairs.length,
          pairs: Object.fromEntries(
            pairs.map((item) => [
              item.dataset.iou,
              [item.innerText.replace(/\s/g, ""), item.dataset.hit],
            ]),
          ),
          metrics: Object.fromEntries(
            [...el.querySelectorAll("[data-metric]")].map((item) => [
              item.dataset.metric,
              item.innerText.trim(),
            ]),
          ),
          fits:
            el.scrollWidth <= el.clientWidth + 1 &&
            document.documentElement.scrollWidth <= innerWidth,
        };
      }, gaps);
      assert.deepEqual(state.cuts, want.cuts, note);
      assert.equal(state.count, Object.keys(want.pairs).length, note);
      assert.deepEqual(state.pairs, want.pairs, note);
      for (const [name, value] of Object.entries(want.metrics)) {
        const text = state.metrics[name];
        const message =
          note + ", " + name + " = " + text + ", expected " + value;
        if (value === null) assert.equal(text, "未定义", message);
        else {
          assert.match(text, /^\d+(\.\d{1,3})?$/, message);
          assert.ok(Math.abs(Number(text) - value) <= 0.00050001, message);
        }
      }
      assert.ok(state.fits, "overflow at " + note);
    };

    await page.goto(entry.href);
    await cut(1).waitFor();
    let previous = 0;
    for (let i = 0; i < 32; i++) {
      // Adjacent Gray codes differ at just one gap.
      const mask = i ^ (i >> 1);
      if (i) {
        const button = cut(1 + Math.log2(previous ^ mask));
        if (mobile && i === 1) await button.tap();
        else await button.press("Space");
      }
      await check(mask);
      if (mask === 9) {
        // Reload a custom layout with cuts after pixels 1 and 4.
        await page.reload();
        await cut(1).waitFor();
        await check(mask);
      }
      previous = mask;
    }
    for (const [name, mask] of [
      ["perfect", 4],
      ["merged", 0],
    ]) {
      const preset = lab.locator('[data-layout="' + name + '"]');
      if (mobile) await preset.tap();
      else await preset.press("Enter");
      await check(mask);
    }
    const press = (selector) => lab.locator(selector).press("Enter");
    const totals = lab.locator(".pq-totals");
    const expectReturn = async (part) => {
      await page.reload();
      await page.waitForFunction(
        (id) => document.activeElement?.id === id,
        part,
      );
      const bounds = await page.locator("#" + part).boundingBox();
      assert.ok(
        bounds.y >= 0 && bounds.y < 135,
        "return to " + part + " at " + bounds.y,
      );
      await check(2);
    };
    await press('[data-iou="B1"]');
    assert.match(await lab.locator(".pq-sample").innerText(), /3\/6 = 0.5/);
    await press('[data-layout="shift"]');
    await press('[data-iou="B2"]');
    await expectReturn("instances-pairs");
    assert.match(await lab.locator(".pq-sample").innerText(), /P2 对 B.*3\/4/);
    assert.match(await totals.innerText(), /P1 = 4，P2 = 8/);
    await press('[data-rna="peak"]');
    await expectReturn("instances-rna");
    assert.match(await totals.innerText(), /P1 = 2，P2 = 10/);
    await press('[data-local="perfect"]');
    await check(4);
    assert.match(await totals.innerText(), /P1 = 9，P2 = 3/);
    await press('[data-local="shift"]');
    await press('[data-pq-answer="lower"]');
    assert.match(await lab.locator(".pq-feedback").innerText(), /再看/);
    await press('[data-pq-answer="same"]');
    await expectReturn("instances-quiz");
    assert.match(await lab.locator(".pq-feedback").innerText(), /判断正确/);
    await press("[data-pq-up]");
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.layout),
      "shift",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      bio ? "bio" : "ai",
      width,
      "32 layouts, IoU, PQ, presets and reload",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
