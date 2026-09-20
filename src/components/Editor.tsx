import { useEffect, useRef, useState } from "react";
import {
  Braces,
  Upload,
  Undo2,
  Redo2,
  Download,
  Copy,
  WandSparkles,
  Code2,
  ListTree,
  Check,
  ChevronRight,
  ShieldCheck,
  CircleHelp,
  X,
  PanelLeftClose,
  RotateCcw,
  LoaderCircle,
  MousePointer2,
  AlertTriangle,
} from "lucide-react";
import CodeEditor from "./CodeEditor";
import Preview from "./Preview";
import { EXAMPLE } from "../core/example";
import { createHistory, commit, undo, redo } from "../core/history";
import { sanitizeSvg, editAttribute, geometry } from "../core/sanitizer";
import { SvgProcessor } from "../core/worker-client";
import { byteSize, formatBytes, savings, LIMITS } from "../core/types";
import type { SafeDocument, Profile } from "../core/types";
import { downloadSvg } from "../core/exporter";
import s from "./Editor.module.css";
export default function Editor({
  mode = "edit",
}: {
  mode?: "edit" | "optimize" | "view";
}) {
  const [history, setHistory] = useState(() => createHistory(EXAMPLE));
  const [original, setOriginal] = useState(EXAMPLE),
    [originalSafe, setOriginalSafe] = useState<SafeDocument | null>(null),
    [valid, setValid] = useState<SafeDocument | null>(null),
    [candidate, setCandidate] = useState<SafeDocument | null>(null);
  const [name, setName] = useState("orbita.svg"),
    [saved, setSaved] = useState(EXAMPLE),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(true),
    [validDraft, setValidDraft] = useState(false);
  const [selected, setSelected] = useState("0"),
    [leftTab, setLeftTab] = useState<"code" | "tree">(
      mode === "view" ? "tree" : "code",
    ),
    [mobileTab, setMobileTab] = useState("preview"),
    [profile, setProfile] = useState<Profile>("conservative"),
    [compare, setCompare] = useState(false),
    [retry, setRetry] = useState(0);
  const [leftWidth, setLeftWidth] = useState(33),
    [rightWidth, setRightWidth] = useState(252);
  const processor = useRef<SvgProcessor | null>(null),
    revision = useRef(0),
    fileInput = useRef<HTMLInputElement>(null),
    pasteDialog = useRef<HTMLDialogElement>(null),
    pasteInput = useRef<HTMLTextAreaElement>(null),
    main = useRef<HTMLDivElement>(null);
  useEffect(() => {
    processor.current = new SvgProcessor();
    return () => processor.current?.cancel();
  }, []);
  useEffect(() => {
    const rev = ++revision.current;
    processor.current?.cancel();
    setBusy(true);
    setValidDraft(false);
    setCandidate(null);
    setCompare(false);
    const timer = setTimeout(() => {
      if (rev !== revision.current) return;
      processor
        .current!.run(history.present, rev)
        .then((code) => {
          if (rev !== revision.current) return;
          const next = sanitizeSvg(code);
          setValid(next);
          setValidDraft(true);
          setError("");
          if (history.present === original) setOriginalSafe(next);
          setSelected((key) =>
            next.nodes.some((n) => n.key === key) ? key : "0",
          );
        })
        .catch((err) => {
          if (rev === revision.current) setError(err.message);
        })
        .finally(() => {
          if (rev === revision.current) setBusy(false);
        });
    }, 300);
    return () => clearTimeout(timer);
  }, [history.present, original, retry]);
  const dirty = history.present !== saved;
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  const invalidate = () => {
    ++revision.current;
    processor.current?.cancel();
    setValidDraft(false);
    setBusy(true);
    setNotice("");
    setCandidate(null);
  };
  const change = (code: string) => {
    if (code === history.present) {
      setCandidate(null);
      setCompare(false);
      setNotice("O documento já contém esse resultado.");
      return;
    }
    invalidate();
    setHistory((h) => commit(h, code));
  };
  const step = (direction: "undo" | "redo") => {
    invalidate();
    setHistory((h) => (direction === "undo" ? undo(h) : redo(h)));
  };
  const importCode = (code: string, fileName = "desenho.svg") => {
    if (byteSize(code) > LIMITS.bytes) {
      setNotice("O arquivo excede o limite de 5 MiB.");
      return;
    }
    if (
      dirty &&
      !window.confirm(
        "Há alterações não exportadas. Abrir outro SVG e descartar esta sessão?",
      )
    )
      return;
    invalidate();
    setHistory(createHistory(code));
    setOriginal(code);
    setOriginalSafe(null);
    setSaved(code);
    setName(fileName);
    setSelected("0");
    setRetry((r) => r + 1);
  };
  const openFile = async (file?: File) => {
    if (!file) return;
    if (!/\.svg$/i.test(file.name)) {
      setNotice("Escolha um arquivo com extensão .svg.");
      return;
    }
    if (file.size > LIMITS.bytes) {
      setNotice("O arquivo excede o limite de 5 MiB.");
      return;
    }
    try {
      importCode(await file.text(), file.name);
    } catch {
      setNotice("Não foi possível ler o arquivo. Tente novamente.");
    }
  };
  const optimize = async () => {
    if (!valid || !validDraft) return;
    const rev = ++revision.current;
    setBusy(true);
    setNotice("");
    try {
      const code = await processor.current!.run(
        valid.code,
        rev,
        "optimize",
        profile,
      );
      if (rev !== revision.current) return;
      const next = sanitizeSvg(code);
      setCandidate(next);
      setCompare(true);
      setNotice("Otimização pronta. Compare o resultado antes de aplicar.");
    } catch (err) {
      if (rev === revision.current) setNotice((err as Error).message);
    } finally {
      if (rev === revision.current) setBusy(false);
    }
  };
  const exportCode = async (action: "copy" | "download") => {
    if (!validDraft || !valid) return;
    const rev = ++revision.current;
    setBusy(true);
    try {
      const checked = await processor.current!.run(
        (candidate ?? valid).code,
        rev,
      );
      if (rev !== revision.current) return;
      const safe = sanitizeSvg(checked);
      if (action === "copy") {
        if (!navigator.clipboard)
          throw new Error("Cópia indisponível. Use o download do SVG.");
        await navigator.clipboard.writeText(safe.code);
      } else downloadSvg(safe.code, name);
      if (rev === revision.current) {
        setSaved(history.present);
        setNotice(
          action === "copy"
            ? "Código seguro copiado."
            : "Download do SVG preparado.",
        );
      }
    } catch (err) {
      if (rev === revision.current)
        setNotice(`Falha ao exportar: ${(err as Error).message}`);
    } finally {
      if (rev === revision.current) setBusy(false);
    }
  };
  const current = valid?.nodes.find((n) => n.key === selected),
    result = candidate ?? valid;
  const resize = (side: "left" | "right", clientX: number) => {
    const rect = main.current?.getBoundingClientRect();
    if (!rect) return;
    if (side === "left")
      setLeftWidth(
        Math.max(22, Math.min(48, ((clientX - rect.left) / rect.width) * 100)),
      );
    else setRightWidth(Math.max(220, Math.min(360, rect.right - clientX)));
  };
  const splitter = (side: "left" | "right") => (
    <div
      className={s.splitter}
      role="separator"
      aria-label={
        side === "left" ? "Largura do código" : "Largura das propriedades"
      }
      aria-orientation="vertical"
      aria-valuenow={side === "left" ? Math.round(leftWidth) : rightWidth}
      aria-valuemin={side === "left" ? 22 : 220}
      aria-valuemax={side === "left" ? 48 : 360}
      tabIndex={0}
      onKeyDown={(e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const delta = e.key === "ArrowRight" ? 1 : -1;
        if (side === "left")
          setLeftWidth((v) => Math.max(22, Math.min(48, v + delta)));
        else setRightWidth((v) => Math.max(220, Math.min(360, v - delta * 10)));
      }}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          resize(side, e.clientX);
      }}
      onPointerUp={(e) => e.currentTarget.releasePointerCapture(e.pointerId)}
    />
  );
  return (
    <section
      className={s.editor}
      aria-label="Editor SVG"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length !== 1)
          setNotice("Abra um arquivo SVG por vez.");
        else void openFile(e.dataTransfer.files[0]);
      }}
    >
      <input
        ref={fileInput}
        type="file"
        accept=".svg,image/svg+xml"
        className={s.hidden}
        onChange={(e) => {
          void openFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className={s.toolbar}>
        <div className={s.fileGroup}>
          <span className={s.fileIcon}>
            <Braces size={18} />
          </span>
          <span>
            {name}
            <small>{dirty ? "Alterações na sessão" : "Documento local"}</small>
          </span>
          <span className={s.version}>SVG</span>
        </div>
        <div className={s.actions}>
          <button onClick={() => fileInput.current?.click()}>
            <Upload size={15} />
            <span>Abrir SVG</span>
          </button>
          <button
            onClick={() => pasteDialog.current?.showModal()}
            title="Colar código"
          >
            <Code2 size={15} />
            <span>Colar</span>
          </button>
          <i />
          <button
            aria-label="Desfazer"
            title="Desfazer (Ctrl/Cmd+Z)"
            disabled={!history.past.length}
            onClick={() => step("undo")}
          >
            <Undo2 size={16} />
          </button>
          <button
            aria-label="Refazer"
            disabled={!history.future.length}
            onClick={() => step("redo")}
          >
            <Redo2 size={16} />
          </button>
          <i />
          <button
            className={s.primary}
            disabled={!validDraft || busy}
            onClick={() => void exportCode("download")}
          >
            <Download size={15} />
            Exportar SVG
          </button>
        </div>
      </div>
      <div
        className={s.mobileTabs}
        role="tablist"
        aria-label="Painéis do editor"
      >
        {[
          ["code", "Código"],
          ["preview", "Preview"],
          ["properties", "Propriedades"],
        ].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={mobileTab === id}
            onClick={() => setMobileTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        ref={main}
        className={s.workspace}
        style={
          {
            "--left-width": `${leftWidth}%`,
            "--right-width": `${rightWidth}px`,
          } as React.CSSProperties
        }
      >
        <div
          className={`${s.codePanel} ${mobileTab === "code" ? s.activePanel : ""}`}
        >
          <div className={s.panelHeader}>
            <div className={s.tabs}>
              <button
                aria-pressed={leftTab === "code"}
                onClick={() => setLeftTab("code")}
              >
                <Code2 size={14} />
                Código
              </button>
              <button
                aria-pressed={leftTab === "tree"}
                onClick={() => setLeftTab("tree")}
              >
                <ListTree size={14} />
                Estrutura
              </button>
            </div>
            <PanelLeftClose size={14} />
          </div>
          {leftTab === "code" ? (
            <CodeEditor
              value={history.present}
              onChange={change}
              onUndo={() => {
                if (history.past.length) step("undo");
              }}
              onRedo={() => {
                if (history.future.length) step("redo");
              }}
            />
          ) : (
            <div className={s.tree} aria-label="Elementos SVG">
              {valid?.nodes.map((n) => (
                <button
                  key={n.key}
                  disabled={!validDraft || busy}
                  aria-pressed={selected === n.key}
                  style={{ paddingLeft: 12 + Math.min(n.depth, 8) * 14 }}
                  onClick={() => {
                    setSelected(n.key);
                    setMobileTab("properties");
                  }}
                >
                  <ChevronRight size={12} />
                  <span>&lt;{n.label}&gt;</span>
                </button>
              ))}
            </div>
          )}
          <div className={s.codeFooter}>
            <span>XML</span>
            <span>UTF-8</span>
            <span>{history.present.split("\n").length} linhas</span>
          </div>
        </div>
        {splitter("left")}
        <div
          className={`${s.previewPanel} ${mobileTab === "preview" ? s.activePanel : ""}`}
        >
          <div className={s.panelHeader}>
            <span className={s.panelTitle}>
              <MousePointer2 size={14} />
              Visualização
            </span>
            <button
              className={s.compareToggle}
              aria-pressed={compare}
              disabled={!originalSafe || !valid}
              onClick={() => setCompare((v) => !v)}
            >
              Comparar <span className={s.toggle} />
            </button>
          </div>
          {compare && originalSafe && result ? (
            <div className={s.comparison}>
              <div>
                <div className={s.compareLabel}>Original sanitizado</div>
                <Preview code={originalSafe.code} label="Original sanitizado" />
              </div>
              <div>
                <div className={s.compareLabel}>
                  {candidate ? "Resultado otimizado" : "Versão atual"}
                </div>
                <Preview code={result.code} label="Resultado SVG" />
              </div>
            </div>
          ) : valid ? (
            <Preview code={(candidate ?? valid).code} />
          ) : (
            <div className={s.empty}>
              <Braces size={40} />
              <p>Seu SVG aparece aqui</p>
              <small>Abra um arquivo ou cole o código para começar.</small>
            </div>
          )}
          <div className={s.previewFooter}>
            <span className={s.dot} />
            {busy
              ? "Processando…"
              : validDraft
                ? "Preview seguro e atualizado"
                : "Exibindo o último preview válido"}
            <span className={s.dimensions}>
              {valid?.width} × {valid?.height}
            </span>
          </div>
        </div>
        {splitter("right")}
        <aside
          className={`${s.properties} ${mobileTab === "properties" ? s.activePanel : ""}`}
        >
          <div className={s.panelHeader}>
            <span className={s.panelTitle}>Propriedades</span>
            <CircleHelp size={14} />
          </div>
          <div className={s.propertyContent}>
            <div className={s.sectionLabel}>
              DOCUMENTO <span>SVG</span>
            </div>
            <dl className={s.metadata}>
              <div>
                <dt>Dimensões</dt>
                <dd>
                  {valid?.width ?? "—"} × {valid?.height ?? "—"}
                </dd>
              </div>
              <div>
                <dt>Elementos</dt>
                <dd>{valid?.nodes.length ?? "—"}</dd>
              </div>
              <div>
                <dt>viewBox</dt>
                <dd>{valid?.viewBox ?? "—"}</dd>
              </div>
            </dl>
            <div className={s.divider} />
            <div className={s.sectionLabel}>ELEMENTO SELECIONADO</div>
            <select
              aria-label="Selecionar elemento"
              value={selected}
              disabled={!validDraft || busy}
              onChange={(e) => setSelected(e.target.value)}
            >
              {valid?.nodes.map((n) => (
                <option key={n.key} value={n.key}>
                  {"· ".repeat(Math.min(n.depth, 4))}
                  {n.label}
                </option>
              ))}
            </select>
            {current && geometry[current.tag] ? (
              <div className={s.fields} key={`${selected}-${valid?.code}`}>
                {[
                  ...geometry[current.tag],
                  ...(current.tag === "svg"
                    ? []
                    : [
                        "fill",
                        "stroke",
                        "stroke-width",
                        "opacity",
                        "transform",
                      ]),
                ].map((attr) => (
                  <label key={attr}>
                    {attr}
                    <input
                      aria-label={`Atributo ${attr}`}
                      defaultValue={current.attributes[attr] ?? ""}
                      placeholder="—"
                      disabled={!validDraft || busy}
                      onBlur={(e) => {
                        if (e.target.value === (current.attributes[attr] ?? ""))
                          return;
                        try {
                          change(
                            editAttribute(
                              valid!.code,
                              selected,
                              attr,
                              e.target.value,
                            ),
                          );
                        } catch (err) {
                          setNotice((err as Error).message);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                  </label>
                ))}
              </div>
            ) : (
              <p className={s.help}>
                Este elemento pode ser editado pelo código.
              </p>
            )}
            <div className={s.divider} />
            <div className={s.sectionLabel}>
              OTIMIZAÇÃO <WandSparkles size={13} />
            </div>
            <label className={s.selectLabel}>
              Perfil
              <select
                value={profile}
                onChange={(e) => setProfile(e.target.value as Profile)}
              >
                <option value="conservative">Conservador</option>
                <option value="aggressive">Agressivo</option>
              </select>
            </label>
            <p className={s.help}>
              {profile === "conservative"
                ? "Limpa o código, preservando a precisão e a estrutura do desenho."
                : "Simplifica formas e arredonda valores. Pode alterar detalhes visuais; compare antes de aplicar."}
            </p>
            <button
              className={`${s.optimizeButton} ${s.primary}`}
              disabled={!validDraft || busy}
              onClick={() => void optimize()}
            >
              <WandSparkles size={15} />
              Otimizar SVG
            </button>
            {candidate && (
              <div className={s.candidateActions}>
                <button onClick={() => change(candidate.code)}>
                  <Check size={14} />
                  Aplicar
                </button>
                <button
                  onClick={() => {
                    setCandidate(null);
                    setCompare(false);
                  }}
                >
                  Descartar
                </button>
              </div>
            )}
            <button
              className={s.copyButton}
              disabled={!validDraft || busy}
              onClick={() => void exportCode("copy")}
            >
              <Copy size={14} />
              Copiar código seguro
            </button>
          </div>
        </aside>
      </div>
      <div className={s.statusBar}>
        <span className={s.statusValid}>
          {busy ? (
            <LoaderCircle size={14} className={s.spin} />
          ) : validDraft ? (
            <Check size={14} />
          ) : (
            <AlertTriangle size={14} />
          )}{" "}
          {busy
            ? "Processando"
            : validDraft
              ? "SVG válido"
              : "Revisão necessária"}
        </span>
        <span>
          Original <b>{formatBytes(byteSize(original))}</b>
        </span>
        <span>
          Sanitizado{" "}
          <b>{originalSafe ? formatBytes(originalSafe.bytes) : "—"}</b>
        </span>
        <span>
          Resultado <b>{result ? formatBytes(result.bytes) : "—"}</b>
        </span>
        {candidate && valid && (
          <span className={s.saving}>
            {savings(valid.bytes, candidate.bytes).toFixed(1)}% de economia na
            otimização
          </span>
        )}
        <button
          className={s.restore}
          onClick={() => change(original)}
          disabled={history.present === original}
        >
          <RotateCcw size={12} />
          Restaurar original
        </button>
      </div>
      {(error || notice || busy) && (
        <div
          className={`${s.message} ${error ? s.error : ""}`}
          role={error ? "alert" : "status"}
        >
          <span>
            {error ||
              notice ||
              (busy ? "Validando o documento com segurança…" : "")}
          </span>
          {busy ? (
            <button
              onClick={() => {
                ++revision.current;
                processor.current?.cancel();
                setBusy(false);
                setNotice("Processamento cancelado.");
              }}
            >
              Cancelar
            </button>
          ) : error || !validDraft ? (
            <button onClick={() => setRetry((v) => v + 1)}>
              Validar novamente
            </button>
          ) : (
            <button aria-label="Fechar mensagem" onClick={() => setNotice("")}>
              <X size={14} />
            </button>
          )}
        </div>
      )}
      {!!valid?.warnings.length && (
        <details className={s.warnings}>
          <summary>
            <ShieldCheck size={14} />
            {valid.warnings.length} aviso(s) de compatibilidade e segurança
          </summary>
          <ul>
            {valid.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p>
            O arquivo original é preservado. Preview e exportação usam a versão
            sanitizada.
          </p>
        </details>
      )}
      <dialog ref={pasteDialog} className={s.dialog}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            importCode(pasteInput.current?.value ?? "");
            pasteDialog.current?.close();
          }}
        >
          <h2>Colar código SVG</h2>
          <p>O código será validado antes de aparecer no preview.</p>
          <textarea
            ref={pasteInput}
            aria-label="Código para importar"
            placeholder={'<svg xmlns="http://www.w3.org/2000/svg">…</svg>'}
            required
          />
          <div>
            <button type="button" onClick={() => pasteDialog.current?.close()}>
              Cancelar
            </button>
            <button className={s.primary} type="submit">
              Abrir código
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
