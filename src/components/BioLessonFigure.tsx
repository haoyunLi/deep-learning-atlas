import { useLayoutEffect, useRef } from "react";
import { bioInferenceFigures } from "../data/bioInferenceFigures";
import { bioGraphFigures } from "../data/bioGraphFigures";
import "./bio-algorithms.css";
import { bioExperimentHref } from "../lib/routing";
const figures = { ...bioInferenceFigures, ...bioGraphFigures };
const related: Record<string, string> = {
  "expectation-maximization": "em",
  "spatial-assignment": "em",
  ppo: "gae",
  "offline-rl": "planning",
  gnn: "gcn",
  gcn: "gcn",
  gat: "gat",
  graphsage: "gcn",
  "contrastive-learning": "contrastive",
  scvi: "em",
};
export default function BioLessonFigure({
  lessonId,
  lessonQuery = "",
  resumeExperiment = false,
  searchHref,
}: {
  lessonId: string;
  lessonQuery?: string;
  resumeExperiment?: boolean;
  searchHref?: string;
}) {
  const figure = figures[lessonId];
  const lab = figure?.lab || related[lessonId];
  const opener = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (!resumeExperiment || !opener.current) return;
    opener.current.focus({ preventScroll: true });
    opener.current.scrollIntoView({ behavior: "instant", block: "center" });
  }, [lessonId, resumeExperiment]);
  if (!lab) return null;
  const linkProps = {
    ref: opener,
    href: bioExperimentHref(lab, lessonId, lessonQuery),
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      window.history.replaceState(
        { ...window.history.state, resumeExperiment: true },
        "",
      );
    },
  };
  const continueSearch = searchHref && (
    <a className="bio-continue-search" href={searchHref}>
      继续找课 →
    </a>
  );
  if (!figure)
    return (
      <p className="lesson-research-context bio-lesson-actions">
        <a {...linkProps}>
          把本课接到 Single-cell / Spatial：打开可计算的 biological algorithm
          lab →
        </a>
        {continueSearch}
      </p>
    );
  return (
    <figure className="bio-lesson-figure">
      <h2>{figure.question}</h2>
      <ol aria-label="Input 到 intermediate calculation 再到 output">
        {figure.nodes.map((node, i) => (
          <li key={node.title}>
            <strong>{node.title}</strong>
            <p>{node.detail}</p>
            {i < 2 && <small>→ {figure.edges[i]}</small>}
          </li>
        ))}
      </ol>
      <figcaption>
        <p>{figure.caption}</p>
        <div className="bio-lesson-actions">
          <a {...linkProps}>在相关数值实验中改变参数，检验这个机制 →</a>
          {continueSearch}
        </div>
      </figcaption>
    </figure>
  );
}
