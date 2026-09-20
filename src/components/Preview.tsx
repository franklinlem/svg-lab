import { useMemo, useState } from "react";
import { Minus, Plus, Maximize, Move } from "lucide-react";
import { previewHtml } from "../core/sanitizer";
import s from "./Editor.module.css";
export default function Preview({
  code,
  label = "Visualização SVG segura",
}: {
  code: string;
  label?: string;
}) {
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [background, setBackground] = useState("grid");
  const srcDoc = useMemo(() => previewHtml(code), [code]);
  return (
    <div className={s.previewWrap}>
      <div
        className={`${s.canvas} ${s[background]}`}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            setPan((p) => ({ x: p.x + e.movementX, y: p.y + e.movementY }));
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
      >
        <span className={s.canvasLabel}>SVG · VETOR ESCALÁVEL</span>
        <div
          className={s.artboard}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <iframe title={label} sandbox="" srcDoc={srcDoc} tabIndex={-1} />
        </div>
        <span className={s.panHint}>
          <Move size={12} /> Arraste para mover
        </span>
      </div>
      <div className={s.previewTools}>
        <div className={s.zoomTools}>
          <button
            aria-label="Diminuir zoom"
            onClick={() => setZoom((z) => Math.max(0.1, z - 0.25))}
          >
            <Minus size={15} />
          </button>
          <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
          <button
            aria-label="Aumentar zoom"
            onClick={() => setZoom((z) => Math.min(5, z + 0.25))}
          >
            <Plus size={15} />
          </button>
          <button
            aria-label="Ajustar à tela"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
          >
            <Maximize size={15} />
          </button>
        </div>
        <div className={s.backgrounds} aria-label="Fundo do preview">
          {[
            ["grid", "Quadriculado"],
            ["light", "Claro"],
            ["dark", "Escuro"],
          ].map(([id, title]) => (
            <button
              key={id}
              title={title}
              aria-label={`Fundo ${title.toLowerCase()}`}
              aria-pressed={background === id}
              className={s[id]}
              onClick={() => setBackground(id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
