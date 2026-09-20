export type Profile = "conservative" | "aggressive";
export interface Diagnostic {
  message: string;
  kind: "warning" | "error";
}
export interface SvgNode {
  key: string;
  tag: string;
  label: string;
  depth: number;
  attributes: Record<string, string>;
}
export interface SafeDocument {
  code: string;
  nodes: SvgNode[];
  width: string;
  height: string;
  viewBox: string;
  bytes: number;
  warnings: string[];
}
export type WorkerRequest = {
  id: number;
  revision: number;
  code: string;
  kind: "validate" | "optimize";
  profile?: Profile;
};
export type WorkerResponse = {
  id: number;
  revision: number;
  code?: string;
  error?: string;
};
export const LIMITS = {
  bytes: 5 * 1024 * 1024,
  elements: 10_000,
  depth: 64,
  timeout: 5_000,
};
export const byteSize = (text: string) => new TextEncoder().encode(text).length;
export const formatBytes = (size: number) =>
  size < 1024
    ? `${size} B`
    : size < 1024 ** 2
      ? `${(size / 1024).toFixed(1)} KB`
      : `${(size / 1024 ** 2).toFixed(2)} MB`;
export const savings = (before: number, after: number) =>
  before > 0 ? (1 - after / before) * 100 : 0;
