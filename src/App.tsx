import {
  rememberReading,
  tabLesson,
  resumeReading,
  readingSection,
} from "./lib/readingPosition";
import { alignLessonAnchor } from "./lib/lessonAnchor";
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { categories, lessons, type Lesson } from "./data/lessons";
import { conceptPaths } from "./data/conceptPaths";
import { lessonHref, resolveLessonNavigation } from "./lib/learningNavigation";
import { researchLinksForLesson } from "./data/researchPaths";
import AnimationDirectory from "./components/AnimationDirectory";
import LessonFinder from "./components/LessonFinder";
import AIScopeDiagram from "./components/AIScopeDiagram";
import OrderFeedback from "./components/OrderFeedback";
import CalibrationGroups from "./components/CalibrationGroups";
import FocalWeights from "./components/FocalWeights";
import "./components/ai-landscape.css";
import {
  animationCatalog,
  handCalculationLessonIds,
} from "./data/animationCatalog";
import { completeLabCatalog } from "./data/completeLabCatalog";
import RouteErrorBoundary from "./components/RouteErrorBoundary";
const PaperLab = lazy(() => import("./components/PaperLab"));
const AssignmentRisk = lazy(() => import("./components/AssignmentRisk"));
const MixExperiment = lazy(() => import("./components/MixExperiment"));
const LessonInteractive = lazy(() => import("./components/LessonInteractive"));
import { useStudyState, toggleCompleted, visitLesson } from "./lib/studyState";
import { lessonSearchRank, matchesLesson } from "./lib/search";
import {
  atlasQuery,
  hashParts,
  replaceHash,
  exampleLessonReturn,
  resultLink,
} from "./lib/routing";
import "./study.css";
import "./practice.css";
import "./animation.css";
import "./research.css";
const Transfer = lazy(() => import("./components/Transfer"));
const StudyReview = lazy(() => import("./components/StudyReview"));
const GlossaryPage = lazy(() => import("./components/GlossaryPage"));
const Compare = lazy(() => import("./components/Compare"));
const ModelGuide = lazy(() => import("./components/ModelGuide"));
const PracticeHub = lazy(() => import("./components/PracticeHub"));
const StudioPage = lazy(() => import("./components/studio/StudioPage"));
const BioAlgorithmLab = lazy(() => import("./components/BioAlgorithmLab"));
const BioLessonFigure = lazy(() => import("./components/BioLessonFigure"));
const AIDepthLab = lazy(() => import("./components/AIDepthLab"));
const AILandscape = lazy(() => import("./components/AILandscape"));
const AIBreadthLab = lazy(() => import("./components/AIBreadthLab"));
const BreadthLessonFigure = lazy(
  () => import("./components/BreadthLessonFigure"),
);

const repoUrl = "https://github.com/haoyunLi/deep-learning-atlas";
const codeLabLessonIds = new Set([
  "attention",
  "cnn",
  "rnn",
  "unet",
  "gnn",
  "meta-learning-maml",
]);
function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19 19 5M8 5h11v11" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <a className="brand" href="#/" onClick={onClick}>
      <strong>深度学习图谱</strong>
      <span className="brand-divider" />
      <span>Deep Learning Atlas</span>
    </a>
  );
}

function Header({ route }: { route: string }) {
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
    setMoreOpen(false);
  }, [route]);
  const links = [
    { href: "#/landscape", label: "AI 全景" },
    { href: "#/studio", label: "学习工作台" },
    { href: "#/animations", label: "动效实验室" },
    { href: "#/practice", label: "实践工坊" },
    { href: "#/concepts", label: "关键概念" },
    { href: "#/atlas", label: "算法图谱" },
    { href: "#/papers", label: "论文实验" },
    { href: "#/compare", label: "对比" },
    { href: "#/guide", label: "怎么选" },
    { href: "#/glossary", label: "术语" },
  ];
  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (open)
            event.currentTarget
              .querySelector<HTMLButtonElement>(".mobile-menu")
              ?.focus();
          else if (moreOpen)
            event.currentTarget
              .querySelector<HTMLElement>(".nav-more > summary")
              ?.focus();
          setOpen(false);
          setMoreOpen(false);
        }
      }}
    >
      <div className="header-inner">
        <Logo
          onClick={() => {
            setOpen(false);
            setMoreOpen(false);
          }}
        />
        <button
          className="mobile-menu"
          aria-label="切换导航"
          aria-expanded={open}
          aria-controls="site-navigation"
          onClick={() => setOpen(!open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav
          id="site-navigation"
          className={open ? "nav open" : "nav"}
          aria-label="主导航"
        >
          {links.slice(0, 4).map((link) => (
            <a
              key={link.href}
              className={
                route === link.href.slice(1) ||
                (link.href === "#/studio" && route.startsWith("/studio/")) ||
                (link.href === "#/concepts" && route.startsWith("/concepts/"))
                  ? "active"
                  : ""
              }
              href={link.href}
              aria-current={route === link.href.slice(1) ? "page" : undefined}
              onClick={() => {
                setOpen(false);
                setMoreOpen(false);
              }}
            >
              {link.label}
            </a>
          ))}
          <details
            className="nav-more"
            open={moreOpen}
            onToggle={(event) => setMoreOpen(event.currentTarget.open)}
          >
            <summary
              className={
                links
                  .slice(4)
                  .some((link) => route.startsWith(link.href.slice(1)))
                  ? "active"
                  : ""
              }
            >
              更多
            </summary>
            <div className="nav-more-links">
              {links.slice(4).map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={
                    route === link.href.slice(1) ? "page" : undefined
                  }
                  onClick={() => {
                    setOpen(false);
                    setMoreOpen(false);
                  }}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </details>
          <a
            className="nav-github"
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              setOpen(false);
              setMoreOpen(false);
            }}
          >
            GitHub <ArrowIcon diagonal />
          </a>
        </nav>
      </div>
    </header>
  );
}

function atlasSort(value: string | null) {
  return value === "az" || value === "route" ? value : "auto";
}

