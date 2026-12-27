// Run with Playwright on NODE_PATH and the served site root as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const entry = new URL(
  "#/lesson/agent-evaluation?section=trials",
  process.argv[2],
);
const ids = "12345";
// Use Pascal's triangle independently of the displayed subset enumeration.
const combinations = [
  [1],
  [1, 1],
  [1, 2, 1],
  [1, 3, 3, 1],
  [1, 4, 6, 4, 1],
  [1, 5, 10, 10, 5, 1],
];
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
    const lab = page.locator("#trials");
    const range = lab.locator("#trials-k");
    const toggle = async (id) => {
      const button = lab.locator('[data-trial="' + id + '"]');
      if (mobile) await button.tap();
      else await button.press("Space");
    };
    const check = async (passes, k) => {
      const note = `${width}px, passes=${passes || "none"}, k=${k}`;
      const state = await lab.evaluate((el) => {
        const read = (attr) => el.querySelector(attr).innerText.trim();
        return {
          k: el.querySelector("#trials-k").valueAsNumber,
          pressed: Array.from(el.querySelectorAll("[data-trial]"), (b) =>
            b.getAttribute("aria-pressed"),
          ),
          subsets: Array.from(el.querySelectorAll("[data-subset]"), (s) => [
            s.dataset.subset,
            s.dataset.hits,
          ]),
          counts: [read('[data-count="any"]'), read('[data-count="all"]')],
          models: [read('[data-model="any"]'), read('[data-model="all"]')],
          fits:
            document.documentElement.scrollWidth <= innerWidth &&
            el.scrollWidth <= el.clientWidth + 1,
        };
      });
      assert.equal(state.k, k, note);
      assert.deepEqual(
        state.pressed,
        [...ids].map((id) => String(passes.includes(id))),
        note,
      );
      assert.ok(state.fits, "overflow at " + note);
      const c = passes.length,
        total = combinations[5][k];
      assert.equal(state.subsets.length, total, note);
      const seen = new Set();
      for (const [group, hits] of state.subsets) {
        assert.match(group, /^[1-5]+$/, note);
        assert.equal(group.length, k, note);
        assert.equal(new Set(group).size, k, note);
        seen.add([...group].sort().join(""));
        const successes = [...group].filter((id) => passes.includes(id));
        assert.equal(hits, String(successes.length), note + " subset " + group);
      }
      assert.equal(seen.size, total, note);
      const any = total - (combinations[5 - c][k] ?? 0);
      const all = combinations[c][k] ?? 0;
      const iid = [1 - (1 - c / 5) ** k, (c / 5) ** k];
      for (const [i, count] of [any, all].entries()) {
        assert.equal(
          state.counts[i].match(/\d+\/\d+/)?.[0],
          count + "/" + total,
          note,
        );
        assert.match(state.models[i], /^\d+(\.\d+)?%$/, note);
        assert.ok(
          Math.abs(parseFloat(state.models[i]) - iid[i] * 100) <= 0.00501,
          note,
        );
      }
    };
    await page.goto(entry.href);
    await range.waitFor();
    await check("123", 2);
    const feedback = lab.locator(".trial-question [role=status]");
    await lab.locator('[data-trials-answer="any"]').press("Enter");
    assert.match(await feedback.innerText(), /再想/);
    await lab.locator('[data-trials-answer="all"]').press("Enter");
    assert.match(await feedback.innerText(), /判断正确/);
    // A nonconsecutive pair catches restoration of only the number of passes.
    await toggle(2);
    await range.press("ArrowRight");
    await check("13", 3);
    await page.reload();
    await range.waitFor();
    await check("13", 3);
    assert.match(await feedback.innerText(), /判断正确/);
    await toggle(1);
    await toggle(3);
    for (let c = 0; c <= 5; c++) {
      if (c) await toggle(c);
      await range.press("Home");
      for (let k = 1; k <= 5; k++) {
        if (k > 1) await range.press("ArrowRight");
        await check(ids.slice(0, c), k);
      }
    }
    await lab.locator("[data-trials-reset]").press("Enter");
    await check("123", 2);
    assert.equal(await feedback.innerText(), "");
    await page.locator(".trial-up").press("Enter");
    assert.ok(
      await page
        .locator('[data-trial="1"]')
        .evaluate(
          (el) =>
            el === document.activeElement &&
            el.getBoundingClientRect().top > 50 &&
            el.getBoundingClientRect().bottom < innerHeight,
        ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "trial subsets, IID model, 30 settings, reload and reset",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
