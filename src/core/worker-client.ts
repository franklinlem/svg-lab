import { LIMITS } from "./types";
import type { Profile, WorkerResponse } from "./types";
export class SvgProcessor {
  private worker: Worker | undefined;
  private counter = 0;
  private pending:
    | { reject: (reason: Error) => void; timer: ReturnType<typeof setTimeout> }
    | undefined;
  cancel() {
    this.worker?.terminate();
    this.worker = undefined;
    if (this.pending) {
      clearTimeout(this.pending.timer);
      this.pending.reject(new Error("Processamento cancelado."));
      this.pending = undefined;
    }
  }
  run(
    code: string,
    revision: number,
    kind: "validate" | "optimize" = "validate",
    profile?: Profile,
  ): Promise<string> {
    this.cancel();
    const id = ++this.counter;
    return new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL("../workers/svg.worker.ts", import.meta.url),
        { type: "module" },
      );
      this.worker = worker;
      const fail = (message: string) => {
        if (this.pending) clearTimeout(this.pending.timer);
        this.pending = undefined;
        worker.terminate();
        this.worker = undefined;
        reject(new Error(message));
      };
      const timer = setTimeout(() => {
        this.pending = undefined;
        worker.terminate();
        this.worker = undefined;
        reject(
          new Error(
            "Limite de cinco segundos excedido. Simplifique o SVG e tente novamente.",
          ),
        );
      }, LIMITS.timeout);
      this.pending = { reject, timer };
      worker.onerror = () => fail("Falha no processamento. Tente novamente.");
      worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
        if (data.id !== id || data.revision !== revision) return;
        clearTimeout(timer);
        this.pending = undefined;
        worker.terminate();
        this.worker = undefined;
        if (data.error) reject(new Error(data.error));
        else resolve(data.code ?? "");
      };
      worker.postMessage({ id, revision, code, kind, profile });
    });
  }
}
