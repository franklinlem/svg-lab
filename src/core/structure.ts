import { SaxesParser } from "saxes";
import { LIMITS, byteSize } from "./types";
export function checkStructure(code: string): void {
  if (byteSize(code) > LIMITS.bytes)
    throw new Error("O SVG excede o limite de 5 MiB.");
  if (!code.trim()) throw new Error("Cole ou abra um código SVG para começar.");
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(code))
    throw new Error("DTDs e entidades não são permitidas.");
  let depth = 0,
    count = 0;
  const parser = new SaxesParser({ xmlns: true });
  parser.on("error", () => {
    throw new Error(
      "XML inválido. Confira o fechamento das tags e os atributos.",
    );
  });
  parser.on("opentag", (tag) => {
    if (++count > LIMITS.elements)
      throw new Error("O SVG excede o limite de 10 mil elementos.");
    if (++depth > LIMITS.depth)
      throw new Error("O SVG excede a profundidade máxima de 64 níveis.");
    if (
      count === 1 &&
      (tag.local !== "svg" ||
        (tag.uri && tag.uri !== "http://www.w3.org/2000/svg"))
    )
      throw new Error("O documento precisa ter uma raiz SVG válida.");
  });
  parser.on("closetag", () => {
    depth--;
  });
  parser.write(code).close();
  if (!count) throw new Error("Não foi encontrado um elemento SVG.");
}