function Home({
  initialSection,
  routeQuery = "",
}: {
  initialSection?: "path" | "atlas";
  routeQuery?: string;
}) {
  const params = new URLSearchParams(routeQuery);
  const [query, setQuery] = useState(params.get("q") || "");
  const [category, setCategory] = useState(params.get("category") || "all");
  const [sort, setSort] = useState(atlasSort(params.get("sort")));
  const [status, setStatus] = useState(params.get("status") || "all");
  const [filtersOpen, setFiltersOpen] = useState(
    () => window.history.state?.atlasOpen === true,
  );
  const [resumeRow, setResumeRow] = useState<string | null>(null);
  const editing = useRef(false);
  const study = useStudyState();
  const completed = study.completed;
  const bookmark = tabLesson();
  const last =
    lessons.find((lesson) => lesson.id === bookmark) ??
    lessons.find((lesson) => lesson.id === study.lastLesson);
  useEffect(() => {
    const next = new URLSearchParams(routeQuery);
    setQuery(next.get("q") || "");
    setCategory(
      categories.some((c) => c.id === next.get("category"))
        ? next.get("category")!
        : "all",
    );
    setSort(atlasSort(next.get("sort")));
    setStatus(
      ["done", "todo"].includes(next.get("status") || "")
        ? next.get("status")!
        : "all",
    );
  }, [routeQuery]);
  function filterChange(
    patch: Partial<{
      q: string;
      category: string;
      sort: string;
      status: string;
    }>,
  ) {
    const next = { q: query, category, sort, status, ...patch };
    setResumeRow(null);
    editing.current = true;
    setQuery(next.q);
    setCategory(next.category);
    setSort(atlasSort(next.sort));
    setStatus(next.status);
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next))
      if (value && value !== "all" && !(key === "sort" && value === "auto"))
        params.set(key, value);
    replaceHash("/atlas", params);
  }
  const searchContext = atlasQuery(
    new URLSearchParams({
      q: query,
      category: category === "all" ? "" : category,
      sort: sort === "auto" ? "" : sort,
      status: status === "all" ? "" : status,
    }),
  );
  const filtered = useMemo(
    () =>
      lessons
        .filter((lesson) => {
          const matchesCategory =
            category === "all" || lesson.category === category;
          return (
            matchesCategory &&
            matchesLesson(lesson, query) &&
            (status === "all" ||
              (status === "done"
                ? completed.includes(lesson.id)
                : !completed.includes(lesson.id)))
          );
        })
        .map((lesson) => ({
          lesson,
          rank: sort === "auto" ? lessonSearchRank(lesson, query) : 0,
        }))
        .sort((a, b) =>
          sort === "az"
            ? a.lesson.englishTitle.localeCompare(b.lesson.englishTitle)
            : b.rank - a.rank,
        )
        .map(({ lesson }) => lesson),
    [query, category, sort, status, completed],
  );

  const requestedRow = params.get("at");
  useLayoutEffect(() => {
    if (!initialSection) return;
    if (editing.current && !requestedRow && initialSection === "atlas") {
      editing.current = false;
      return;
    }
    editing.current = false;
    const at = initialSection === "atlas" ? requestedRow : null;
    const target = at && document.getElementById("atlas-row-" + at);
    if (target) {
      setResumeRow(at);
      target.scrollIntoView({ behavior: "instant", block: "center" });
      target.querySelector("a")?.focus({ preventScroll: true });
    } else {
      setResumeRow(null);
      document
        .getElementById(initialSection)
        ?.scrollIntoView({ behavior: "instant" });
    }
  }, [initialSection, requestedRow]);

  return (
    <main>
      <section className="hero page-gutter">
        <div className="hero-copy">
          <h1>
            AI 怎样从数据中
            <br />
            学会预测？
          </h1>
          <p className="hero-en">AI · ML · Computer Vision · Agents</p>
          <p className="hero-description">
            先算一次预测，看看它错了多少，再学着调整模型。也可以按主题查找机器学习、视觉、语言和
            Agent 课程。
          </p>
          <LessonFinder lastId={last?.id} />
        </div>
        <AIScopeDiagram />
      </section>

      <section className="study-summary" aria-label="我的学习进度">
        <div>
          <strong>
            已标记 {completed.length} / {lessons.length} 节课程
          </strong>
          <p>
            {study.storageUnavailable
              ? "浏览器暂时无法保存，记录仅在本次打开期间有效。"
              : "阅读和答题分别记录，保存在当前浏览器。"}
          </p>
        </div>
        <div className="study-summary-links">
          {last && <a href={resumeReading(last.id)}>继续：{last.title} →</a>}
          <a href="#/transfer">变式混练 →</a>
          <a href="#/review">学习记录与错题复习 →</a>
        </div>
      </section>
      <section
        className="learning-studio-promo page-gutter"
        aria-labelledby="studio-promo-title"
      >
        <div>
          <span>Learning Studio · 学习工作台</span>
          <h2 id="studio-promo-title">从理解算法，到实现与诊断</h2>
          <p>
            学习前诊断与掌握度地图 · 三层代码实验 · 五类 Tensor Shape Debugger ·
            同切分算法竞技场 · 八个端到端项目
          </p>
        </div>
        <nav aria-label="学习工作台快捷入口">
          <a href="#/studio">打开工作台 →</a>
          <a href="#/studio/code">Code Lab</a>
          <a href="#/studio/shapes">Shape Debugger</a>
          <a href="#/studio/arena">Algorithm Arena</a>
        </nav>
      </section>
      <section className="route-section page-gutter" id="path">
        <div className="section-intro">
          <h2>按领域浏览</h2>
          <p>
            选一个领域筛选课程。想从头学，可以从
            <a className="text-link" href="#/lesson/neural-networks">
              第 1 课
            </a>
            开始，也可以沿 AI 全景或关键概念中的路径学习。
          </p>
        </div>
        <div className="route-grid">
          {categories.map((item, index) => (
            <button
              className="route-item"
              key={item.id}
              onClick={() => {
                filterChange({ category: item.id });
                document
                  .getElementById("atlas")
                  ?.scrollIntoView({ behavior: scrollBehavior() });
              }}
            >
              <div className="route-line">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <i />
              </div>
              <strong>{item.label}</strong>
              <em>{item.englishLabel}</em>
              <small>{item.description}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="concept-preview page-gutter">
        <div>
          <span className="concept-kicker">Key ideas · 概念之间的联系</span>
          <h2>把容易混淆的概念，接成一条线</h2>
          <p>
            两种 head 的含义、zero-shot 到 few-shot、prompt
            中的示例与参数微调、cohort
            到外部验证：先看区别，再沿着实际任务学会使用。
          </p>
        </div>
        <a href="#/concepts">
          探索关键概念路径 <ArrowIcon />
        </a>
      </section>

      <section
        className="animation-promo page-gutter"
        aria-labelledby="animation-promo-title"
      >
        <div className="animation-promo-heading">
          <h2 id="animation-promo-title">跟着动效，看懂算法的每一步</h2>
          <a className="animation-all-link" href="#/animations">
            {lessons.length} 节课程 · {Object.keys(completeLabCatalog).length}{" "}
            个四步推演 · {Object.keys(animationCatalog).length}{" "}
            个课内参数实验　浏览全部 →
          </a>
        </div>
        <div className="animation-promo-grid">
          {[
            {
              id: "attention",
              number: "01 / ATTENTION",
              title: "注意力如何汇总信息",
              description: "从 Q/K/V、mask、softmax 到加权求和",
            },
            {
              id: "diffusion",
              number: "02 / DIFFUSION",
              title: "扩散如何从噪声生成",
              description: "从训练时加噪到生成时多步去噪",
            },
            {
              id: "ppo",
              number: "03 / PPO",
              title: "PPO 如何控制更新",
              description: "跟着概率比理解 clipped surrogate",
            },
          ].map((item) => (
            <a key={item.id} href={`#/lesson/${item.id}`}>
              <span>{item.number}</span>
              <strong>{item.title}</strong>
              <small>{item.description}</small>
              <ArrowIcon diagonal />
            </a>
          ))}
        </div>
      </section>

      <div className="page-gutter">
        <div className="practice-promo">
          <div>
            <strong>从 AI 全景，走到手算与实践</strong>
            <p>
              六个逐步计算沙盘 · 每课两题 · 可复现选型案例 · 训练诊断树 · LM
              显存计算器
            </p>
          </div>
          <a href="#/landscape">AI / ML / CV / Agent 全景 →</a>
          <a href="#/ai-labs?lab=tree">跨领域算法实验 →</a>
          <a href="#/practice?research=spatial">Spatial / Age 科研实践 →</a>
          <a href="#/bio-algorithms?lab=em">
            Single-cell / Spatial：EM、RL、GNN 数值实验 →
          </a>
          <a href="#/practice?lab=bayes">机制推演：改参数、读图与检验证据 →</a>
        </div>
      </div>
      <section className="atlas-section page-gutter" id="atlas">
        <div className="atlas-heading">
          <div className="section-intro">
            <h2>选择你要理解的主题</h2>
            <p>Find algorithms and key ideas</p>
          </div>
          <div className="atlas-tools">
            <label className="search-field">
              <SearchIcon />
              <input
                type="search"
                value={query}
                onChange={(e) => filterChange({ q: e.target.value })}
                placeholder="搜算法或概念，如 BERT、EM"
                aria-label="搜索算法或概念"
              />
            </label>
            <button
              type="button"
              className="atlas-filter-toggle"
              aria-expanded={filtersOpen}
              aria-controls="atlas-filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <span>{filtersOpen ? "收起筛选" : "筛选"}</span>
              <span>
                {categories.find((item) => item.id === category)?.label ??
                  "全部分类"}
                {status !== "all"
                  ? ` · ${status === "done" ? "已学" : "尚未标记"}`
                  : ""}
              </span>
            </button>
            <div
              id="atlas-filters"
              className="atlas-filters"
              data-open={filtersOpen}
            >
              <div className="filter-row">
                <div className="filters">
                  <button
                    className={category === "all" ? "selected" : ""}
                    aria-pressed={category === "all"}
                    onClick={() => filterChange({ category: "all" })}
                  >
                    全部
                  </button>
                  {categories.map((item) => (
                    <button
                      key={item.id}
                      className={category === item.id ? "selected" : ""}
                      aria-pressed={category === item.id}
                      onClick={() => filterChange({ category: item.id })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <label className="sort-select">
                  排序{" "}
                  <select
                    aria-label="排序"
                    value={sort}
                    onChange={(e) => filterChange({ sort: e.target.value })}
                  >
                    <option value="auto">
                      {query.trim() ? "相关度" : "默认顺序"}
                    </option>
                    <option value="route">学习路径</option>
                    <option value="az">A–Z</option>
                  </select>
                </label>
              </div>
              <div className="filter-row">
                <label className="search-status-select">
                  学习状态
                  <select
                    value={status}
                    onChange={(e) => filterChange({ status: e.target.value })}
                  >
                    <option value="all">全部进度</option>
                    <option value="todo">尚未标记</option>
                    <option value="done">已学课程</option>
                  </select>
                </label>
                {(query ||
                  category !== "all" ||
                  status !== "all" ||
                  sort !== "auto") && (
                  <button
                    className="search-reset"
                    onClick={() =>
                      filterChange({
                        q: "",
                        category: "all",
                        status: "all",
                        sort: "auto",
                      })
                    }
                  >
                    清除搜索与筛选
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="results-count">
          <span aria-live="polite">
            {filtered.length} 个主题 · 已学完 {completed.length}/
            {lessons.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setFiltersOpen(true);
              const search = document.querySelector<HTMLInputElement>(
                "#atlas .search-field input",
              );
              search?.focus({ preventScroll: true });
              search?.scrollIntoView({ block: "start", behavior: "instant" });
            }}
          >
            搜索与筛选 ↑
          </button>
        </div>
        <div className="lesson-list">
          {filtered.length ? (
            filtered.map((lesson, i) => (
              <div
                className="lesson-row"
                id={"atlas-row-" + lesson.id}
                data-resumed={resumeRow === lesson.id || undefined}
                key={lesson.id}
              >
                <a
                  className="lesson-row-main"
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    const context = new URLSearchParams(searchContext);
                    context.set("at", lesson.id);
                    window.history.replaceState(
                      { ...window.history.state, atlasOpen: filtersOpen },
                      "",
                      "#/atlas?" + context,
                    );
                  }}
                  href={`#/lesson/${lesson.id}?${new URLSearchParams({ atlas: searchContext })}`}
                >
                  <span className="lesson-no">
                    {String(lessons.indexOf(lesson) + 1).padStart(2, "0")}
                  </span>
                  <span className="lesson-title">
                    <strong>{lesson.title}</strong>
                    <em>{lesson.englishTitle}</em>
                  </span>
                  <span className="lesson-summary">{lesson.summary}</span>
                  <span className="lesson-meta">
                    {categories.find((c) => c.id === lesson.category)?.label ??
                      lesson.category}
                    <small>{lesson.level}</small>
                  </span>
                  <ArrowIcon />
                </a>
                <button
                  className={
                    completed.includes(lesson.id)
                      ? "progress-control done"
                      : "progress-control"
                  }
                  onClick={() => toggleCompleted(lesson.id)}
                  aria-label={`${completed.includes(lesson.id) ? "取消完成" : "标记完成"} ${lesson.title}`}
                  title={
                    completed.includes(lesson.id) ? "取消完成" : "标记已学"
                  }
                  aria-pressed={completed.includes(lesson.id)}
                >
                  {completed.includes(lesson.id) ? "✓ 已学" : "○ 标记"}
                </button>
                {i === 0 && (
                  <span className="first-row-marker" aria-hidden="true" />
                )}
              </div>
            ))
          ) : (
            <div className="empty-results">
              没有找到匹配的主题。
              <button
                type="button"
                className="search-reset"
                onClick={() =>
                  filterChange({
                    category: "all",
                    status: "all",
                    sort: "auto",
                    ...(category === "all" && status === "all"
                      ? { q: "" }
                      : {}),
                  })
                }
              >
                {category !== "all" || status !== "all"
                  ? "保留搜索词，取消筛选"
                  : "清空搜索，显示全部课程"}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="method-section page-gutter">
        <div>
          <h2>先问问题，再选算法。</h2>
          <p>
            架构回答“信息怎么流动”，训练目标回答“要学到什么”，优化器回答“参数怎么更新”。例如
            Transformer + next-token 目标 + AdamW
            可以组合使用；最终还要看数据、指标、算力和延迟。
          </p>
        </div>
        <div className="method-links">
          <a href="#/guide">
            打开选择指南 <ArrowIcon />
          </a>
          <a href="#/compare">
            对比两种算法 <ArrowIcon />
          </a>
        </div>
      </section>
    </main>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="editorial-list">
      {items.map((item, i) => (
        <li key={`${i}-${item}`}>{item}</li>
      ))}
    </ul>
  );
}

function Detail({
  id,
  routeQuery = "",
  resumeExperiment = false,
  showAnimation = false,
  showSandbox = false,
  showExercise = false,
}: {
  id: string;
  routeQuery?: string;
  resumeExperiment?: boolean;
  showAnimation?: boolean;
  showSandbox?: boolean;
  showExercise?: boolean;
}) {
  const lesson = lessons.find((item) => item.id === id);
  const study = useStudyState();
  const completed = study.completed;
  const readingParams = new URLSearchParams(routeQuery);
  const selectedSection = readingSection(readingParams);
  const section =
    (selectedSection === "coverage" &&
      id !== "conformal-selective-prediction") ||
    (selectedSection === "focal" && id !== "class-imbalance") ||
    (selectedSection === "trials" && id !== "agent-evaluation") ||
    (selectedSection.startsWith("instances") &&
      id !== "segmentation-task-metrics")
      ? ""
      : selectedSection;
  const interactiveSection =
    ["animation", "sandbox", "coverage", "trials"].includes(section) ||
    section.startsWith("instances");
  const fromTransfer = readingParams.has("transfer");
  useLayoutEffect(() => {
    if (lesson && !fromTransfer) rememberReading(id, routeQuery);
  }, [id, routeQuery, lesson, fromTransfer]);
  useEffect(() => {
    if (!fromTransfer) visitLesson(id);
  }, [id, fromTransfer]);
  useLayoutEffect(() => {
    if (section && !resumeExperiment) {
      const target = document.getElementById(section);
      if (target && !interactiveSection && section !== "exercises") {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        return alignLessonAnchor(target);
      }
      return;
    }
    // Lazy lesson sections own their anchors. A parent scroll runs after
    // the child layout effect on warm navigations and would undo that jump.
    if (
      !resumeExperiment &&
      !showAnimation &&
      !showSandbox &&
      !showExercise &&
      !["mix", "risk", "paper"].includes(readingParams.get("focus") || "")
    )
      window.scrollTo({ top: 0, behavior: "instant" });
  }, [
    id,
    section,
    interactiveSection,
    resumeExperiment,
    showAnimation,
    showSandbox,
    showExercise,
    routeQuery,
  ]);
  if (!lesson)
    return (
      <div className="not-found page-gutter">
        <h1>没有找到这节课</h1>
        <a href="#/atlas">
          返回算法图谱 <ArrowIcon />
        </a>
      </div>
    );
  const index = lessons.indexOf(lesson);
  const requestedPath = readingParams.get("path");
  const fromAtlas = readingParams.has("atlas");
  const origin = resultLink(readingParams);
  const returnHere =
    origin &&
    (readingParams.has("compare") ||
      readingParams.has("practice") ||
      fromTransfer) ? (
      <a className="lesson-context-back" href={origin.href}>
        ← {origin.label}
      </a>
    ) : null;
  const searchContext = atlasQuery(
    new URLSearchParams(readingParams.get("atlas") || ""),
  );
  const searchReturn = new URLSearchParams(searchContext);
  if (fromAtlas) searchReturn.set("at", id);
  const atlasHref = `#/atlas${searchReturn.size ? `?${searchReturn}` : ""}`;
  const navigation = resolveLessonNavigation(
    id,
    requestedPath,
    lessons.map((item) => item.id),
  );
  const previousLesson = lessons.find(
    (item) => item.id === navigation.previousId,
  );
  const nextLesson = lessons.find((item) => item.id === navigation.nextId);
  const researchConnections = researchLinksForLesson(lesson.id);
  const researchContext = researchConnections.length > 0 && (
    <section className="lesson-research-context">
      <h2>把这节课放回你的研究问题</h2>
      <p>
        先分清输入、预测目标和独立样本，再选一个简单模型作比较。打开对应路径，查看这个算法在项目中的作用与边界。
      </p>
      {researchConnections.map((path) => (
        <a key={path.id} href={`#/practice?research=${path.id}`}>
          <strong>{path.name}</strong> · {path.question} →
        </a>
      ))}
    </section>
  );
  const related = lesson.compareTo
    .map((other) => lessons.find((item) => item.id === other))
    .filter((item): item is Lesson => Boolean(item));
  const compareParams = new URLSearchParams({
    a: lesson.id,
    b: related[0]?.id || (lesson.id === "rnn" ? "transformer" : "rnn"),
    from: lesson.id,
  });
  const entry = new URLSearchParams();
  for (const name of [
    "atlas",
    "path",
    "guide",
    "animations",
    "glossary",
    "practice",
    "transfer",
  ]) {
    if (readingParams.has(name)) entry.set(name, readingParams.get(name) || "");
  }
  if (entry.size) compareParams.set("reading", entry.toString());
  const compareHref = "#/compare?" + compareParams;
  const pathways = conceptPaths
    .map((path) => ({
      path,
      step: path.steps.find((step) => step.lessonId === lesson.id),
    }))
    .filter((item) => Boolean(item.step));
  const sections = [
    ["intuition", "直觉 Intuition"],
    ["animation", "动效 Walkthrough"],
    ...(handCalculationLessonIds.includes(lesson.id)
      ? [["sandbox", "手算 Calculate"]]
      : []),
    ...(lesson.id === "conformal-selective-prediction"
      ? [["coverage", "拒答 Risk–Coverage"]]
      : []),
    ...(lesson.id === "agent-evaluation"
      ? [["trials", "手算 pass@k 与 pass^k"]]
      : []),
    ...(lesson.id === "segmentation-task-metrics"
      ? [["instances", "实例匹配 PQ"]]
      : []),
    ["mechanics", "步骤 Mechanics"],
    ...(lesson.id === "class-imbalance" ? [["focal", "比较 Focal Loss"]] : []),
    ["usage", "选型与上手 Use"],
    ["tuning", "配置与调参 Settings"],
    ["modify", "怎么改 Modify"],
    ["pitfalls", "常见问题 Pitfalls"],
    ["exercises", "练习 Check"],
    ["related", "对比 Compare"],
  ];
  const jump = (section: string) => {
    rememberReading(id, routeQuery, section);
    const target = document.getElementById(section);
    if (!target) {
      const intent = new URLSearchParams(routeQuery);
      intent.set("section", section);
      window.location.hash = "#/lesson/" + lesson.id + "?" + intent;
      return;
    }
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: scrollBehavior() });
  };

  return (
    <main className="detail-layout">
      <aside className="detail-left">
        <a className="back-link" href={origin?.href ?? atlasHref}>
          ← {origin?.label ?? (fromAtlas ? "返回找课结果" : "返回算法图谱")}
        </a>
        <div className="aside-rule" />
        <strong className="aside-title" id="lesson-toc-title">
          本节内容
        </strong>
        <nav className="detail-toc" aria-labelledby="lesson-toc-title">
          {sections.map(([section, label]) => (
            <button key={section} type="button" onClick={() => jump(section)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="aside-rule" />
        <div className="chapter-label">
          {categories.find((item) => item.id === lesson.category)?.label ??
            lesson.category}{" "}
          <span>
            {
              categories.find((item) => item.id === lesson.category)
                ?.englishLabel
            }
          </span>
        </div>
        <div className="chapter-list">
          {lessons
            .filter((item) => item.category === lesson.category)
            .map((item) => (
              <a
                className={item.id === lesson.id ? "current" : ""}
                aria-current={item.id === lesson.id ? "page" : undefined}
                key={item.id}
                href={`#/lesson/${item.id}`}
              >
                <span className="chapter-list-number">
                  {String(lessons.indexOf(item) + 1).padStart(2, "0")}
                </span>
                <span>{item.title}</span>
              </a>
            ))}
        </div>
      </aside>
      <article
        className="detail-main"
        onFocus={(event) => {
          if (!lesson.introduction || fromTransfer) return;
          const block = event.target.closest(
            "#animation, #exercises, #intuition, #focal",
          );
          if (block) rememberReading(id, routeQuery, block.id);
        }}
      >
        {(origin || fromAtlas) && (
          <a className="lesson-search-return" href={origin?.href ?? atlasHref}>
            ← {origin?.label ?? "返回找课结果"}
          </a>
        )}
        <div className="detail-topline">
          <span>
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(lessons.length).padStart(2, "0")}　{lesson.level} ·{" "}
            {lesson.duration}
          </span>
          <button
            className={
              completed.includes(lesson.id) ? "mark-button done" : "mark-button"
            }
            onClick={() => toggleCompleted(lesson.id)}
          >
            {completed.includes(lesson.id) ? "✓ 已完成" : "○ 标记已学"}
          </button>
        </div>
        <h1>
          {lesson.title}
          <span>{lesson.englishTitle}</span>
        </h1>
        <p className="detail-summary">{lesson.summary}</p>
        {navigation.route ? (
          <section
            className="lesson-research-context"
            aria-label="当前学习路径"
          >
            <strong>
              {navigation.route.title} · 第 {navigation.index + 1} /{" "}
              {navigation.total} 步
            </strong>
            <p>
              本页的“上一步 /
              下一步”沿这条路径继续；侧栏仍可按领域查阅其他课程。
            </p>
            <a href={navigation.route.href}>返回这条学习路径 →</a>
          </section>
        ) : requestedPath ? (
          <p className="lesson-research-context">
            未找到与本课匹配的学习路径，以下按课程目录顺序浏览。
          </p>
        ) : null}
        {[
          "bayesian-updating",
          "hierarchical-bootstrap",
          "optimal-transport",
        ].includes(lesson.id) && (
          <p className="lesson-research-context">
            <a
              href={
                "#/practice?lab=" +
                ({
                  "bayesian-updating": "bayes",
                  "hierarchical-bootstrap": "bootstrap",
                  "optimal-transport": "transport",
                }[lesson.id] || "bayes")
              }
            >
              打开本课交互推演：先预测、改参数、查看中间数值 →
            </a>
          </p>
        )}
        {!lesson.introduction && researchContext}
        <details className="lesson-mobile-toc">
          <summary>本节目录 · 跳到原理、设置或练习</summary>
          <nav aria-label="手机课程目录">
            {sections.map(([section, label]) => (
              <button
                key={section}
                onClick={(event) => {
                  const menu = event.currentTarget.closest("details");
                  if (menu) menu.open = false;
                  jump(section);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        </details>
        <section className="detail-section intuition-section" id="intuition">
          {section === "intuition" && returnHere}
          <h2>
            {lesson.introduction?.question || "一句话直觉"}{" "}
            <span>Intuition</span>
          </h2>
          <p>{lesson.intuition}</p>
          {lesson.introduction && (
            <figure className="first-calculation" key={id}>
              <figcaption>{lesson.introduction.caption}</figcaption>
              {lesson.introduction.steps === "order-feedback" ? (
                <OrderFeedback />
              ) : lesson.introduction.steps === "calibration-groups" ? (
                <CalibrationGroups />
              ) : (
                <dl>
                  {lesson.introduction.steps.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <p>{lesson.introduction.explain}</p>
              <details>
                <summary>{lesson.introduction.check[0]}</summary>
                <p>{lesson.introduction.check[1]}</p>
              </details>
              <nav aria-label="算例之后">
                <button onClick={() => jump("animation")}>动手试算 ↓</button>
                {nextLesson && (
                  <a
                    href={lessonHref(
                      nextLesson.id,
                      navigation.route?.id,
                      routeQuery,
                    )}
                  >
                    {navigation.route ? "路径下一步" : "下一课"} ·{" "}
                    {nextLesson.title} →
                  </a>
                )}
              </nav>
            </figure>
          )}
        </section>
        <Suspense fallback={null}>
          <BioLessonFigure
            lessonId={lesson.id}
            lessonQuery={routeQuery}
            resumeExperiment={resumeExperiment}
            searchHref={fromAtlas ? atlasHref : undefined}
          />
          <BreadthLessonFigure lessonId={lesson.id} />
        </Suspense>
        <Suspense
          fallback={
            <section className="detail-section" role="status">
              正在载入互动图解…
            </section>
          }
        >
          <LessonInteractive
            key={`visual-${lesson.id}`}
            lesson={lesson}
            part="visual"
            reading={routeQuery}
            jump={
              resumeExperiment
                ? undefined
                : section
                  ? interactiveSection
                    ? section
                    : undefined
                  : readingParams.get("focus") === "paper"
                    ? "paper-opener"
                    : readingParams.get("focus") === "risk"
                      ? "risk-opener"
                      : readingParams.get("focus") === "mix"
                        ? "mix-opener"
                        : showSandbox
                          ? "sandbox"
                          : showAnimation
                            ? "animation"
                            : undefined
            }
          />
        </Suspense>
        {lesson.introduction && researchContext}
        {codeLabLessonIds.has(lesson.id) && (
          <aside className="lesson-code-lab-link">
            <div>
              <span>From equation to code</span>
              <strong>这节课有三层代码实验</strong>
              <p>
                逐行比较 From scratch、PyTorch 与 Production，并检查
                shape、参数量、FLOPs、激活显存与梯度路径。
              </p>
            </div>
            <a href={`#/studio/code?lesson=${lesson.id}`}>
              打开 {lesson.id} Code Lab →
            </a>
          </aside>
        )}
        <div className="practice-promo">
          <div>
            <strong>把原理带进完整实验</strong>
            <p>
              数据切分 → 基线 → 调参 → 消融 → 错误分析 →
              独立测试；还有训练诊断树与 LM 显存计算器。
            </p>
          </div>
          <a href="#/practice">打开实践工坊 →</a>
        </div>
        <section className="detail-section" id="mechanics">
          {section === "mechanics" && returnHere}
          <h2>
            机制拆解 <span>How it works</span>
          </h2>
          <p>{lesson.core}</p>
          <h3>
            按步骤看算法 <span>Step by step</span>
          </h3>
          <ol className="mechanics-steps">
            {lesson.mechanicsSteps.map((step, stepIndex) => (
              <li key={`${lesson.id}-step-${stepIndex}`}>
                <span>{String(stepIndex + 1).padStart(2, "0")}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <div className="equation">
            <span>核心表达 / Core expression</span>
            <code>{lesson.equation}</code>
          </div>
          {id === "class-imbalance" && (
            <FocalWeights reading={entry.toString()} />
          )}
        </section>
        <section className="detail-section" id="usage">
          {section === "usage" && returnHere}
          <h2>
            什么时候用 <span>When to use</span>
          </h2>
          <TextList items={lesson.whenToUse} />
          <h3>
            边界与替代 <span>Limits & alternatives</span>
          </h3>
          <TextList items={lesson.limits} />
          <h3>
            如何上手 <span>Setup checklist</span>
          </h3>
          <TextList items={lesson.howToUse} />
          <div className="scenario">
            <strong>具体例子 / Example</strong>
            <p>{lesson.example}</p>
          </div>
        </section>
        <section className="detail-section" id="tuning">
          {section === "tuning" && returnHere}
          <h2>
            先调这些 <span>First knobs</span>
          </h2>
          <TextList items={lesson.tuning} />
          <div className="settings-list" aria-label="具体配置与调整信号">
            {lesson.settings.map((setting) => (
              <div className="setting-row" key={setting.name}>
                <strong>{setting.name}</strong>
                <div>
                  <span>从这里开始 / Start</span>
                  <p>{setting.start}</p>
                </div>
                <div>
                  <span>何时调整 / Adjust</span>
                  <p>{setting.adjust}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="detail-section" id="modify">
          {section === "modify" && returnHere}
          <h2>
            怎么改 <span>Modify and extend</span>
          </h2>
          <TextList items={lesson.modifications} />
        </section>
        <section className="detail-section" id="pitfalls">
          {section === "pitfalls" && returnHere}
          <h2>
            常见问题 <span>Failure modes</span>
          </h2>
          <TextList items={lesson.pitfalls} />
        </section>
        <Suspense
          fallback={
            <section className="detail-section" role="status">
              正在载入本课练习…
            </section>
          }
        >
          <LessonInteractive
            key={`quiz-${lesson.id}`}
            lesson={lesson}
            part="quiz"
            retry={showExercise ? readingParams.get("retry") : null}
            jump={
              !resumeExperiment &&
              (section ? section === "exercises" : showExercise)
                ? "exercises"
                : undefined
            }
          />
        </Suspense>
        <section className="detail-section" id="related">
          {section === "related" && origin && (
            <a className="lesson-context-back" href={origin.href}>
              ← {origin.label}
            </a>
          )}
          {section === "related" && fromAtlas && (
            <a className="lesson-context-back" href={atlasHref}>
              ← 继续找课
            </a>
          )}
          <h2>
            放在一起看 <span>Compare nearby ideas</span>
          </h2>
          {related.length ? (
            <div className="related-list">
              {related.map((item) => (
                <a href={`#/lesson/${item.id}`} key={item.id}>
                  <span>
                    {item.title}
                    <em>{item.englishTitle}</em>
                  </span>
                  <ArrowIcon />
                </a>
              ))}
            </div>
          ) : null}
          <a className="text-link compare-related" href={compareHref}>
            {related[0] ? "和 " + related[0].title + " 对比" : "对比其他方法"}{" "}
            <ArrowIcon />
          </a>
        </section>
        {pathways.length > 0 && (
          <section className="detail-section concept-connections">
            <h2>
              把这节课连起来 <span>Concept connections</span>
            </h2>
            {pathways.map(({ path, step }) => (
              <a href={`#/concepts/${path.id}`} key={path.id}>
                <span>
                  <strong>{path.title}</strong>
                  <small>{step?.why}</small>
                </span>
                <ArrowIcon />
              </a>
            ))}
          </section>
        )}
        {lesson.source && (
          <div className="source-line">
            延伸阅读 / Primary source　
            <a href={lesson.source.url} target="_blank" rel="noreferrer">
              {lesson.source.label} <ArrowIcon diagonal />
            </a>
          </div>
        )}
        {lesson.supplementarySources?.map((source) => (
          <div className="source-line" key={source.url}>
            计算与实现 / Reference　
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.label} <ArrowIcon diagonal />
            </a>
          </div>
        ))}
        <div className="lesson-next">
          {previousLesson && (
            <a
              href={lessonHref(
                previousLesson.id,
                navigation.route?.id,
                routeQuery,
              )}
            >
              {navigation.route ? "← 本路径上一步" : "← 目录上一节"}{" "}
              <strong>{previousLesson.title}</strong>
            </a>
          )}
          {nextLesson ? (
            <a
              href={lessonHref(nextLesson.id, navigation.route?.id, routeQuery)}
            >
              {navigation.route ? "本路径下一步 →" : "目录下一节 →"}{" "}
              <strong>{nextLesson.title}</strong>
            </a>
          ) : navigation.route ? (
            <a href={navigation.route.href}>
              本路径已到终点 · 返回路径检查掌握情况 →
            </a>
          ) : null}
        </div>
      </article>
      <aside className="detail-right">
        <div className="sticky-notes">
          <h3>
            何时用 <span>When to use</span>
          </h3>
          <TextList items={lesson.whenToUse.slice(0, 3)} />
          <h3>
            先调这些 <span>First knobs</span>
          </h3>
          <TextList items={lesson.tuning.slice(0, 3)} />
          <h3>
            配置起点 <span>Start here</span>
          </h3>
          {lesson.settings.slice(0, 2).map((setting) => (
            <div className="quick-setting" key={setting.name}>
              <strong>{setting.name}</strong>
              <p>{setting.start}</p>
            </div>
          ))}
          <a href={compareHref} className="notes-link">
            对比其他算法 <ArrowIcon />
          </a>
        </div>
      </aside>
    </main>
  );
}

function Concepts({ selectedPath }: { selectedPath?: string }) {
  useEffect(() => {
    if (!selectedPath) return;
    const timeout = window.setTimeout(() => {
      document
        .getElementById(selectedPath)
        ?.scrollIntoView({ behavior: scrollBehavior() });
    }, 50);
    return () => window.clearTimeout(timeout);
  }, [selectedPath]);
  return (
    <main className="utility-page concept-page page-gutter">
      <div className="utility-heading">
        <a href="#/atlas">← 算法图谱</a>
        <h1>从一个概念，走到完整方法。</h1>
        <p>Connected ideas · 用逐步路径看清相邻概念如何组合、在哪一步分叉。</p>
        <a className="study-resume" href="#/review">
          查看我的学习记录 →
        </a>
      </div>
      <nav className="concept-index" aria-label="关键概念路径">
        {conceptPaths.map((path, index) => (
          <a href={`#/concepts/${path.id}`} key={path.id}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{path.title}</strong>
            <ArrowIcon />
          </a>
        ))}
      </nav>
      <div className="concept-paths">
        {conceptPaths.map((path, pathIndex) => (
          <section className="concept-path" id={path.id} key={path.id}>
            <div className="concept-path-intro">
              <span>PATH {String(pathIndex + 1).padStart(2, "0")}</span>
              <h2>{path.title}</h2>
              <p>{path.description}</p>
            </div>
            <ol>
              {path.steps.map((step, index) => {
                const lesson = lessons.find(
                  (item) => item.id === step.lessonId,
                );
                if (!lesson) return null;
                return (
                  <li key={step.lessonId}>
                    <span className="concept-step-no">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <a href={lessonHref(lesson.id, path.id)}>
                        <strong>{lesson.title}</strong>
                        <em>{lesson.englishTitle}</em>
                        <ArrowIcon />
                      </a>
                      <p>{step.why}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}

function Footer() {
  return (
    <footer className="site-footer page-gutter">
      <a href="#/">
        深度学习图谱 <span>Deep Learning Atlas</span>
      </a>
      <p>直觉 → 原理 → 选择 → 实践</p>
      <a href={repoUrl} target="_blank" rel="noreferrer">
        View on GitHub <ArrowIcon diagonal />
      </a>
    </footer>
  );
}

function App() {
  const [locationState, setLocationState] = useState(() => ({
    route: window.location.hash.slice(1) || "/",
    resumeExperiment: window.history.state?.resumeExperiment === true,
  }));
  const { path, params } = hashParts(locationState.route);
  const routeQuery = params.toString();
  useEffect(() => {
    const update = () => {
      const next = window.location.hash.slice(1) || "/";
      const resumeExperiment = window.history.state?.resumeExperiment === true;
      setLocationState((previous) => {
        if (
          previous.route === next &&
          previous.resumeExperiment === resumeExperiment
        )
          return previous;
        const before = hashParts(previous.route).path,
          after = hashParts(next).path;
        if (
          before !== after &&
          !(
            ["/", "/path", "/atlas"].includes(before) &&
            ["/", "/path", "/atlas"].includes(after)
          )
        )
          window.scrollTo({ top: 0, behavior: "instant" });
        return { route: next, resumeExperiment };
      });
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  let lessonId = "";
  if (path.startsWith("/lesson/")) {
    try {
      lessonId = decodeURIComponent(path.slice(8));
    } catch {
      lessonId = path.slice(8);
    }
  }
  const pageNames: Record<string, string> = {
    "/": "学习首页",
    "/atlas": "算法图谱",
    "/path": "按领域浏览",
    "/animations": "动效实验室",
    "/papers": "论文实验",
    "/assignment-risk": "联合归属与不确定性",
    "/mix": "分组与总体",
    "/practice": "实践工坊",
    "/bio-algorithms": "Single-cell / Spatial 算法实验",
    "/landscape": "AI / ML 全景",
    "/ai-labs": "AI 跨领域机制实验",
    "/ai-depth": "算法细节推演",
    "/compare": "算法对比",
    "/guide": "选型指南",
    "/glossary": "术语表",
    "/review": "学习记录",
    "/transfer": "变式混练",
    "/studio": "学习工作台",
    "/studio/code": "代码实验",
    "/studio/shapes": "张量形状调试器",
    "/studio/arena": "跨算法竞技场",
    "/studio/projects": "端到端项目案例",
    "/studio/training": "一轮训练计算图",
  };
  const routeTitle = path.startsWith("/lesson/")
    ? lessons.find((l) => l.id === lessonId)?.title || "课程未找到"
    : path.startsWith("/concepts")
      ? "关键概念路径"
      : pageNames[path] || "页面未找到";
  useEffect(() => {
    document.title = `${routeTitle} · 深度学习图谱`;
  }, [routeTitle]);
  let page;
  if (path.startsWith("/lesson/"))
    page = (
      <Detail
        id={lessonId}
        routeQuery={routeQuery}
        resumeExperiment={
          params.get("focus") === "experiment" || locationState.resumeExperiment
        }
        showAnimation={
          params.get("exercise") !== "1" && params.get("animation") === "1"
        }
        showSandbox={
          params.get("exercise") !== "1" && params.get("sandbox") === "1"
        }
        showExercise={params.get("exercise") === "1"}
      />
    );
  else if (path === "/papers")
    page = <PaperLab key={routeQuery} query={routeQuery} />;
  else if (path === "/assignment-risk") {
    const rawBin = Number(params.get("bin"));
    const initial =
      rawBin >= 5 && rawBin <= 95 && rawBin % 5 === 0 ? rawBin : 80;
    const source = lessons.find((l) => l.id === params.get("from"));
    const origin = resultLink(params);
    const back = source
      ? "#/lesson/" + source.id + "?" + exampleLessonReturn(params, "risk")
      : origin?.href || "#/lesson/spatial-assignment";
    page = (
      <main className="utility-page page-gutter risk-page">
        <a className="back-link" href={back}>
          ←{" "}
          {source
            ? "返回原课程 · " + source.title
            : origin
              ? "动效实验室"
              : "Spatial Assignment"}
        </a>
        <h1>平均计数一样，达到阈值的概率呢？</h1>
        <AssignmentRisk
          key={params.get("bin") ?? "resume"}
          initial={initial}
          incoming={rawBin === initial}
        />
      </main>
    );
  } else if (path === "/mix") {
    const mix = Number(params.get("mix"));
    const source = lessons.find((l) => l.id === params.get("from"));
    const back = source
      ? "#/lesson/" + source.id + "?" + exampleLessonReturn(params, "mix")
      : resultLink(params)?.href || "#/animations";
    const share = mix >= 5 && mix <= 95 && mix % 5 === 0 ? mix : 20;
    page = (
      <main className="utility-page page-gutter mix-page">
        <a className="back-link" href={back}>
          ← {source ? "返回原课程 · " + source.title : "动效实验室"}
        </a>
        <h1>Simpson’s paradox</h1>
        <MixExperiment
          key={params.get("mix") ?? "resume"}
          initialB={share}
          incoming={mix === share}
        />
        <a className="back-link" href="#/lesson/domain-shift?animation=1">
          继续看 Domain Shift 实验 →
        </a>
      </main>
    );
  } else if (path === "/animations")
    page = <AnimationDirectory routeQuery={routeQuery} />;
  else if (path === "/practice") page = <PracticeHub />;
  else if (path === "/landscape") page = <AILandscape query={routeQuery} />;
  else if (path === "/ai-depth") page = <AIDepthLab query={routeQuery} />;
  else if (path === "/ai-labs") page = <AIBreadthLab query={routeQuery} />;
  else if (path === "/bio-algorithms")
    page = (
      <BioAlgorithmLab
        query={routeQuery}
        sourceLesson={lessons.find(
          (lesson) => lesson.id === params.get("from"),
        )}
      />
    );
  else if (path === "/compare") page = <Compare routeQuery={routeQuery} />;
  else if (path === "/guide") page = <ModelGuide routeQuery={routeQuery} />;
  else if (path === "/glossary")
    page = <GlossaryPage routeQuery={routeQuery} />;
  else if (path === "/transfer")
    page = <Transfer key={routeQuery} query={routeQuery} />;
  else if (path === "/review") page = <StudyReview />;
  else if (
    path === "/studio" ||
    path === "/studio/code" ||
    path === "/studio/shapes" ||
    path === "/studio/arena" ||
    path === "/studio/projects" ||
    path === "/studio/training"
  )
    page = <StudioPage path={path} query={routeQuery} />;
  else if (
    path === "/concepts" ||
    (path.startsWith("/concepts/") &&
      conceptPaths.some((p) => p.id === path.split("/")[2]))
  )
    page = <Concepts selectedPath={path.split("/")[2]} />;
  else if (["/", "/path", "/atlas"].includes(path))
    page = (
      <Home
        initialSection={
          path === "/path" ? "path" : path === "/atlas" ? "atlas" : undefined
        }
        routeQuery={routeQuery}
      />
    );
  else
    page = (
      <main className="utility-page page-gutter">
        <h1>这个页面没有找到</h1>
        <p>地址可能有误，或页面已调整。</p>
        <a className="study-resume" href="#/atlas">
          返回算法图谱 →
        </a>
      </main>
    );
  return (
    <>
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
          document
            .getElementById("main-content")
            ?.scrollIntoView({ behavior: "instant" });
        }}
      >
        跳到主要内容
      </a>
      <Header route={path} />
      <div className="route-announce" role="status" aria-live="polite">
        {routeTitle}
      </div>
      <div id="main-content" tabIndex={-1}>
        <RouteErrorBoundary route={path}>
          <Suspense
            fallback={
              <main className="page-loading page-gutter" role="status">
                正在打开{routeTitle}…
              </main>
            }
          >
            {page}
          </Suspense>
        </RouteErrorBoundary>
      </div>
      <Footer />
    </>
  );
}

export default App;
