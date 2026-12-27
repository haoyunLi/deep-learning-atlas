export function mountInstances(
  root: HTMLElement,
  site: "ai" | "bio",
  recordPart: (section: string) => void,
): () => void;
