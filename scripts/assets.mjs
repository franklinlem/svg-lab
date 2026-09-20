import sharp from "sharp";
import { readFile } from "node:fs/promises";
const icon = await readFile("public/icons/favicon.svg");
await Promise.all(
  [192, 512].map((size) =>
    sharp(icon)
      .resize(size, size)
      .png()
      .toFile(`public/icons/icon-${size}.png`),
  ),
);
await sharp({
  create: { width: 512, height: 512, channels: 4, background: "#c1ef87" },
})
  .composite([
    {
      input: await sharp(icon).resize(320, 320).png().toBuffer(),
      gravity: "center",
    },
  ])
  .png()
  .toFile("public/icons/maskable-512.png");
const og = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#111413"/><rect x="80" y="85" width="70" height="70" rx="18" fill="#c1ef87"/><text x="95" y="132" font-size="35" font-family="sans-serif" fill="#17230d">&lt;&gt;</text><text x="175" y="136" font-size="40" font-family="sans-serif" fill="#ebeee7">SVG Lab</text><text x="80" y="300" font-size="66" font-family="sans-serif" fill="#ebeee7">Seu SVG.</text><text x="80" y="385" font-size="66" font-family="sans-serif" fill="#c1ef87">Do código ao pixel.</text><text x="85" y="525" font-size="24" font-family="sans-serif" fill="#9da59a">Editor e otimizador • 100% local • Gratuito</text><g fill="none" stroke="#c1ef87" stroke-width="18"><ellipse cx="930" cy="300" rx="160" ry="58" transform="rotate(-45 930 300)"/><ellipse cx="930" cy="300" rx="160" ry="58" transform="rotate(45 930 300)"/></g></svg>`,
);
await sharp(og).png().toFile("public/og.png");
