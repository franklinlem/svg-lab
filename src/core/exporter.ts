export function downloadSvg(code: string, name: string) {
  const blob = new Blob([code], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob),
    anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${name.replace(/\.svg$/i, "").replace(/[^\p{L}\p{N}._-]/gu, "-") || "desenho"}-otimizado.svg`;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
