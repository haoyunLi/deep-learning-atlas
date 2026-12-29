// Run against the served production build. Playwright can be supplied on NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const home = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const height = width === 320 ? 690 : 875;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
      locale: "zh-CN",
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(10000);
    const one = (s) => p.locator(s).first(),
      click = (s) => one(s).click();
    const field = one(".lesson-finder input");
    const checkFit = async () => {
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    };
    const onscreen = async (selector) => {
      await p.waitForFunction((s) => {
        const n = document.querySelector(s);
        if (!n) return false;
        const r = n.getBoundingClientRect();
        return r.top >= 44 && r.bottom < window.innerHeight;
      }, selector);
    };
    await p.goto(home.href);
    await field.waitFor();
    for (const [query, id] of [
      ["#47", "spatial-assignment"],
      ["第 47 课", "spatial-assignment"],
      ["负二项", "count-likelihoods"],
      ["NB 分布", "count-likelihoods"],
      ["LR", "learning-rate-schedules"],
      ["LR 细胞", "ligand-receptor-inference"],
      ["agent tool", "tool-calling-contracts"],
      ["梯度爆炸", "gradient-clipping"],
      ["损失缩放", "mixed-precision"],
      ["GradScaler", "mixed-precision"],
      ["autocast", "mixed-precision"],
      ["下溢", "mixed-precision"],
      ["PPL", "language-model-evaluation"],
      ["困惑度", "language-model-evaluation"],
      ["Teacher Forcing", "language-model-evaluation"],
      ["ignore_index", "language-model-evaluation"],
      ["软目标", "distillation-pruning"],
      ["结构化剪枝", "distillation-pruning"],
      ["反量化", "quantization"],
      ["INT4", "quantization"],
      ["量化感知训练", "quantization"],
      ["Zero-point", "quantization"],
      ["共形预测", "conformal-selective-prediction"],
      ["保形预测", "conformal-selective-prediction"],
      ["Nonconformity", "conformal-selective-prediction"],
      ["边际覆盖率", "conformal-selective-prediction"],
      ["深度集成", "deep-ensembles"],
      ["模型分歧", "deep-ensembles"],
      ["Predictive Entropy", "deep-ensembles"],
      ["互信息", "deep-ensembles"],
      ["clip_grad_norm_", "gradient-clipping"],
      ["clip_grad_value_", "gradient-clipping"],
      ["max_norm", "gradient-clipping"],
      ["逐元素裁剪", "gradient-clipping"],
      ["全局范数裁剪", "gradient-clipping"],
      ["RAG 评估", "retrieval-augmented-generation"],
      ["GAT", "gat"],
    ]) {
      await field.fill(query);
      await one(".finder-match a").waitFor();
      assert.ok(
        (await one(".finder-match a").getAttribute("href")).includes(
          "/" + id + "?",
        ),
        query,
      );
      await checkFit();
    }
    await field.fill("Bin2cell");
    assert.match(
      await one(".finder-bio").getAttribute("href"),
      /paper-lab\.html\?case=enact&part=compare$/,
    );
    await field.fill("no-course-3zzzzz");
    assert.equal(await p.locator(".finder-match").count(), 0);
    await field.fill("");
    await click(".lesson-finder button[type=submit]");
    const list = p.locator(".lesson-row-main");
    await p.waitForFunction(() => location.hash === "#/atlas");
    assert.equal(await list.count(), 257);
    await list.nth(173).click();
    await click(".detail-layout :is(.back-link,.lesson-search-return):visible");
    await onscreen(".lesson-row[data-resumed]");
    assert.equal(
      await one(".lesson-row[data-resumed] .lesson-no").innerText(),
      "174",
    );
    await click(".results-count button");
    await onscreen(".search-field input");
    await one(".sort-select select").selectOption("az");
    await one(".search-status-select select").selectOption("todo");
    await one(".search-field input").fill("RL");
    await list.nth(3).click();
    const href = p.url();
    await p.goBack();
    await onscreen(".lesson-row[data-resumed]");
    const verify = async () => {
      assert.equal(await one(".search-field input").inputValue(), "RL");
      assert.equal(await one(".sort-select select").inputValue(), "az");
      assert.equal(
        await one(".search-status-select select").inputValue(),
        "todo",
      );
      assert.equal(
        await one(".lesson-row[data-resumed] a").evaluate((a) => a.href),
        href,
      );
      await checkFit();
    };
    await verify();
    await p.reload();
    await onscreen(".lesson-row[data-resumed]");
    await verify();
    await p.goto(new URL("#/papers?case=contrastive", home).href);
    await click('[data-preset="1"]');
    await click('[data-step="2"]');
    await click(".pl-back");
    await click('.finder-routes a[href*="part=resume"]');
    await onscreen("#pl-slider");
    assert.equal(await one("#pl-slider").inputValue(), "0.05");
    assert.equal(
      await one('[data-step="2"]').getAttribute("aria-pressed"),
      "true",
    );
    await checkFit();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "search terms, filters, task and result anchors, lesson 174 and paper return",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
