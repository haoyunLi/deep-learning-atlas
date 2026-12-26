// A round trip keeps its course filter inside the originating tab. Only the
// numeric example and an opaque reference are sent to the other site.
export function roundTrip(site, params) {
  const field = site === "ai" ? "reading" : "q";
  const key = site + ":paper-passage-v1";
  let trip = params.get("pass");
  if (!/^[a-f0-9-]{36}$/.test(trip || "")) trip = "";
  try {
    if (trip && !params.has("from")) {
      const previous = JSON.parse(sessionStorage.getItem(key) || "[]");
      const entry =
        Array.isArray(previous) && previous.find((e) => e?.trip === trip);
      if (
        entry &&
        typeof entry.from === "string" &&
        typeof entry.filter === "string"
      ) {
        params.set("from", entry.from);
        params.set(field, entry.filter);
      }
    }
    if (params.has("from")) {
      if (!trip) trip = crypto.randomUUID();
      const recent = JSON.parse(sessionStorage.getItem(key) || "[]");
      const rest = Array.isArray(recent)
        ? recent.filter((e) => e?.trip !== trip).slice(0, 7)
        : [];
      sessionStorage.setItem(
        key,
        JSON.stringify([
          { trip, from: params.get("from"), filter: params.get(field) || "" },
          ...rest,
        ]),
      );
    }
  } catch {
    /* No storage available. The parameter itself still travels. */
  }
  return trip;
}
// Only the static course catalogue supplies markup. URL and saved state select
// known entries or numbers, never HTML, cross-site destinations or expressions.
export function mountPaperLab(
  root,
  {
    cases,
    pairs,
    sketch,
    current,
    back,
    backText,
    tabs,
    lesson,
    related,
    compare,
    site,
    similarity,
    trip,
  },
) {
  const { id, name, control, check, decision, source } = current;
  const pair = pairs[id];
  const key = site + ":paper-lab-v1:" + id;
  const read = () => {
    try {
      return JSON.parse(sessionStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  };

  const index = (v, n, def = 0) =>
    Number.isInteger(v) && v >= 0 && v < n ? v : def;
  const validValue = (v) =>
    Number.isFinite(v) &&
    v >= control.min &&
    v <= control.max &&
    Math.abs(
      (v - control.min) / control.step -
        Math.round((v - control.min) / control.step),
    ) < 1e-6;
  const validated = (initial) => ({
    value: validValue(initial.value) ? initial.value : control.initial,
    step: index(initial.step, 4),
    answer: index(initial.answer, check.options.length, -1),
    pair: index(initial.pair, 2),
  });
  const state = validated(read());
  const incoming =
    id === "omiclip" && validValue(similarity) && history.state?.paperId !== id;
  if (incoming) state.value = similarity;
  const fmt = (n) => String(Number(n.toFixed(4)));
  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const cite = (p) =>
    `<p class="pl-source"><a href="${escape(p.url)}" target="_blank" rel="noopener noreferrer">${escape(p.title)} ↗</a><span>${escape(p.where)}</span></p>`;
  const href = (url, label, cls = "") =>
    `<a class="${cls}" href="${escape(url)}">${escape(label)}</a>`;
  const one = (s) => root.querySelector(s);
  const all = (s) => Array.from(root.querySelectorAll(s));
  const button = (attr, i, text) =>
    `<button type="button" data-${attr}="${i}">${escape(text)}</button>`;
  const short = {
    c51: "C51",
    contrastive: "Contrastive",
    distillation: "Distillation",
    omiclip: "OmiCLIP",
  };
  const initialPlot = current.run(state.value).plot;
  root.innerHTML = `
    <div class="pl-top">${href(back, backText, "pl-back")}<button data-jump="compare"><span>对照 · </span>${escape(pair.name.split(" · ")[0])}&nbsp;↓</button></div>
    <nav class="pl-tabs" aria-label="论文实验"><strong>论文实验</strong>${cases.map((entry, i) => `<a ${entry.id === id ? 'aria-current="page"' : ""} href="${escape(tabs[i])}">${escape(short[entry.id] || entry.name)}</a>`).join("")}</nav>
    <header class="pl-intro">
      <h1>${escape(current.question)}</h1>
      <p><strong>${escape(name)}</strong> · ${escape(current.year)} <button data-jump="source">原文<span>与证据</span>&nbsp;↓</button></p>
    </header>
    <div class="pl-desk" data-section="work" tabindex="-1">
      <div class="pl-study">
        <p class="pl-input"><b>教学假设</b>　${escape(current.input)}</p>
        <div class="pl-sketch"></div>
        <div class="pl-control">
          <label for="pl-slider">${escape(control.label)} <output for="pl-slider"></output></label>
          <div class="pl-range"><span>${control.min}</span><input type="range" id="pl-slider" autocomplete="off" min="${control.min}" max="${control.max}" step="${control.step}" aria-describedby="pl-hint"><span>${control.max}</span></div>
          <div class="pl-buttons">${current.presets.map((p, i) => button("preset", i, p.label)).join("")}<button data-reset>重置参数</button></div>
          <dl class="pl-metrics"></dl>
          <p class="pl-headline" role="status"></p>
          <p id="pl-hint">${escape(control.hint)}</p>
        </div>
      </div>
      <div class="pl-results">
        <figure>
          <figcaption>${escape(initialPlot.title)}<small>0 – ${initialPlot.max} ${escape(initialPlot.unit)}</small></figcaption>
          <div class="pl-legend"><span></span><span></span></div>
          ${initialPlot.rows.map((row) => `<div class="pl-row"><b>${escape(row.label)}</b>${[0, 1].map(() => '<div class="pl-track"><i></i></div><span></span>').join("")}</div>`).join("")}
        </figure>
        <section class="pl-steps" aria-label="逐步计算">
          <div class="pl-stepbar"><b>逐步计算</b>${[1, 2, 3, 4].map((n) => button("step", n - 1, n)).join("")}<button data-next>下一步</button></div>
          <div class="pl-step" aria-live="polite" aria-atomic="true"><h2></h2><p class="pl-body"></p><p class="pl-math"></p></div>
        </section>
        <p class="pl-explain"></p>${id === "omiclip" ? href(related.url, related.label, "pl-transfer") : ""}
        <button class="pl-up" data-jump="parameter">↑ 回到参数</button>
      </div>
    </div>
    <section class="pl-reading" data-section="source" tabindex="-1">
      <div>
        <h2>回到原文</h2>${cite(source)}
        <p>${escape(source.finding)}</p>
        <p class="pl-note">页面中的数字和图形用于手算演示。论文的实验条件与结果请对照原文。</p>
        ${href(lesson(current), "读相关课程 →")}
      </div>
      <dl class="pl-decision">${[
        ["use", "什么时候用"],
        ["tune", "怎么调"],
        ["failure", "先查什么"],
      ]
        .map(
          ([k, label]) =>
            `<div><dt>${label}</dt><dd>${escape(decision[k])}</dd></div>`,
        )
        .join("")}</dl>
    </section>
    <section class="pl-reading" data-section="compare" tabindex="-1">
      <div>
        <h2>对照阅读 · ${escape(pair.name)}</h2>
        <p>${escape(pair.contrast)}</p>${cite(pair)}
        ${href(lesson(pair), "读对照课程 →")}
      </div>
      <div class="pl-compare">
        <p><b>换个条件</b>　${escape(pair.prompt)}</p>
        <div class="pl-buttons">${pair.options.map((o, i) => button("option", i, o.label)).join("")}</div>
        <div role="status"><p class="pl-math"></p><p class="pl-why"></p></div>
        <button data-jump="work">↑ 回到 ${escape(name)} 实验</button>
      </div>
    </section>
    <section class="pl-reading" data-section="check" tabindex="-1">
      <div><h2>检验理解</h2><p>${escape(check.prompt)}</p></div>
      <div class="pl-quiz">${check.options.map((o, i) => button("answer", i, o)).join("")}
        <div role="status"><p class="pl-feedback"></p></div><button data-clear>重新作答</button>
      </div>
    </section>
    <div class="pl-bottom">${href(back, backText, "pl-back")}${href(related.url, related.label)}</div>
  `;
  const range = one("#pl-slider");
  const save = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* still usable in private mode */
    }
  };
  function pressed(selector, selected) {
    all(selector).forEach((el, i) =>
      el.setAttribute("aria-pressed", String(i === selected)),
    );
  }
  function render() {
    const { value, step } = state;
    if (id === "omiclip") {
      all(".pl-transfer,.pl-bottom a:last-child").forEach(
        (a) =>
          (a.href =
            related.url +
            "&similarity=" +
            Math.round(value * 100) +
            (trip ? "&pass=" + trip : "")),
      );
      const transfer = one(".pl-transfer");
      transfer.textContent = "带入 " + value.toFixed(2) + " · " + related.label;
    }
    const data = current.run(value);
    const item = data.steps[step];
    range.value = String(value);
    const reading =
      (id === "omiclip" || id === "contrastive"
        ? value.toFixed(2)
        : fmt(value)) + (control.unit || "");
    range.setAttribute("aria-valuetext", reading);
    one("output").textContent = reading;
    one(".pl-sketch").innerHTML = sketch(id, value, step);
    pressed(
      "[data-preset]",
      current.presets.findIndex((p) => p.value === value),
    );
    one(".pl-metrics").innerHTML = data.metrics
      .map(
        (m) =>
          `<div><dt>${escape(m.label)}</dt><dd>${escape(m.value)}</dd></div>`,
      )
      .join("");
    one(".pl-headline").textContent = data.headline;
    one(".pl-explain").textContent = data.explain;
    const { plot } = data;
    all(".pl-legend span").forEach(
      (el, i) => (el.textContent = plot.legend[i]),
    );
    all(".pl-row").forEach((el, i) => {
      el.classList.toggle("pl-current", item.row === i);
      const row = plot.rows[i];
      for (const [j, n] of [row.a, row.b].entries()) {
        el.querySelectorAll("i")[j].style.width = (n / plot.max) * 100 + "%";
        const unit = plot.unit === "%" ? "%" : "";
        const label = el.querySelectorAll(":scope > span")[j];
        label.innerHTML =
          '<span class="pl-sr">' +
          escape(plot.legend[j]) +
          " </span>" +
          (unit === "%" ? String(Number(n.toFixed(2))) : fmt(n)) +
          unit;
      }
    });
    pressed("[data-step]", step);
    all("[data-step]").forEach((el, i) =>
      el.setAttribute(
        "aria-label",
        "第 " + (i + 1) + " 步 · " + data.steps[i].title,
      ),
    );
    one("[data-next]").textContent = step === 3 ? "从头算" : "下一步";
    one(".pl-step h2").textContent = step + 1 + " / 4　" + item.title;
    one(".pl-body").textContent = item.body;
    one(".pl-step .pl-math").textContent = item.math;
  }
  function showPair() {
    pressed("[data-option]", state.pair);
    const option = pair.options[state.pair];
    one(".pl-compare .pl-math").textContent = option.math;
    one(".pl-why").textContent = option.why;
  }
  function grade() {
    const answer = state.answer;
    pressed("[data-answer]", answer);
    const feedback = one(".pl-feedback");
    feedback.hidden = answer === -1;
    one("[data-clear]").hidden = answer === -1;
    if (answer !== -1) {
      feedback.textContent =
        (answer === check.correct
          ? "答对了。"
          : "再想一步。正确选项是「" + check.options[check.correct] + "」。") +
        check.why;
    }
  }
  function jump(part) {
    const target =
      part === "parameter" ? range : one('[data-section="' + part + '"]');
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: part === "parameter" ? "center" : "start",
      behavior: "instant",
    });
  }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  range.addEventListener(
    "input",
    () => {
      state.value = range.valueAsNumber;
      render();
      save();
    },
    options,
  );
  root.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      const action = button.dataset;
      if ("jump" in action) return jump(action.jump);
      if ("option" in action) {
        state.pair = Number(action.option);
        showPair();
      } else if ("answer" in action || "clear" in action) {
        state.answer = "clear" in action ? -1 : Number(action.answer);
        grade();
        if ("clear" in action)
          one("[data-answer]").focus({ preventScroll: true });
      } else {
        if ("step" in action) state.step = Number(action.step);
        if ("next" in action) state.step = (state.step + 1) % 4;
        if ("reset" in action) state.value = control.initial;
        if ("preset" in action)
          state.value = current.presets[Number(action.preset)].value;
        render();
      }
      save();
    },
    options,
  );
  // Record this history entry only. A fresh link to a paper starts at its
  // question, even when the numbers and the last calculation were saved.
  const address = location.href;
  let pending;
  function remember() {
    if (location.href !== address || !root.isConnected) return;
    try {
      history.replaceState(
        { ...history.state, paperY: window.scrollY, paperId: id },
        "",
      );
    } catch {}
  }
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(pending);
      pending = setTimeout(remember, 180);
    },
    options,
  );
  window.addEventListener("pagehide", remember, options);
  root.addEventListener(
    "click",
    (event) => {
      if (event.target.closest("a")) remember();
    },
    options,
  );
  function paint() {
    render();
    showPair();
    grade();
  }
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) {
        const recent = read();
        if (validValue(recent.value)) Object.assign(state, validated(recent));
        paint();
      }
      requestAnimationFrame(() => {
        if (root.isConnected) range.value = String(state.value);
      });
    },
    options,
  );
  paint();
  const y = history.state?.paperId === id ? history.state?.paperY : undefined;
  if (Number.isFinite(y)) window.scrollTo({ top: y, behavior: "instant" });
  else if (compare) jump("compare");
  else window.scrollTo({ top: 0, behavior: "instant" });
  if (incoming) {
    save();
    remember();
  }
  return () => {
    clearTimeout(pending);
    controller.abort();
  };
}
