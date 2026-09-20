import { readFile, writeFile } from "node:fs/promises";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const rows = await Promise.all(
  Object.entries(lock.packages)
    .filter(([path, p]) => path && !p.dev)
    .map(async ([path, p]) => {
      let meta = {};
      try {
        meta = JSON.parse(await readFile(path + "/package.json", "utf8"));
      } catch {}
      return {
        name: path.split("node_modules/").at(-1),
        version: p.version,
        license: meta.license ?? p.license ?? "Pacote opcional não instalado",
      };
    }),
);
const unique = [
  ...new Map(rows.map((r) => [r.name + "@" + r.version, r])).values(),
].sort((a, b) => a.name.localeCompare(b.name));
await writeFile(
  "docs/licenses.md",
  `# Licenças de dependências\n\nInventário das dependências de produção do lockfile, incluindo ferramentas usadas no build. Os avisos originais permanecem nos respectivos pacotes. O código próprio usa MIT; DOMPurify oferece Apache-2.0 ou MPL-2.0. Libvips (LGPL) é usado pelo Sharp durante o build; seus binários não são distribuídos no site estático. Pacotes opcionais de outras plataformas não instalados não foram incluídos no bundle. Os avisos completos dos pacotes instalados estão em public/THIRD_PARTY_NOTICES.txt.\n\n| Pacote | Versão | Licença declarada |\n| --- | --- | --- |\n${unique.map((r) => `| ${r.name} | ${r.version} | ${r.license.replaceAll("|", " / ")} |`).join("\n")}\n`,
);
console.log([...new Set(unique.map((r) => r.license))]);
