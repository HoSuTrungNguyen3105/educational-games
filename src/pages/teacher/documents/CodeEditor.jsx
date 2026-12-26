import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { minimalSetup } from "codemirror";
import { indentWithTab, redo, redoDepth, undo, undoDepth } from "@codemirror/commands";
import { html } from "@codemirror/lang-html";
import { json, jsonParseLinter } from "@codemirror/lang-json";
import { linter, lintGutter } from "@codemirror/lint";
import { openSearchPanel, search, searchKeymap } from "@codemirror/search";
import { formatHtmlText, formatJsonText } from "../../../lib/documents/format.js";

// CodeEditor — trình soạn mã nguồn của Teacher Document Studio, dựng trên
// CodeMirror 6 (nhẹ hơn Monaco, hợp bundle PWA): syntax highlighting,
// số dòng, undo/redo tích hợp (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y), lint
// gutter cho JSON, tìm & thay thế chuẩn (Ctrl+F / Ctrl+H, panel sẵn
// của @codemirror/search). KHÔNG thực thi mã của giáo viên — đây chỉ là
// trình soạn văn bản có cấu trúc.
//
// Props: value (mã nguồn), onChange(text), language: "html" | "json",
//        onHistoryChange({ canUndo, canRedo }) — báo mỗi khi mốc
//        Hoàn tác/Làm lại thay đổi để thanh công cụ bật/tắt nút đúng.
// Ref: format() — định dạng lại toàn bộ mã nguồn hiện tại;
//      openSearch() — mở panel tìm & thay thế;
//      undo() / redo() / canUndo() / canRedo() — lịch sử CodeMirror:
//      MỌI thay đổi (gõ tay, chèn snippet, định dạng qua dispatch,
//      đồng bộ value từ bên ngoài) đều chung một lịch sử này.
const CodeEditor = forwardRef(function CodeEditor({ value, onChange, language, onCursor, onHistoryChange }, ref) {
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onCursorRef = useRef(onCursor);
  onCursorRef.current = onCursor;
  const onHistoryRef = useRef(onHistoryChange);
  onHistoryRef.current = onHistoryChange;
  const historyCacheRef = useRef({ canUndo: false, canRedo: false });
  const lastEmittedRef = useRef(value);

  useImperativeHandle(ref, () => ({
    // Toàn bộ mã nguồn hiện tại trong khung soạn (nguồn sự thật cho
    // các thao tác cần vị trí chính xác, vd cập nhật phần tử tại chỗ).
    getValue() {
      const view = viewRef.current;
      return view ? view.state.doc.toString() : null;
    },
    format() {
      const view = viewRef.current;
      if (!view) return { ok: false };
      const current = view.state.doc.toString();
      const result = language === "json"
        ? formatJsonText(current)
        : { ok: true, text: formatHtmlText(current) };
      if (!result.ok) return result;
      if (result.text !== current) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: result.text } });
      }
      return { ok: true };
    },
    // Chèn một đoạn mã tại vị trí con trỏ (dùng cho các công cụ ở rail trái:
    // hình ảnh, bảng biểu, danh sách, trích dẫn). Trả false khi editor chưa sẵn sàng.
    insert(text) {
      const view = viewRef.current;
      if (!view) return false;
      const { from, to } = view.state.selection.main;
      const insertText = String(text ?? "");
      view.dispatch({
        changes: { from, to, insert: insertText },
        selection: { anchor: from + insertText.length },
      });
      view.focus();
      return true;
    },
    focus() {
      viewRef.current?.focus();
    },
    // Vùng chọn hiện tại trong khung soạn { from, to } (from === to khi
    // chỉ đặt con trỏ) — thanh định dạng chữ ở chế độ Beautiful cần biết
    // đoạn đang bôi đen để bọc thẻ quanh đúng đoạn đó.
    getSelection() {
      const view = viewRef.current;
      if (!view) return null;
      const { from, to } = view.state.selection.main;
      return { from, to };
    },
    // Thay đoạn [from, to) bằng text mới (giữ lịch sử undo của
    // CodeMirror) và đặt con trỏ ngay sau đoạn vừa chèn.
    replaceRange(from, to, text) {
      const view = viewRef.current;
      if (!view) return false;
      const insertText = String(text ?? "");
      view.dispatch({
        changes: { from, to, insert: insertText },
        selection: { anchor: from + insertText.length },
      });
      view.focus();
      return true;
    },
    // Mở panel tìm & thay thế (tương đương bấm Ctrl+F trong khung soạn).
    openSearch() {
      const view = viewRef.current;
      if (!view) return false;
      view.focus();
      return openSearchPanel(view);
    },
    // Hoàn tác / Làm lại bằng lịch sử tích hợp của CodeMirror
    // (@codemirror/commands) — cùng lịch sử với Ctrl+Z / Ctrl+Y.
    undo() {
      const view = viewRef.current;
      if (!view) return false;
      view.focus();
      return undo(view);
    },
    redo() {
      const view = viewRef.current;
      if (!view) return false;
      view.focus();
      return redo(view);
    },
    canUndo() {
      const view = viewRef.current;
      return view ? undoDepth(view.state) > 0 : false;
    },
    canRedo() {
      const view = viewRef.current;
      return view ? redoDepth(view.state) > 0 : false;
    },
  }), [language]);

  // Tạo editor khi mount / khi đổi ngôn ngữ (mỗi chế độ soạn một ngôn ngữ).
  useEffect(() => {
    if (!hostRef.current) return undefined;
    // minimalSetup (history undo/redo + highlight + keymap mặc định) thay
    // cho basicSetup để nhẹ bundle PWA — autocomplete/fold/search của
    // basicSetup không cần cho việc soạn tài liệu. Thêm tay: số dòng,
    // highlight dòng hiện tại, Tab thụt lề.
    const extensions = [
      minimalSetup,
      lineNumbers(),
      highlightActiveLineGutter(),
      search(),
      keymap.of([...searchKeymap, indentWithTab]),
      language === "json" ? json() : html(),
      EditorView.theme({
        "&": { height: "100%", fontSize: "13px", backgroundColor: "#fffdf7" },
        ".cm-scroller": { overflow: "auto", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
        ".cm-content": { padding: "10px 0" },
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const text = update.state.doc.toString();
          lastEmittedRef.current = text;
          onChangeRef.current?.(text);
        }
        // Mốc Hoàn tác/Làm lại thay đổi (gõ, chèn, undo/redo…) → báo
        // ra ngoài để nút trên thanh công cụ bật/tắt đúng lúc.
        const hist = {
          canUndo: undoDepth(update.state) > 0,
          canRedo: redoDepth(update.state) > 0,
        };
        if (hist.canUndo !== historyCacheRef.current.canUndo
          || hist.canRedo !== historyCacheRef.current.canRedo) {
          historyCacheRef.current = hist;
          onHistoryRef.current?.(hist);
        }
        // Con trỏ dời do click/phím mũi tên (không phải do gõ chữ) → báo
        // vị trí để preview cuộn tới + bôi xanh đoạn tương ứng.
        if (update.selectionSet && !update.docChanged) {
          const head = update.state.selection.main.head;
          const line = update.state.doc.lineAt(head).number;
          onCursorRef.current?.({ offset: head, line });
        }
      }),
    ];
    if (language === "json") extensions.push(lintGutter(), linter(jsonParseLinter(), { delay: 400 }));
    const view = new EditorView({
      state: EditorState.create({ doc: lastEmittedRef.current || "", extensions }),
      parent: hostRef.current,
    });
    viewRef.current = view;
    return () => { view.destroy(); viewRef.current = null; };
  }, [language]);

  // Đồng bộ khi value đổi từ BÊN NGOÀI (nạp tài liệu, nạp mẫu, chuyển
  // đổi chế độ) — thay đổi do chính editor phát ra đã khớp, bỏ qua.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    if (value !== lastEmittedRef.current && value !== view.state.doc.toString()) {
      lastEmittedRef.current = value;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value || "" } });
    }
  }, [value]);

  return <div ref={hostRef} className="docstudio-codeeditor edu-h-full edu-min-h-0 edu-overflow-hidden edu-rounded-xl edu-border edu-border-ink-15" />;
});

export default CodeEditor;
