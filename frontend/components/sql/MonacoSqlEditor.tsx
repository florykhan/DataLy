"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { BeforeMount, OnMount } from "@monaco-editor/react";
import type * as MonacoEditor from "monaco-editor";
import { 
    PG_KEYWORDS,
    PG_TYPES,
    PG_FUNCTIONS,
    PG_SNIPPETS
} from "@/components/sql/completions/postgres";

const Editor = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => (
    <div className="min-h-[280px] rounded-lg border border-surface-border bg-slate-950 p-4 font-mono text-sm text-slate-500">
      Loading editor...
    </div>
  ),
});

declare global {
  interface Window {
    __datalyPgSqlCompletionsRegistered?: boolean;
  }
}

type Monaco = Parameters<BeforeMount>[0];

type MonacoSqlEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  disabled?: boolean;
};


function completionRange(
  model: MonacoEditor.editor.ITextModel,
  position: MonacoEditor.Position,
): MonacoEditor.IRange {
  const word = model.getWordUntilPosition(position);

  return {
    startLineNumber: position.lineNumber,
    endLineNumber: position.lineNumber,
    startColumn: word.startColumn,
    endColumn: word.endColumn,
  };
}

function plainItems(
  monaco: Monaco,
  labels: string[],
  kind: MonacoEditor.languages.CompletionItemKind,
  detail: string,
  range: MonacoEditor.IRange,
  sortPrefix: string,
): MonacoEditor.languages.CompletionItem[] {
  return labels.map((label) => ({
    label,
    kind,
    detail,
    insertText: label,
    range,
    sortText: `${sortPrefix}_${label}`,
  }));
}

function registerPostgresCompletions(monaco: Monaco) {
  if (window.__datalyPgSqlCompletionsRegistered) return;

  monaco.languages.registerCompletionItemProvider("sql", {
    triggerCharacters: [" ", ".", "(", ",", "\n", '"', "'"],
    provideCompletionItems(
        model: MonacoEditor.editor.ITextModel,
        position: MonacoEditor.Position,
      ): MonacoEditor.languages.ProviderResult<MonacoEditor.languages.CompletionList> {
      const range = completionRange(model, position);

      return {
        suggestions: [
          ...plainItems(
            monaco,
            PG_KEYWORDS,
            monaco.languages.CompletionItemKind.Keyword,
            "PostgreSQL keyword",
            range,
            "1",
          ),
          ...PG_SNIPPETS.map((snippet, index) => ({
            label: snippet.label,
            kind: monaco.languages.CompletionItemKind.Snippet,
            detail: snippet.detail,
            insertText: snippet.insertText,
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range,
            sortText: `0_${index}`,
          })),
          ...plainItems(
            monaco,
            PG_FUNCTIONS,
            monaco.languages.CompletionItemKind.Function,
            "PostgreSQL function",
            range,
            "2",
          ).map((item) => ({
            ...item,
            insertText: `${item.label}($1)`,
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          })),
          ...plainItems(
            monaco,
            PG_TYPES,
            monaco.languages.CompletionItemKind.TypeParameter,
            "PostgreSQL data type",
            range,
            "3",
          ),
        ],
      };
    },
  });

  window.__datalyPgSqlCompletionsRegistered = true;
}

export function MonacoSqlEditor({
  value,
  onChange,
  onRun,
  disabled = false,
}: MonacoSqlEditorProps) {
  const onRunRef = useRef(onRun);
  const disabledRef = useRef(disabled);
  const editorRef = useRef<MonacoEditor.editor.IStandaloneCodeEditor | null>(null);
  const lastValueRef = useRef(value);

  useEffect(() => {
    onRunRef.current = onRun;
    disabledRef.current = disabled;
  }, [onRun, disabled]);

  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();

    if (!editor || !model) return;
    if (value === lastValueRef.current) return;
    if (model.getValue() === value) {
      lastValueRef.current = value;
      return;
    }

    const selection = editor.getSelection();

    editor.setValue(value);
    lastValueRef.current = value;

    if (selection) {
      editor.setSelection(model.validateRange(selection));
    }
  }, [value]);

  const beforeMount: BeforeMount = (monaco) => {
    registerPostgresCompletions(monaco);

    monaco.editor.defineTheme("dataly-sql-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "34d399", fontStyle: "bold" },
        { token: "string", foreground: "fbbf24" },
        { token: "number", foreground: "93c5fd" },
        { token: "comment", foreground: "64748b", fontStyle: "italic" },
      ],
      colors: {
        "editor.background": "#020617",
        "editor.foreground": "#d1d5db",
        "editorCursor.foreground": "#34d399",
        "editor.selectionBackground": "#064e3b99",
        "editor.lineHighlightBackground": "#0f172a",
      },
    });
  };

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    lastValueRef.current = editor.getValue();

    const triggerSuggestIfEmpty = () => {
      const model = editor.getModel();

      if (!model || disabledRef.current || model.getValue().trim().length > 0) {
        return;
      }

      window.requestAnimationFrame(() => {
        editor.trigger("dataly", "editor.action.triggerSuggest", {});
      });
    };

    // const focusDisposable = editor.onDidFocusEditorText(triggerSuggestIfEmpty);
    const changeDisposable = editor.onDidChangeModelContent(triggerSuggestIfEmpty);

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (!disabledRef.current) onRunRef.current?.();
    });

    editor.onDidDispose(() => {
      editorRef.current = null;
    //   focusDisposable.dispose();
      changeDisposable.dispose();
    });

    triggerSuggestIfEmpty();
    editor.focus();
  };

  return (
    <div className="overflow-hidden rounded-lg border border-surface-border bg-slate-950">
      <Editor
        height="280px"
        language="sql"
        theme="dataly-sql-dark"
        defaultValue={value}
        beforeMount={beforeMount}
        onMount={onMount}
        onChange={(nextValue) => {
          const next = nextValue ?? "";
          lastValueRef.current = next;
          onChange(next);
        }}
        options={{
          automaticLayout: true,
          minimap: { enabled: false },
          fontSize: 14,
          lineHeight: 22,
          padding: { top: 16, bottom: 16 },
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 2,
          readOnly: disabled,
          contextmenu: true,
          quickSuggestions: { other: true, comments: false, strings: false },
          quickSuggestionsDelay: 50,
          suggestOnTriggerCharacters: false,
          tabCompletion: "on",
          suggestSelection: "first",
          parameterHints: { enabled: true },
        }}
      />
    </div>
  );
}
