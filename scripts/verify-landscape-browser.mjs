// Optional. Serve a build, then run node scripts/verify-landscape-browser.mjs http://127.0.0.1:4173/
// Playwright may be provided via NODE_PATH. Each size uses a fresh browser profile.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const home = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 640 : 844 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const at = (selector) => page.locator(selector);
    const list = at(".ai-journeys");
    const expanded = () =>
      at(".ai-journeys details[open]").evaluateAll((rows) =>
        rows.map((n) => n.id),
      );
    const visit = async (row, mark = false) => {
      await row.evaluate((n) =>
        n.scrollIntoView({ behavior: "instant", block: "center" }),
      );
      await row.click({ trial: true });
      const before = (await row.boundingBox()).y;
      const open = await expanded();
      const from = page.url();
      await row.click();
      await at(".detail-main h1").waitFor();
      if (mark) await at(".detail-main .mark-button").click();
      await page.goBack();
      await row.waitFor();
      assert.equal(page.url(), from);
      assert.deepEqual(await expanded(), open);
      assert(await row.evaluate((n) => document.activeElement === n));
      await page.waitForFunction(
        (y) =>
          Math.abs(document.activeElement.getBoundingClientRect().top - y) < 2,
        before,
      );
      if (mark) assert.match(await row.locator("..").innerText(), /已学/);
    };
    await page.goto(home.href);
    await at('.finder-routes a[href="#/landscape"]').click();
    await list.waitFor();
    await at("#journey-research summary").click();
    const research = at("#journey-research .ai-course-list a").nth(3);
    await visit(research, true);
    const start = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, -320);
    await page.waitForFunction((y) => scrollY < y - 200, start);
    const moved = await page.evaluate(() => scrollY);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => scrollY), moved);

    // Both the default and CV journeys link to this exact lesson.
    await at("#journey-cv summary").click();
    const camera = at('#journey-cv a[href*="camera-image-formation"]');
    await visit(camera);
    await camera.press("Enter");
    await at('.detail-main a[href="#/landscape?journey=cv"]').click();
    await at("#journey-cv[open]").waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector("#journey-cv").getBoundingClientRect().top < 160,
    );
    assert.deepEqual(await expanded(), ["journey-cv"]);
    await visit(at("#journey-cv .ai-course-list a").last());
    await at('.ai-area-nav a[href*="area=vision"]').click();
    await at('.ai-area-nav a[aria-current][href*="area=vision"]').waitFor();
    await visit(at("#area-selection .ai-course-list a").nth(1));
    await at('.ai-task-nav a[href*="task=tracking"]').click();
    await at('.ai-task-nav a[aria-current][href*="task=tracking"]').waitFor();
    await visit(at(".ai-task-section .ai-course-list a").first());
    assert.deepEqual(errors, []);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await page.close();
    console.log("PASS: landscape navigation at", width);
  }
} finally {
  await browser.close();
}
