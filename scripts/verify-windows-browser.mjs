// Playwright on NODE_PATH, site root URL as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (q) => p.locator(q).first();
    const go = async (q) => {
      await one(q).waitFor();
      if (width < 500) await one(q).tap();
      else await one(q).press("Enter");
    };
    const slider = one("#lab-cohort-design");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/model-evaluation", root).href);
    await go(next);
    await slider.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /未知/);
    await go(".first-calculation nav button");
    const check = async (horizon, step) => {
      const labels = [15, 45, 100].map((d) => Number(d <= horizon));
      assert.equal(Number(await slider.inputValue()), horizon);
      const info = await p.evaluate(() => {
        const panel = document.querySelector(".cohort-time");
        return {
          read: [...document.querySelectorAll(".lab-computed-readout dd")].map(
            (e) => +e.textContent,
          ),
          markers: [...panel.querySelectorAll("circle")].map((c) =>
            Number(c.getAttribute("fill") !== "white"),
          ),
          active: document.querySelector(".animated-step-jumps [aria-current]")
            ?.textContent,
          width: +panel.querySelector(".cohort-band").getAttribute("width"),
          text: panel.textContent,
          overflow: Math.max(
            panel.scrollWidth - panel.clientWidth,
            document.documentElement.scrollWidth - innerWidth,
          ),
        };
      });
      assert.deepEqual(info.read, labels);
      assert.deepEqual(info.markers, labels);
      assert.ok(Math.abs(info.width - 1.54 * horizon) < 1e-6);
      assert.ok(info.overflow <= 1);
      assert.ok(
        info.text.includes(["历史，未达到", "上传", "B", "按设备分组"][step]),
      );
      if (step === 2 && horizon === 45) assert.match(info.text, /右端点计入/);
    };
    for (let step = 0; step < 4; step++) {
      await go(".animated-step-jumps button:nth-child(" + (step + 1) + ")");
      await slider.press("Home");
      for (let day = 15; day <= 120; day += 15) {
        if (day > 15) await slider.press("ArrowRight");
        await check(day, step);
      }
    }
    await go(".animation-mode-tabs button:last-child");
    await go(".animation-mode-tabs button:first-child");
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      await check(120, 3);
    }
    await go(".walk-reset");
    await check(60, 0);
    await go("#sandbox .sandbox-step-nav button:nth-child(2)");
    assert.match(
      await one("#sandbox .sandbox-explanation").innerText(),
      /可获知日/,
    );
    await go("#sandbox .sandbox-step-nav button:nth-child(3)");
    assert.match(
      await one("#sandbox .sandbox-explanation").innerText(),
      /未知/,
    );
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "t₀+21天" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/data-leakage");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "09→10, 32 window states, endpoints, sandbox, reset, resume, quiz, 11 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
