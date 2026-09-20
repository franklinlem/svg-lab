import { checkStructure } from "../core/structure";
import { optimizeSvg } from "../core/optimizer";
import type { WorkerRequest, WorkerResponse } from "../core/types";
self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, revision, code, kind, profile } = event.data;
  try {
    checkStructure(code);
    const result =
      kind === "optimize" ? optimizeSvg(code, profile ?? "conservative") : code;
    self.postMessage({ id, revision, code: result } satisfies WorkerResponse);
  } catch (error) {
    self.postMessage({
      id,
      revision,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível processar o SVG.",
    } satisfies WorkerResponse);
  }
};
