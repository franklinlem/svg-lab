import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
} from "@codemirror/view";
import { indentWithTab, defaultKeymap } from "@codemirror/commands";
import {
  syntaxHighlighting,
  HighlightStyle,
  bracketMatching,
} from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { xml } from "@codemirror/lang-xml";
interface Props {
  value: string;
  onChange: (code: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}
export default function CodeEditor(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    editor = useRef<EditorView | null>(null),
    latest = useRef(props),
    external = useRef(false);
  latest.current = props;
  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          lineNumbers(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          drawSelection(),
          bracketMatching(),
          xml(),
          syntaxHighlighting(
            HighlightStyle.define([
              { tag: tags.tagName, color: "var(--code-tag)" },
              { tag: tags.attributeName, color: "var(--code-attr)" },
              { tag: tags.attributeValue, color: "var(--code-string)" },
              { tag: tags.string, color: "var(--code-string)" },
              { tag: tags.comment, color: "var(--muted)" },
              { tag: tags.angleBracket, color: "var(--muted)" },
            ]),
          ),
          keymap.of([
            {
              key: "Mod-z",
              run: () => {
                latest.current.onUndo();
                return true;
              },
            },
            {
              key: "Mod-Shift-z",
              run: () => {
                latest.current.onRedo();
                return true;
              },
            },
            {
              key: "Mod-y",
              run: () => {
                latest.current.onRedo();
                return true;
              },
            },
            ...defaultKeymap,
            indentWithTab,
          ]),
          EditorView.contentAttributes.of({
            "aria-label": "Código SVG",
            spellcheck: "false",
          }),
          EditorView.lineWrapping,
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !external.current)
              latest.current.onChange(update.state.doc.toString());
          }),
          EditorView.theme({
            "&": {
              height: "100%",
              fontSize: "12px",
              background: "transparent",
              color: "var(--text)",
            },
            ".cm-scroller": { fontFamily: "var(--mono)", overflow: "auto" },
            ".cm-content": { padding: "18px 0", minHeight: "100%" },
            ".cm-gutters": {
              background: "transparent",
              color: "var(--muted)",
              border: "none",
              paddingRight: "12px",
            },
            ".cm-activeLine,.cm-activeLineGutter": {
              background: "var(--hover)",
            },
            ".cm-cursor": { borderLeftColor: "var(--accent)" },
            "&.cm-focused .cm-selectionBackground,.cm-selectionBackground": {
              background: "var(--selection)",
            },
            "&.cm-focused": { outline: "none" },
          }),
        ],
      }),
    });
    editor.current = view;
    return () => {
      view.destroy();
      editor.current = null;
    };
  }, []);
  useEffect(() => {
    const view = editor.current;
    if (view && view.state.doc.toString() !== props.value) {
      external.current = true;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: props.value },
      });
      external.current = false;
    }
  }, [props.value]);
  return <div ref={host} className="codeMirrorHost" />;
}
