import { byteSize } from "./types";
export interface History {
  past: string[];
  present: string;
  future: string[];
}
export const createHistory = (code: string): History => ({
  past: [],
  present: code,
  future: [],
});
export function commit(history: History, code: string): History {
  if (code === history.present) return history;
  const past = [...history.past, history.present];
  let total = past.reduce(
    (sum, value) => sum + byteSize(value),
    byteSize(code),
  );
  while (past.length > 100 || (total > 25 * 1024 * 1024 && past.length))
    total -= byteSize(past.shift()!);
  return { past, present: code, future: [] };
}
export const undo = (h: History): History =>
  h.past.length
    ? {
        past: h.past.slice(0, -1),
        present: h.past.at(-1)!,
        future: [h.present, ...h.future],
      }
    : h;
export const redo = (h: History): History =>
  h.future.length
    ? {
        past: [...h.past, h.present],
        present: h.future[0],
        future: h.future.slice(1),
      }
    : h;
