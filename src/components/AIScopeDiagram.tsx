function Area({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description: string;
}) {
  return (
    <a className="scope-link" href={"#/landscape?area=" + id}>
      <strong>
        {title} <i aria-hidden="true">↗</i>
      </strong>
      <span>{description}</span>
    </a>
  );
}
export default function AIScopeDiagram() {
  return (
    <figure
      className="ai-scope"
      aria-label="AI 的方法、任务和系统，选一项查看适用条件和课程"
    >
      <figcaption>
        <strong>Artificial Intelligence</strong>
        <span>感知 · 学习 · 推理 · 决策</span>
      </figcaption>
      <div className="ai-scope-methods">
        <div className="ai-scope-learning">
          <Area
            id="ml"
            title="Machine Learning"
            description="Linear models · Trees · Kernels"
          />
          <div>
            <Area
              id="deep"
              title="Deep Learning"
              description="CNN · Transformer · GNN"
            />
          </div>
        </div>
        <div className="ai-scope-reasoning">
          <Area
            id="reasoning"
            title="Search & Reasoning"
            description="Rules · A* · Logic"
          />
          <p>可以直接求解，也可以与学习结合。</p>
        </div>
      </div>
      <div className="ai-scope-applications">
        <strong>这些方法可以解决哪些任务？</strong>
        <nav aria-label="按任务找课程">
          {[
            ["vision", "Vision"],
            ["language", "Language"],
            ["language", "Speech"],
            ["retrieval", "Retrieval"],
            ["decisions", "Control"],
          ].map(([id, name]) => (
            <a
              key={name}
              href={
                name === "Speech"
                  ? "#/lesson/ctc-wav2vec"
                  : "#/landscape?area=" + id
              }
            >
              {name}
            </a>
          ))}
        </nav>
      </div>
      <div className="ai-scope-systems">
        <Area
          id="agents"
          title="Workflow / Agent"
          description="组合 models、tools、memory 与 evaluation"
        />
      </div>
      <p>
        RL 和 Self-supervised 描述学习方式，CV 描述任务领域，Agent
        描述系统。一个项目可以同时用到三者。
      </p>
    </figure>
  );
}
