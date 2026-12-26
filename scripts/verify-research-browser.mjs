// NODE_PATH=<Playwright modules> node scripts/verify-research-browser.mjs <served root>
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: "chrome" });
const root = new URL("#/practice?research=spatial", process.argv[2]).href;
try {
  for (const width of [320, 390, 820, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 870 },
      isMobile: width < 500,
      hasTouch: width < 500,
      locale: "zh-CN",
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(14000);
    const el = (s) => page.locator(s).first();
    const click = (s) => el(s).click();
    async function stage(n) {
      await page.waitForFunction(
        (n) =>
          document.querySelector(".research-stage-count")?.textContent ===
          "Stage " + n + " / 6",
        n,
      );
    }
    async function visible(selector) {
      await el(selector).waitFor();
      await page.waitForFunction((s) => {
        const y = document.querySelector(s)?.getBoundingClientRect().top;
        return y >= 0 && y < innerHeight * 0.65;
      }, selector);
    }
    async function excursion(from, to, back = false) {
      await click(from);
      await el(".lesson-search-return").waitFor({ state: "attached" });
      assert.match(
        await el(".lesson-search-return").textContent(),
        /返回项目路径/,
      );
      if (back) await page.goBack();
      else await click(".lesson-search-return:visible, .back-link:visible");
      await stage(4);
      await visible(to);
    }
    await page.goto(root);
    await click(".research-stage-nav button:nth-child(4)");
    await stage(4);
    await click(".research-motivation summary");
    await click(".project-shortcuts button:nth-child(2)");
    await visible("#project-options");
    await excursion(
      ".research-stage .research-course-links a",
      "#project-stage",
      true,
    );
    assert.ok(await el(".research-motivation").evaluate((e) => e.open));
    await excursion(
      ".research-stage .research-course-links a",
      "#project-stage",
    );
    await excursion("#project-method-1 a", "#project-method-1");
    await excursion("#project-method-3 a", "#project-method-3", true);
    await click(".project-shortcuts button:nth-child(3)");
    await el("#hierarchy-cells").press("End");
    await click(".research-hierarchy .practice-tabs button:nth-child(2)");
    await click(".research-hierarchy .practice-button");
    assert.match(
      await el(".research-split-count").innerText(),
      /40 rows.*2 位/,
    );
    assert.ok((await el(".research-split-count").innerText()).includes("30.0"));
    await click(".research-check label");
    await click(".research-check button");
    await el(".research-check [role=status]").waitFor();
    await excursion(
      ".research-hierarchy .research-course-links a",
      "#project-split",
    );
    await page.reload();
    await stage(4);
    assert.equal(await el("#hierarchy-cells").inputValue(), "20");
    assert.match(await el(".research-calculated").innerText(), /30.0/);
    await el(".research-check [role=status]").waitFor();
    await click(".research-check label:nth-of-type(2)");
    assert.equal(
      await page.locator(".research-check [role=status]").count(),
      0,
    );
    for (const s of [
      ".research-calculated .practice-table",
      ".research-selection .practice-table",
      "html",
    ]) {
      assert.ok(
        await el(s).evaluate(
          (e) => e.clientWidth > 0 && e.scrollWidth <= e.clientWidth + 1,
        ),
        s,
      );
    }
    await click(".research-path-selector button:nth-child(2)");
    await stage(1);
    await click(".research-stage-nav button:nth-child(6)");
    await stage(6);
    await click(".research-path-selector button:nth-child(3)");
    await stage(1);
    await click(".research-path-selector button:first-child");
    await stage(4);
    await click(".project-shortcuts button:first-child");
    await visible("#project-stage");
    await click(".project-shortcuts button:first-child");
    await visible("#project-stage");
    await click(".research-path-selector button:nth-child(2)");
    await stage(6);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "stage, comparison, donor split, retry, reload and three independent paths",
    );
    await page.close();
  }
  const page = await browser.newPage();
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await page.goto(root + "&stage=4&at=stage");
  await page
    .locator(".research-stage .research-course-links a")
    .first()
    .click();
  await page.locator(".detail-main").waitFor();
  await page.goBack();
  await page.locator(".research-stage-count").waitFor();
  assert.match(
    await page.locator(".research-stage-count").innerText(),
    /4 \/ 6/,
  );
  // Ignore invalid input. The in-memory last stage remains usable without
  // storage until a full reload falls back to the default.
  await page.goto(root + "&stage=101&at=bad");
  await page.waitForFunction(
    () =>
      document.querySelector(".research-stage-count")?.textContent ===
      "Stage 4 / 6",
  );
  await page.reload();
  await page.waitForFunction(
    () =>
      document.querySelector(".research-stage-count")?.textContent ===
      "Stage 1 / 6",
  );
  console.log("PASS blocked storage and invalid parameters");
} finally {
  await browser.close();
}
