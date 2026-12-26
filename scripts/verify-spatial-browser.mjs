// Optional. Serve the build and provide Playwright via NODE_PATH if needed.
// node scripts/verify-spatial-browser.mjs http://127.0.0.1:4173/
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 1280]) {
    const phone = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: phone ? 740 : 880 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const at = (selector) => page.locator(selector);
    const press = (selector) =>
      phone ? at(selector).tap() : at(selector).click();
    const visit = (hash) => page.goto(new URL(hash, base).href);
    const fits = async () => {
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      assert.doesNotMatch(
        await at("main").innerText(),
        /NaN|undefined|Infinity/,
      );
    };
    await visit("#/lesson/spatial-assignment");
    await press("#risk-opener");
    await at(".risk-pair").waitFor();
    const values = () => at(".risk-pair strong").allTextContents();
    assert.deepEqual(await values(), ["9.5", "20%"]);
    for (const [threshold, chances, rows] of [
      [12, ["5%", "20%", "25%"], 1],
      [10, ["80%", "80%", "80%"], 2],
      [6, ["100%", "85%", "80%"], 3],
    ]) {
      await page
        .getByRole("button", { name: "≥ " + threshold, exact: true })
        .click();
      assert.equal(await at('.risk-row[data-included="true"]').count(), rows);
      assert.deepEqual(
        await at(".risk-choices span").allTextContents(),
        chances,
      );
      for (const [i, chance] of chances.entries()) {
        await press(`.risk-choices button:nth-child(${i + 1})`);
        assert.deepEqual(await values(), ["9.5", chance]);
      }
      await fits();
    }
    await press(".assignment-risk details:first-of-type summary");
    await page.reload();
    await at(".risk-pair").waitFor();
    assert.match(
      await at(".assignment-risk details[open]").innerText(),
      /p \+ q − t = 0\.8/,
    );
    await press(".risk-page .back-link");
    await press("#risk-opener");
    await at(".risk-pair").waitFor();
    assert.deepEqual(await values(), ["9.5", "80%"]);
    await press(".risk-footer button");
    assert.deepEqual(await values(), ["9.5", "20%"]);
    await visit("#/bio-algorithms?lab=gcn");
    const total = () => at(".bio-gcn-sum tfoot td:last-child").textContent();
    const nodes = ".bio-gcn-node:visible";
    await at(".bio-gcn-sum").waitFor();
    assert.equal(await at(nodes).count(), 6);
    assert.match(await at(".bio-gcn-sum strong").innerText(), /预览/);
    await page.getByText("下一步 →").click();
    await at(nodes).nth(3).press("Enter");
    assert.equal(await total(), "0.333");
    assert.equal(
      await at(".bio-gcn-sum [data-cross=true] td:last-child").textContent(),
      "0.333",
    );
    await at("#experiment-parameters input").first().press("Home");
    assert.equal(await total(), "0.000");
    assert.equal(await at(".bio-gcn-sum [data-cross=true]").count(), 0);
    const expected = ["0.908", "1.150", "0.908", "0.000", "0.000", "0.000"];
    for (const i of [0, 2, 3, 4, 5, 1]) {
      const node = at(nodes).nth(i);
      if (phone) await node.tap();
      else await node.click();
      assert.equal(await total(), expected[i]);
    }
    await press(".bio-gcn-sum summary");
    await fits();
    const full = at(".bio-gcn-full .bio-plot").first();
    if (phone) {
      await press(".bio-gcn-overview button");
      await full.evaluate((n) => (n.scrollLeft = 136));
      await page.waitForFunction(
        () =>
          sessionStorage.getItem("atlas.bio-experiment.v1.gcn.plot-0") ===
          "136",
      );
    }
    const switchLab = (id) =>
      at("#experiment-parameters select").selectOption(id);
    await switchLab("gat");
    await at(".bio-gcn-sum").waitFor({ state: "detached" });
    await switchLab("gcn");
    await at(".bio-gcn-sum").waitFor();
    assert.equal(await total(), "1.150");
    await page.reload();
    assert.equal(await total(), "1.150");
    assert.match(
      await at(".bio-gcn-sum strong").innerText(),
      /Node 1 · Layer 0 → 1/,
    );
    assert.equal(await at(".bio-gcn-sum details[open]").count(), 1);
    if (phone) assert.equal(await full.evaluate((n) => n.scrollLeft), 136);
    await fits();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS · threshold, GCN messages and recovery · ${width}px`);
  }
} finally {
  await browser.close();
}
