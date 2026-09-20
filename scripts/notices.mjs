import { readFile, readdir, writeFile } from "node:fs/promises";
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
let out =
  "SVG Lab — Third-party license notices\nGenerated from installed production dependencies. Build-only packages may also be listed.\n";
for (const [path, p] of Object.entries(lock.packages)) {
  if (!path || p.dev) continue;
  let names;
  try {
    names = await readdir(path);
  } catch {
    continue;
  }
  const licenses = names.filter((n) =>
    /^licen[sc]e(?:\.|$)|^copying(?:\.|$)|^notice(?:\.|$)/i.test(n),
  );
  for (const file of licenses) {
    try {
      out += `\n\n===== ${path.split("node_modules/").at(-1)} ${p.version} — ${file} =====\n${await readFile(`${path}/${file}`, "utf8")}`;
    } catch {}
  }
}
await writeFile("public/THIRD_PARTY_NOTICES.txt", out);
