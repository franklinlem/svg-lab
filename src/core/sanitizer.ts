import DOMPurify from "dompurify";
import { byteSize } from "./types";
import type { SafeDocument, SvgNode } from "./types";
const NS = "http://www.w3.org/2000/svg";
const tags = [
  "svg",
  "g",
  "defs",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "title",
  "desc",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
];
export const geometry: Record<string, string[]> = {
  svg: ["width", "height", "viewBox"],
  g: [],
  path: ["d"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  polyline: ["points"],
  polygon: ["points"],
  text: ["x", "y", "font-size", "text-anchor"],
  tspan: ["x", "y", "dx", "dy", "font-size"],
};
export const presentation = [
  "fill",
  "stroke",
  "stroke-width",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "fill-rule",
  "clip-rule",
  "stroke-dasharray",
  "stroke-dashoffset",
  "transform",
  "color",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "stop-color",
  "stop-opacity",
  "clip-path",
];
const attrs = new Set([
  "id",
  "xmlns",
  "viewBox",
  "preserveAspectRatio",
  "x",
  "y",
  "dx",
  "dy",
  "width",
  "height",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x1",
  "y1",
  "x2",
  "y2",
  "d",
  "points",
  "offset",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "fx",
  "fy",
  "fr",
  "clipPathUnits",
  ...presentation,
]);
const allowedTags = new Set(tags);
const localUrl = /^url\(\s*['"]?#([A-Za-z_][\w.:-]*)['"]?\s*\)$/;
function safeValue(name: string, value: string): boolean {
  if (name === "xmlns") return value === NS;
  if (
    /[\\\u0000-\u001f<>]/.test(value) ||
    /(?:javascript|data|https?|file|vbscript)\s*:|@|\/\*|expression\s*\(|var\s*\(/i.test(
      value,
    )
  )
    return false;
  if (/url\s*\(/i.test(value))
    return (
      ["fill", "stroke", "clip-path"].includes(name) && localUrl.test(value)
    );
  if (name === "clip-path") return value === "none";
  return true;
}
/** Call only after the worker's structural validation. Parses into an inert XML document. */
export function sanitizeSvg(code: string): SafeDocument {
  const xml = new DOMParser().parseFromString(code, "image/svg+xml");
  if (
    xml.querySelector("parsererror") ||
    xml.documentElement.localName !== "svg"
  )
    throw new Error("XML inválido. O último preview válido foi preservado.");
  const root = xml.documentElement;
  if (root.namespaceURI && root.namespaceURI !== NS)
    throw new Error("Namespace SVG inválido.");
  const warnings: string[] = [];
  const warn = (message: string) => {
    if (!warnings.includes(message)) warnings.push(message);
  };
  const all = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const el of all) {
    if (el !== root && !root.contains(el)) continue;
    if (
      !allowedTags.has(el.tagName) ||
      (el.namespaceURI && el.namespaceURI !== NS)
    ) {
      warn(`Elemento <${el.tagName}> removido: recurso não suportado.`);
      el.remove();
      continue;
    }
    const style = el.getAttribute("style");
    if (style) {
      for (const declaration of style.split(";")) {
        const colon = declaration.indexOf(":");
        if (colon < 0) continue;
        const name = declaration.slice(0, colon).trim().toLowerCase(),
          value = declaration.slice(colon + 1).trim();
        if (presentation.includes(name) && safeValue(name, value))
          el.setAttribute(name, value);
        else
          warn(
            `Estilo ${name || "desconhecido"} removido pela política de segurança.`,
          );
      }
      el.removeAttribute("style");
      warn("Estilos inline suportados foram convertidos em atributos.");
    }
    for (const attribute of Array.from(el.attributes)) {
      if (
        !attrs.has(attribute.name) ||
        (attribute.namespaceURI && attribute.name !== "xmlns") ||
        !safeValue(attribute.name, attribute.value) ||
        (attribute.name === "xmlns" && attribute.value !== NS)
      ) {
        warn(`Atributo ${attribute.name} removido de <${el.tagName}>.`);
        el.removeAttributeNode(attribute);
      }
    }
  }
  root.setAttributeNS("http://www.w3.org/2000/xmlns/", "xmlns", NS);
  const ids = new Map<string, Element>();
  for (const el of [root, ...root.querySelectorAll("*")]) {
    const id = el.getAttribute("id");
    if (id) {
      if (ids.has(id) || !/^[A-Za-z_][\w.:-]*$/.test(id)) {
        el.removeAttribute("id");
        warn("ID duplicado ou incompatível removido.");
      } else ids.set(id, el);
    }
  }
  for (const el of [root, ...root.querySelectorAll("*")])
    for (const attr of Array.from(el.attributes)) {
      const match = attr.value.match(localUrl);
      if (match) {
        const target = ids.get(match[1]);
        const valid =
          target &&
          (attr.name === "clip-path"
            ? target.tagName === "clipPath"
            : ["linearGradient", "radialGradient"].includes(target.tagName));
        if (!valid || (attr.name === "clip-path" && !!el.closest("clipPath"))) {
          el.removeAttribute(attr.name);
          warn(`Referência local inválida em ${attr.name} removida.`);
        }
      }
    }
  const viewBox = root.getAttribute("viewBox");
  if (viewBox) {
    const values = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (
      values.length !== 4 ||
      values.some((v) => !Number.isFinite(v)) ||
      values[2] <= 0 ||
      values[3] <= 0
    )
      warn(
        "viewBox inválido: use quatro números com largura e altura positivas.",
      );
  }
  if (
    ["width", "height"].some(
      (a) => root.hasAttribute(a) && parseFloat(root.getAttribute(a)!) <= 0,
    )
  )
    warn("Dimensões iguais a zero ou negativas podem esconder o desenho.");
  if (!root.hasAttribute("viewBox"))
    warn(
      "O SVG não define viewBox. Defina-o nas propriedades para melhorar o redimensionamento.",
    );
  const serialized = new XMLSerializer().serializeToString(root);
  const safe = DOMPurify.sanitize(serialized, {
    ALLOWED_TAGS: tags,
    ALLOWED_ATTR: [...attrs],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    NAMESPACE: NS,
    PARSER_MEDIA_TYPE: "application/xhtml+xml",
    RETURN_TRUSTED_TYPE: false,
  });
  if (DOMPurify.removed.some(entry => entry.attribute || (entry.element && entry.element.nodeName.toLowerCase() !== 'template')))
    warn("Conteúdo adicional foi removido durante a sanitização.");
  const final = new DOMParser().parseFromString(safe, "image/svg+xml");
  if (
    final.querySelector("parsererror") ||
    final.documentElement.localName !== "svg"
  )
    throw new Error("Não foi possível produzir um SVG seguro.");
  const nodes: SvgNode[] = [];
  function visit(el: Element, key: string, depth: number) {
    nodes.push({
      key,
      tag: el.tagName,
      label: el.id ? `${el.tagName} #${el.id}` : el.tagName,
      depth,
      attributes: Object.fromEntries(
        Array.from(el.attributes).map((a) => [a.name, a.value]),
      ),
    });
    Array.from(el.children).forEach((child, index) =>
      visit(child, `${key}.${index}`, depth + 1),
    );
  }
  visit(final.documentElement, "0", 0);
  return {
    code: safe,
    nodes,
    bytes: byteSize(safe),
    warnings,
    width: final.documentElement.getAttribute("width") ?? "automática",
    height: final.documentElement.getAttribute("height") ?? "automática",
    viewBox: final.documentElement.getAttribute("viewBox") ?? "não definido",
  };
}
export function editAttribute(
  code: string,
  key: string,
  name: string,
  value: string,
): string {
  if (!attrs.has(name) || !safeValue(name, value))
    throw new Error("Valor de atributo não permitido.");
  const xml = new DOMParser().parseFromString(code, "image/svg+xml");
  let el: Element | undefined = xml.documentElement;
  for (const index of key.split(".").slice(1)) el = el?.children[Number(index)];
  if (!el) throw new Error("Selecione novamente o elemento.");
  if (value.trim()) el.setAttribute(name, value);
  else el.removeAttribute(name);
  return new XMLSerializer().serializeToString(xml.documentElement);
}
export function previewHtml(safeCode: string): string {
  return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;color-scheme:normal}body{display:flex;align-items:center;justify-content:center}svg{display:block;max-width:100%;max-height:100%;width:100%;height:100%}</style></head><body>${safeCode}</body></html>`;
}
