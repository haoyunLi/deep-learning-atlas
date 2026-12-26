// Supply the served root as argv[2] and Playwright via NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const height = width === 320 ? 690 : 850;
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
      locale: "zh-CN",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(14000);
    const el = (s) => page.locator(s);
    const open = async (href) => page.goto(new URL(href, root).href);
    const see = async (selector) => {
      await page.waitForFunction((s) => {
        const r = document.querySelector(s)?.getBoundingClientRect();
        return r && r.top >= -2 && r.top < window.innerHeight / 2;
      }, selector);
    };
    await open("#/compare");
    await el(".compare-page").waitFor();
    assert.equal(await el(".compare-favorites[open]").count(), 0);
    assert.equal(await el("#compare-A option").count(), 257);
    assert.ok((await el(".comparison-insight").boundingBox()).y < height);
    const pairs = await el("[data-pair]").evaluateAll((els) =>
      els.map((el) => el.dataset.pair),
    );
    assert.equal(new Set(pairs).size, 29);
    for (const pair of width === 320 ? pairs : [pairs[0]]) {
      await el(".compare-favorites summary").click();
      await el('[data-pair="' + pair + '"]').click();
      assert.equal(
        (await el("#compare-A").inputValue()) +
          "|" +
          (await el("#compare-B").inputValue()),
        pair,
      );
      assert.ok(await el(".comparison-insight").count(), pair + " distinction");
      assert.equal(await el("[data-field]").count(), 10);
      const spill = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(".comparison-table,[role=cell]"),
        ].some((el) => el.scrollWidth > el.clientWidth + 1),
      );
      assert.ok(!spill, pair);
    }
    await page.getByRole("button", { name: "搜索方法 A" }).click();
    await el(".compare-lookup input").fill("期望最大化");
    await el(".compare-lookup input").press("Enter");
    assert.equal(
      await el("#compare-A").inputValue(),
      "expectation-maximization",
    );
    await page.getByRole("button", { name: "搜索方法 B" }).click();
    await el(".compare-lookup input").fill("#47");
    assert.equal(await el("[data-pick]").count(), 1);
    await el("[data-pick]").click();
    await el("#compare-B").selectOption("expectation-maximization");
    await el(".comparison-same").waitFor();
    await el(".compare-favorites summary").click();
    await el('[data-pair="' + pairs[0] + '"]').click();
    await el(".compare-axes button").filter({ hasText: "调参" }).click();
    await page.reload();
    await el("[data-field=settings]").waitFor();
    assert.equal(await el("[data-field]").count(), 3);
    await el("[data-field=settings] .compare-detail").last().click();
    await see("#tuning .lesson-context-back");
    await el("#tuning .lesson-context-back").click();
    await see("[data-field=settings]");
    assert.equal(await el("#compare-B").inputValue(), "bio-gat-attention");
    await el("[data-field=modifications] .compare-detail").first().click();
    await see("#modify .lesson-context-back");
    await page.goBack();
    await see("[data-field=modifications]");
    await el(".comparison-course-links>div a:last-child").first().click();
    await see("#experiment-parameters");
    await el("#experiment-parameters .bio-course-return").first().click();
    await see(".compare-axes");
    assert.equal(
      await el(".compare-axes button[aria-pressed=true]").innerText(),
      "调参",
    );
    await el("#compare-A").selectOption("rnn");
    await el(".comparison-course-links>div a:last-child").first().click();
    await see("#animation .lesson-context-back");
    await el("#animation .lesson-context-back").click();
    await see(".compare-axes");
    await open("#/lesson/gcn?atlas=q%3DGCN%26status%3Dall&section=related");
    await el("#related .compare-related").click();
    await el(".compare-page .utility-heading>a").click();
    await see("#related .lesson-context-back");
    await el("#related .lesson-context-back").click();
    assert.match(page.url(), /q=GCN.*at=gcn/);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      "OK",
      width,
      "comparison, settings, parameter lab, slides, course and search",
    );
  }
} finally {
  await browser.close();
}
