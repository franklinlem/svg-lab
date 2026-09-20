export const EXAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <title>Órbita — exemplo do SVG Lab</title>
  <defs>
    <linearGradient id="orbit" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#c1f178"/>
      <stop offset="100%" stop-color="#76b83f"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="url(#orbit)" stroke-width="24">
    <ellipse cx="200" cy="200" rx="154" ry="62" transform="rotate(-45 200 200)"/>
    <ellipse cx="200" cy="200" rx="154" ry="62" transform="rotate(45 200 200)"/>
  </g>
  <circle cx="200" cy="200" r="32" fill="#d8ff9f"/>
  <circle cx="310" cy="90" r="14" fill="#f4f6ec"/>
</svg>`;
