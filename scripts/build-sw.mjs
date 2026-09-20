import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory() ? walk(`${dir}/${e.name}`) : `${dir}/${e.name}`,
      ),
    )
  ).flat();
}
const files = (await walk("dist")).filter(
  (f) => !f.endsWith("/sw.js") && !f.includes("/.") && !f.endsWith(".map"),
);
const digest = createHash("sha256");
for (const file of files.sort()) digest.update(await readFile(file));
const version = digest.digest("hex").slice(0, 12);
const urls = files.map((f) =>
  f.replace(/^dist/, "").replace(/\/index\.html$/, "/"),
);
const sw = `const CACHE='svg-lab-${version}';const ASSETS=${JSON.stringify(urls)};const ALLOWED=new Set(ASSETS);self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('svg-lab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('message',event=>{if(event.data==='ACTIVATE')self.skipWaiting()});self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||!ALLOWED.has(url.pathname))return;event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.pathname))||fetch(event.request)))});`;
await writeFile("dist/sw.js", sw);
console.log(`Offline cache ${version}: ${urls.length} resources`);
