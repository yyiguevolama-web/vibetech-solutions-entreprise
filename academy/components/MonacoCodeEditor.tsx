"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    monaco?: any;
    require?: any;
    MonacoEnvironment?: any;
  }
}

let monacoLoader: Promise<void> | null = null;

function loadMonaco() {
  if (typeof window === "undefined") return Promise.reject(new Error("Navigateur indisponible"));
  if (window.monaco) return Promise.resolve();
  if (monacoLoader) return monacoLoader;
  monacoLoader = new Promise<void>((resolve, reject) => {
    const ready = () => {
      const req = window.require;
      if (!req) return reject(new Error("Chargeur Monaco indisponible"));
      req.config({ paths: { vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs" } });
      req(["vs/editor/editor.main"], () => resolve(), reject);
    };
    if (window.require) { ready(); return; }
    const existing = document.querySelector<HTMLScriptElement>('script[data-vibetech-monaco="true"]');
    if (existing) {
      existing.addEventListener("load", ready, { once: true });
      existing.addEventListener("error", () => reject(new Error("Impossible de charger Monaco")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs/loader.min.js";
    script.async = true;
    script.dataset.vibetechMonaco = "true";
    script.onload = ready;
    script.onerror = () => reject(new Error("Impossible de charger Monaco depuis le CDN"));
    document.head.appendChild(script);
  });
  return monacoLoader;
}

type Props = {
  value: string;
  language: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  fill?: boolean;
};

const languageMap: Record<string, string> = {
  html: "html", css: "css", js: "javascript", python: "python",
  java: "java", c: "c", cpp: "cpp", sql: "sql"
};

export default function MonacoCodeEditor({ value, language, onChange, onRun, fill = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const initialValue = useRef(value);

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  useEffect(() => { onRunRef.current = onRun; }, [onRun]);

  useEffect(() => {
    let cancelled = false;
    loadMonaco().then(() => {
      if (cancelled || !host.current || editor.current) return;
      const instance = window.monaco.editor.create(host.current, {
        value: initialValue.current,
        language: languageMap[language] || "plaintext",
        theme: "vs-dark",
        automaticLayout: true,
        minimap: { enabled: true },
        fontSize: 13,
        lineHeight: 21,
        tabSize: 2,
        insertSpaces: true,
        wordWrap: "off",
        scrollBeyondLastLine: false,
        roundedSelection: true,
        padding: { top: 14, bottom: 14 },
        suggestOnTriggerCharacters: true,
        quickSuggestions: true,
        formatOnPaste: true,
        formatOnType: true
      });
      editor.current = instance;
      instance.onDidChangeModelContent(() => onChangeRef.current(instance.getValue()));
      instance.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, () => onRunRef.current?.());
    }).catch(() => {
      if (host.current) host.current.innerHTML = '<div style="padding:18px;color:#f0c27b;font:12px/1.6 system-ui">Monaco n’a pas pu être chargé. Vérifie la connexion internet puis recharge cette page.</div>';
    });
    return () => {
      cancelled = true;
      if (editor.current) { editor.current.dispose(); editor.current = null; }
    };
  }, []);

  useEffect(() => {
    if (!editor.current) return;
    const model = editor.current.getModel();
    const nextLanguage = languageMap[language] || "plaintext";
    if (model && window.monaco) window.monaco.editor.setModelLanguage(model, nextLanguage);
  }, [language]);

  useEffect(() => {
    if (!editor.current) return;
    const current = editor.current.getValue();
    if (current !== value) editor.current.setValue(value);
  }, [value]);

  return <div ref={host} aria-label="Éditeur Monaco" role="region" style={{ width: "100%", height: fill ? "100%" : 340, minHeight: fill ? 0 : 260, flex: fill ? "1 1 auto" : "0 0 auto", background: "#1e1e1e" }} />;
}
