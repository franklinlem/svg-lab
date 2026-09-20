import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SvgProcessor } from "../core/worker-client";
class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((e: { data: unknown }) => void) | undefined;
  onerror: (() => void) | undefined;
  message: { id: number; revision: number } | undefined;
  terminated = false;
  constructor() {
    FakeWorker.instances.push(this);
  }
  postMessage(message: { id: number; revision: number }) {
    this.message = message;
  }
  terminate() {
    this.terminated = true;
  }
  reply(code: string, override = {}) {
    this.onmessage?.({ data: { ...this.message, code, ...override } });
  }
}
beforeEach(() => {
  FakeWorker.instances = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.useFakeTimers();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("terminates canceled work and handles the next request", async () => {
  const p = new SvgProcessor();
  const first = p.run("a", 1);
  const rejection = expect(first).rejects.toThrow("cancelado");
  const old = FakeWorker.instances[0];
  const next = p.run("b", 2);
  await rejection;
  expect(old.terminated).toBe(true);
  FakeWorker.instances[1].reply("b");
  await expect(next).resolves.toBe("b");
});
it("rejects timeout and ignores stale revision messages", async () => {
  const p = new SvgProcessor();
  const result = p.run("a", 9);
  const rejection = expect(result).rejects.toThrow("cinco segundos");
  FakeWorker.instances[0].reply("wrong", { revision: 8 });
  await vi.advanceTimersByTimeAsync(5000);
  await rejection;
  expect(FakeWorker.instances[0].terminated).toBe(true);
});
