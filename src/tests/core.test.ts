import { describe, it, expect } from "vitest";
import { checkStructure } from "../core/structure";
import { sanitizeSvg, editAttribute, previewHtml } from "../core/sanitizer";
import { optimizeSvg } from "../core/optimizer";
import { createHistory, commit, undo, redo } from "../core/history";
import { byteSize, savings, LIMITS } from "../core/types";
const wrap = (s: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${s}</svg>`;
describe("structure", () => {
  it("accepts valid XML and detects malformed documents", () => {
    expect(() => checkStructure(wrap('<circle r="4"/>'))).not.toThrow();
    for (const code of [
      "<svg><g></svg>",
      "<html/>",
      '<svg xmlns="urn:other"/>',
      "<svg/><svg/>",
      "",
    ])
      expect(() => checkStructure(code)).toThrow();
  });
  it("rejects DTDs, entities, size, node count and depth", () => {
    for (const code of [
      "<!DOCTYPE svg><svg/>",
      '<!ENTITY x "a"><svg/>',
      `<svg>${" ".repeat(LIMITS.bytes)}</svg>`,
      wrap("<g/>".repeat(10001)),
      wrap("<g>".repeat(65) + "</g>".repeat(65)),
    ])
      expect(() => checkStructure(code)).toThrow();
  });
});
describe("SVG policy", () => {
  it("preserves geometry, text and local gradients", () => {
    const safe = sanitizeSvg(
      wrap(
        '<defs><linearGradient id="paint"><stop offset="0" stop-color="red"/></linearGradient></defs><circle cx="50" cy="50" r="10" fill="url(#paint)"/><text x="10" y="20">Olá</text>',
      ),
    );
    expect(safe.code).toContain("linearGradient");
    expect(safe.code).toContain("url(#paint)");
    expect(safe.code).toContain("Olá");
    expect(safe.nodes.some((n) => n.tag === "circle")).toBe(true);
  });
  it.each([
    "<script>alert(1)</script>",
    "<foreignObject><div>bad</div></foreignObject>",
    '<image href="https://evil.test/pixel"/>',
    '<use href="#target"/>',
    '<animate attributeName="fill"/>',
    '<filter id="x"/>',
    '<a href="https://evil.test"><rect/></a>',
    "<style>svg{background:url(https://evil.test)}</style>",
  ])("removes unsupported active content: %s", (payload) => {
    const safe = sanitizeSvg(wrap(payload));
    expect(safe.nodes).toHaveLength(1);
    expect(safe.warnings.length).toBeGreaterThan(0);
  });
  it("blocks namespaces, events and external references", () => {
    const safe = sanitizeSvg(
      wrap(
        '<g xmlns:h="http://www.w3.org/1999/xhtml"><h:script>alert(1)</h:script><rect onclick="alert(1)" fill="url(https://evil.test/x)" style="stroke:red;background:url(https://evil.test)"/></g>',
      ),
    );
    expect(safe.code).not.toMatch(/onclick|evil|alert|background|h:script/);
    expect(safe.code).toContain('stroke="red"');
    expect(safe.warnings.length).toBeGreaterThan(0);
  });
  it("removes broken, duplicate and wrong-type local references", () => {
    const safe = sanitizeSvg(
      wrap(
        '<g id="p"/><g id="p"/><rect fill="url(#p)" clip-path="url(#missing)"/>',
      ),
    );
    expect(safe.code.match(/id="p"/g)).toHaveLength(1);
    expect(safe.code).not.toContain("url(");
  });
  it.each([
    "url(https://bad.test)",
    "u\\72l(https://bad.test)",
    "var(--x)",
    "expression(alert(1))",
    "url(data:text/html,x)",
    "url(#none)",
  ])("rejects paint payload %s", (value) => {
    expect(sanitizeSvg(wrap(`<rect fill="${value}"/>`)).code).not.toContain(
      value,
    );
  });
  it("keeps safe root and sanitization is idempotent", () => {
    const once = sanitizeSvg('<svg><rect width="12" height="13"/></svg>');
    expect(once.code).toContain("xmlns=");
    expect(sanitizeSvg(once.code).code).toBe(once.code);
  });
  it("edits by tree path and rejects unsafe values", () => {
    const doc = wrap('<g><circle r="5"/></g>');
    expect(editAttribute(doc, "0.0.0", "r", "12")).toContain('r="12"');
    expect(() => editAttribute(doc, "0", "onclick", "alert(1)")).toThrow();
    expect(() =>
      editAttribute(doc, "0.0", "fill", "url(https://evil.test)"),
    ).toThrow();
  });
  it("isolates the preview with no scripts, network or navigation", () => {
    const html = previewHtml(wrap(""));
    expect(html).toContain("default-src 'none'");
    expect(html).toContain("form-action 'none'");
    expect(html).toContain("script-src 'none'");
  });
});
describe("optimization and metrics", () => {
  it("preserves conservative precision, ids, dimensions and viewBox", () => {
    const code = wrap(
      '<!-- removable --><path id="curve" d="M0.123456789 0L10.987654321 20"/>',
    );
    const result = optimizeSvg(code, "conservative");
    expect(result).not.toContain("removable");
    for (const value of [
      "0.123456789",
      "10.987654321",
      'id="curve"',
      'width="100"',
      'viewBox="0 0 100 100"',
    ])
      expect(result).toContain(value);
    expect(() => checkStructure(result)).not.toThrow();
  });
  it("produces a safe, valid aggressive result", () => {
    const result = optimizeSvg(
      wrap('<rect x="0" y="0" width="50.123456" height="20" fill="#ff0000"/>'),
      "aggressive",
    );
    expect(() => checkStructure(result)).not.toThrow();
    expect(sanitizeSvg(result).nodes.length).toBeGreaterThan(1);
  });
  it("measures UTF-8 and supports negative savings", () => {
    expect(byteSize("á")).toBe(2);
    expect(savings(100, 80)).toBeCloseTo(20);
    expect(savings(100, 120)).toBeCloseTo(-20);
    expect(savings(0, 0)).toBe(0);
  });
});
describe("history", () => {
  it("undoes and redoes changes, clearing future after a new edit", () => {
    let h = commit(commit(createHistory("a"), "b"), "c");
    h = undo(h);
    expect(h.present).toBe("b");
    expect(redo(h).present).toBe("c");
    h = commit(h, "d");
    expect(h.future).toEqual([]);
    expect(undo(h).present).toBe("b");
  });
  it("bounds history by operations and byte budget", () => {
    let h = createHistory("original");
    for (let i = 0; i < 120; i++) h = commit(h, String(i));
    expect(h.past).toHaveLength(100);
    h = createHistory("x".repeat(5 * 1024 * 1024));
    for (let i = 0; i < 8; i++)
      h = commit(h, `${i}${"x".repeat(5 * 1024 * 1024)}`);
    expect(h.past.length).toBeLessThan(5);
  });
});
