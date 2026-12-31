import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowLeftRight, BookOpen, Check, Copy, Download, Expand, Eye,
  FileText, FileWarning, FolderOpen, Image as ImageIcon, LayoutGrid, LayoutTemplate,
  MousePointerClick, Play, Presentation, Printer, Save, Search, Settings, Sparkles, Upload, UserRound,
  Wand2, X, ZoomIn, ZoomOut,
} from "lucide-react";
import { navigate } from "../../lib/router.js";
import { documentService } from "../../services/documentService.js";
import { matchesQuery } from "../../lib/searchText.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import { ConfirmModal, Modal, Button, Input, Select } from "../../components/ui";
import CodeEditor from "./documents/CodeEditor.jsx";
import { ComponentCard } from "./documents/ComponentPreview.jsx";
import WordPreview from "./documents/WordPreview.jsx";
import InteractiveWordPreview from "./documents/InteractiveWordPreview.jsx";
import { FormatControls, FormatSheet, MobileFormatBar } from "./documents/FormatToolbar.jsx";
import PowerPointPreview from "./documents/PowerPointPreview.jsx";
import PowerPointEditor from "./documents/PowerPointEditor.jsx";
import DocumentUploadModal from "./documents/DocumentUploadModal.jsx";
import { applySource, convertSource } from "../../lib/documents/convert.js";
import {
  applyBlockFormat, blockFormatState, retitleHtmlBlock, wrapHtmlSelection,
} from "../../lib/documents/textFormat.js";
import { useMediaQuery } from "../../lib/hooks.js";
import {
  PAGE_NUMBER_FOOTER_HTML, renderModelBodyHtml, renderWordBodyHtml, wordBlockToHtml,
} from "../../lib/documents/modelRender.js";
import {
  applyPageToHtmlSource, loadWordPageDefaults, normalizePageConfig,
  pageCssText, saveWordPageDefaults,
} from "../../lib/documents/pageConfig.js";
import { countWordMatches, replaceWordMatches } from "../../lib/documents/wordFindReplace.js";
import {
  addSttColumn, addTableColumn, addTableRow, appendStatsRow,
  duplicateTableBlock, equalizeTableWidths, findTableRows,
  loadTableTemplates, removeTableColumn, removeTableRow, removeTableTemplate,
  saveTableTemplate, sortTableByColumn,
} from "../../lib/documents/tableOps.js";
import { TableTemplateList, TableTools, TableToolsDisabled } from "./documents/TableTools.jsx";
import PageSettings from "./documents/PageSettings.jsx";
import ImagePickerModal from "./studio/ImagePicker.jsx";
import FindReplaceDialog from "./documents/FindReplaceDialog.jsx";
import { jsonItemIndexAt, htmlAnchorAt } from "../../lib/documents/sourceMap.js";
import { templatesFor } from "../../lib/documents/templates.js";
import {
  COMPONENT_GROUPS, COMPONENTS, CUSTOM_FORM_KINDS, componentAvailable, tableHtmlFromRows,
} from "../../lib/documents/componentLibrary.js";
import {
  findComponentInBlocks, findComponentInHtml, findComponentInSlides, htmlTopLevelSpans,
} from "../../lib/documents/componentMatch.js";
import { exportWordDocx } from "../../lib/documents/wordExporter.js";
import { exportPresentationPptx } from "../../lib/documents/pptxExporter.js";
import { validateDocumentJson } from "../../lib/documents/schemas.js";
import { presentationJsonToModel } from "../../lib/documents/model.js";
import { duplicateSlide, insertSlideAfter, moveSlide, moveSlideTo, removeSlide } from "../../lib/documents/slideOps.js";
import { documentStats } from "../../lib/documents/stats.js";
import "../../styles/pages/teacher/documents/docstudio.css";

// DocumentStudioEditor — trang soạn tài liệu của Teacher Document Studio
// (/dashboard/documents/:documentId). Trang chạy TOÀN MÀN HÌNH, không có
// sidebar quản trị (TeacherApp render ngoài TeacherLayout).
//
// Giao diện bám thiết kế "Word Studio / PowerPoint Studio":
//   • Thanh trên cùng: logo EduPlay + tên tài liệu + trạng thái lưu + Trợ lý AI.
//   • Banner màu theo loại tài liệu (xanh dương cho Word, cam cho PowerPoint)
//     với nút Mẫu có sẵn / Xem trước / Xuất file thật.
//   • Workspace 3 cột: rail công cụ (Nội dung, Hình ảnh, Thành phần — thư
//     viện chọn nhanh gộp Bảng biểu/Danh sách/Trích dẫn + mẫu bổ sung,
//     Cài đặt) · khung mã nguồn · khung xem trước kéo chia được.
//
// Hai chế độ soạn (HTML/CSS ⇄ JSON) dùng chung MỘT mô hình trung gian
// (src/lib/documents):
//   • Áp dụng REALTIME: mã nguồn tự đưa vào preview sau 600ms ngừng sửa
//     (không còn nút "Áp dụng thay đổi") — mã lỗi thì preview giữ bản
//     hợp lệ gần nhất, nội dung đang sửa không bao giờ bị mất; autosave
//     chỉ lưu khi bản nháp hiện tại đã áp dụng thành công.
//   • Mỗi chế độ có bản nháp riêng trong state; chuyển tab không ghi đè
//     nhau. Chế độ đích đang trống → tự chuyển đổi từ chế độ hiện tại;
//     muốn đồng bộ lại khi đích đã có nháp → nút "Chuyển đổi từ …" (có
//     xác nhận ghi đè).
//   • Server chỉ lưu MỘT mã nguồn (theo chế độ đang chọn khi Lưu) — bản
//     nháp của chế độ còn lại chỉ sống trong phiên soạn này.
//   • Xuất .docx / .pptx thật, thao tác slide bằng nút ở chế độ JSON.
//   • Đợt nâng cấp: tự động lưu bản nháp (debounce 2,5s, tắt được trong
//     Cài đặt) + cảnh báo khi rời trang lúc chưa lưu; nhân bản ngay
//     trong editor; tìm & thay thế (Ctrl+F / Ctrl+H); chèn ảnh từ
//     thư viện ảnh dùng chung / dán link / tải lên thư viện;
//     thống kê số từ/khối/slide ở chân khung soạn; kéo thả thumbnail
//     để sắp xếp slide; nút In / lưu PDF cho bản xem trước dạng iframe.
//   • Đợt định dạng chữ + mobile (kiểu Word mobile): thanh định dạng
//     DÙNG CHUNG desktop/mobile (đậm/nghiêng/gạch chân/gạch ngang, màu
//     chữ, màu tô sáng, font, căn lề, danh sách) áp qua textFormat.js —
//     chế độ Normal sửa runs/font/align của khối đích trong model,
//     chế độ Beautiful bọc thẻ quanh vùng bôi đen; trên mobile có
//     thanh định dạng dính đáy + panel trượt từ dưới lên, và bản xem
//     trước Word Normal chuyển sang DOM tương tác để chạm chọn khối
//     (iframe sandbox giữ nguyên cho mọi ngữ cảnh còn lại).

const snapshotOf = ({ name, docType, mode, source }) => JSON.stringify({ name, docType, mode, source });

const THEMES = {
  word: {
    label: "Word Studio",
    blurb: "Soạn giáo án, tài liệu học tập",
    exportLabel: "Xuất DOCX",
    templateLabel: "Mẫu có sẵn",
    icon: "W",
    accent: "#2563eb",
    accentDark: "#1d4ed8",
    accentSoft: "#eff6ff",
    accentLine: "#bfdbfe",
    banner: "linear-gradient(115deg, #1e3a8a 0%, #1d4ed8 45%, #3b82f6 100%)",
  },
  powerpoint: {
    label: "PowerPoint Studio",
    blurb: "Tạo slide bài giảng sinh động",
    exportLabel: "Xuất PPTX",
    templateLabel: "Mẫu slide",
    icon: "P",
    accent: "#ea580c",
    accentDark: "#c2410c",
    accentSoft: "#fff7ed",
    accentLine: "#fed7aa",
    banner: "linear-gradient(115deg, #9a3412 0%, #ea580c 50%, #fb923c 100%)",
  },
};

const RAIL_ITEMS = [
  { id: "content", label: "Nội dung", icon: FileText },
  { id: "image", label: "Hình ảnh", icon: ImageIcon },
  { id: "components", label: "Thành phần", icon: LayoutGrid },
  { id: "settings", label: "Cài đặt", icon: Settings },
];

const MAX_PREVIEW_ZOOM = 2;

// Áp dụng realtime: ngừng sửa 600ms là mã nguồn tự chạy qua pipeline áp
// dụng vào preview — đủ lâu để gõ liên tục không giật, đủ nhanh để giáo
// viên thấy preview bám theo gần như tức thì.
const APPLY_DEBOUNCE_MS = 600;

// Tên hiển thị của hai chế độ soạn (REFACTOR_EDITOR §1): giá trị nội bộ
// vẫn là "json" / "html" như cũ, chỉ nhãn cho giáo viên đổi — Normal =
// JSON có cấu trúc, Beautiful = HTML/CSS tự do.
const modeName = (m) => (m === "json" ? "Normal" : "HTML/CSS");

const escAttr = (value) => String(value ?? "")
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escHtml = (value) => String(value ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Alt gợi ý từ URL ảnh: tên file (bỏ đuôi + thư mục), "-" / "_" → khoảng
 * trắng. Dùng khi giáo viên chọn ảnh từ thư viện mà chưa nhập mô tả. */
const fileNameToAlt = (url) => {
  try {
    const base = String(url || "").split(/[?#]/)[0].split("/").pop() || "";
    return decodeURIComponent(base).replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  } catch { return ""; }
};

function buildApplied(mode, docType, res) {
  if (mode === "html") {
    return { mode, docType, model: res.model, warnings: res.warnings || [], bodyHtml: res.bodyHtml, cssText: res.cssText, source: "" };
  }
  return {
    mode, docType, model: res.model, warnings: [],
    bodyHtml: renderModelBodyHtml(res.model),
    // Cấu hình trang (Word) đi vào preview qua kênh cssText sẵn có của
    // WordPreview — không có `page` thì pageCssText trả "" như cũ.
    cssText: docType === "word"
      ? pageCssText(res.model?.page, { hasTheme: Boolean(res.model?.theme) })
      : "",
    source: "",
  };
}

export default function DocumentStudioEditor({ documentId, showToast }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [docType, setDocType] = useState("word");
  const [mode, setMode] = useState("html");
  const [drafts, setDrafts] = useState({ html: "", json: "" });
  const [applied, setApplied] = useState(null);
  const [appliedSource, setAppliedSource] = useState(null); // mã nguồn đã sinh ra `applied`
  const [applyErrors, setApplyErrors] = useState([]);
  const [notice, setNotice] = useState(""); // Thanh thông báo nhẹ trong editor (chuyển chế độ / nạp mẫu / nhập file) — hiển thị ngay dưới header.
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null); // { auto, at } — lần lưu thành công gần nhất
  const [saveFailed, setSaveFailed] = useState(false);
  const [autosave, setAutosave] = useState(() => {
    try { return localStorage.getItem("docstudio.autosave") !== "off"; } catch { return true; }
  });
  const [duplicating, setDuplicating] = useState(false);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  // Xem trước của ô "Đường dẫn ảnh": idle (chưa kiểm tra) | ok | error.
  const [srcPreviewState, setSrcPreviewState] = useState("idle");
  const saveInFlight = useRef(false);
  const autoAttemptRef = useRef(""); // snapshot đã thử autosave — tránh lặp vô hạn khi mất mạng
  const [exporting, setExporting] = useState(false);
  const [exportReport, setExportReport] = useState(null);
  const [split, setSplit] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [ratio, setRatio] = useState("16:9");
  const [slideIndex, setSlideIndex] = useState(0);
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);
  // Đóng/mở pane Xem trước trên desktop (§5): chỉ ẩn bằng CSS (pane vẫn
  // mounted) nên nội dung, mức zoom và vị trí cuộn được giữ nguyên khi
  // mở lại; trên mobile việc hiện/ẩn vẫn do showPreviewMobile quyết định.
  const [previewOpen, setPreviewOpen] = useState(true);
  const [mobileSheet, setMobileSheet] = useState(null); // null | "tools" | "format" — bảng trượt từ dưới lên trên mobile
  const [aiPrompt, setAiPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  // Định dạng chữ (thanh công cụ desktop + thanh đáy/panel mobile):
  // khối đích được suy ra từ vị trí con trỏ trong khung soạn JSON
  // (cursorPick, cập nhật cùng nhịp với reveal) hoặc từ khối giáo viên
  // chạm chọn trong bản xem trước tương tác trên mobile (pickedBlock —
  // ưu tiên hơn vì là lựa chọn chủ động gần nhất). Cả hai đều gắn KHOÁ
  // ngữ cảnh (tài liệu|chế độ|loại) — đổi ngữ cảnh là lựa chọn cũ tự
  // hết hiệu lực khi suy ra, không cần effect reset state.
  const [cursorPick, setCursorPick] = useState(null); // { key, index }
  const [picked, setPicked] = useState(null); // { key, index }
  // Giai đoạn 1 Word: lịch sử Hoàn tác/Làm lại của CodeMirror (để bật/
  // tắt nút trên thanh công cụ), hộp Tìm & thay thế nội dung, tìm trong
  // bảng (highlight ở preview), mẫu bảng cá nhân + mặc định trang.
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });
  const [findOpen, setFindOpen] = useState(false);
  const [tableQuery, setTableQuery] = useState("");
  const [tableTemplates, setTableTemplates] = useState(() => loadTableTemplates());
  const [savedPageDefault, setSavedPageDefault] = useState(() => loadWordPageDefaults() || null);
  const [reveal, setReveal] = useState(null); // đích cuộn/bôi xanh trong preview
  const revealToken = useRef(0);
  const cursorTimer = useRef(null);
  const [tool, setTool] = useState("content");
  const [templateQuery, setTemplateQuery] = useState("");
  const [componentQuery, setComponentQuery] = useState("");
  const [componentGroup, setComponentGroup] = useState("all");
  const [customKind, setCustomKind] = useState(null); // form tuỳ chỉnh cũ trong mục Thành phần
  // Chế độ đặt phần tử: mẫu thư viện đang chờ giáo viên bấm vị trí trong
  // khung Xem trước (null = không đặt). Xem framePlacer.js.
  const [pendingPlace, setPendingPlace] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [toolForm, setToolForm] = useState({
    src: "", alt: "", title: "", text: "Mục 1\nMục 2", ordered: false,
  });
  const editorRef = useRef(null);
  const previewRef = useRef(null);
  const splitRef = useRef(null);
  const { askConfirm, confirmProps } = useConfirm();

  const draft = drafts[mode];
  const isDirty = useMemo(
    () => savedSnapshot !== "" && snapshotOf({ name: name.trim(), docType, mode, source: draft }) !== savedSnapshot,
    [savedSnapshot, name, docType, mode, draft]);
  const validApplied = applied && applied.docType === docType ? applied : null;
  const appliedStale = validApplied ? appliedSource !== draft || validApplied.mode !== mode : false;
  // Trạng thái áp dụng realtime ở chân khung soạn: "error" (lần áp dụng
  // gần nhất thất bại — preview đang giữ bản hợp lệ gần nhất), "pending"
  // (bản nháp đã khác bản đang xem trước, đang chờ nhịp debounce),
  // "applied" (preview khớp đúng bản nháp hiện tại).
  const applyStatus = applyErrors.length ? "error" : appliedStale ? "pending" : "applied";
  // Thống kê chân khung soạn: tính từ model đã áp dụng (khớp preview).
  const docStats = useMemo(() => documentStats(validApplied?.model), [validApplied]);
  const draftKb = useMemo(() => new Blob([draft]).size / 1024, [draft]);
  const theme = THEMES[docType] || THEMES.word;
  const themeStyle = {
    "--doc-accent": theme.accent,
    "--doc-accent-dark": theme.accentDark,
    "--doc-accent-soft": theme.accentSoft,
    "--doc-accent-line": theme.accentLine,
    "--doc-banner": theme.banner,
  };

  // ── Định dạng chữ: khối đích + trạng thái cho thanh công cụ ────────
  // Mobile (< 1024px, đúng breakpoint bố cục hiện tại) + Word + chế độ
  // Normal: bản xem trước chuyển sang bản DOM tương tác để chạm chọn
  // khối (iframe sandbox không nhận được chạm chọn — xem
  // InteractiveWordPreview). Desktop và các ngữ cảnh khác giữ nguyên
  // iframe như cũ.
  const isMobileLayout = useMediaQuery("(max-width: 1023px)");
  const interactivePreview = isMobileLayout && docType === "word" && mode === "json";
  const pickKey = `${documentId}|${mode}|${docType}`;
  const pickedBlock = picked && picked.key === pickKey ? picked.index : null;
  const cursorBlock = cursorPick && cursorPick.key === pickKey ? cursorPick.index : null;
  const targetBlockIndex = pickedBlock ?? cursorBlock;
  const formatState = useMemo(() => {
    if (mode === "html") {
      // Chế độ Beautiful: trạng thái đang bật không suy ra được từ mã
      // nguồn — toolbar chỉ cần biết thao tác inline khả dụng.
      return {
        canText: true, canBlock: false,
        marks: { bold: false, italic: false, underline: false, strike: false },
        color: null, highlight: null, font: null, fontSize: null, align: "left", listType: null,
        headingLevel: 0, lineHeight: null, spacingAfter: null,
      };
    }
    const model = validApplied?.model;
    const block = model?.kind === "word" && targetBlockIndex != null
      ? (model.blocks || [])[targetBlockIndex]
      : null;
    return blockFormatState(block);
  }, [mode, validApplied, targetBlockIndex]);
  // Thanh định dạng chỉ hiện khi có đích áp dụng thật: Word (cả hai chế
  // độ) hoặc PowerPoint ở chế độ Beautiful (bọc thẻ trong mã HTML).
  // PowerPoint chỉ dùng JSON mode - không còn HTML mode
  const showFormatTools = docType === "word";

  // ── Giai đoạn 1 Word: khối đích + bảng đích + preview suy ra ──────
  const targetBlock = validApplied?.model?.kind === "word" && targetBlockIndex != null
    ? (validApplied.model.blocks || [])[targetBlockIndex]
    : null;
  const targetTableBlock = targetBlock?.type === "table" ? targetBlock : null;
  const tableMatchRows = useMemo(
    () => (targetTableBlock && tableQuery.trim() ? findTableRows(targetTableBlock, tableQuery) : []),
    [targetTableBlock, tableQuery]);
  const tableHighlight = useMemo(() => (
    mode === "json" && targetTableBlock && tableMatchRows.length
      ? { blockIndex: targetBlockIndex, rows: tableMatchRows }
      : null
  ), [mode, targetTableBlock, tableMatchRows, targetBlockIndex]);
  // Thân HTML cho preview iframe: render lại từ model khi có highlight
  // bảng; kèm dòng chân "Số trang" khi cấu hình trang bật đánh số trang
  // (chỉ ở Normal — Beautiful giữ nguyên HTML của giáo viên).
  const previewBodyHtml = useMemo(() => {
    if (!validApplied) return "";
    if (mode !== "json") return validApplied.bodyHtml;
    let html = renderWordBodyHtml(validApplied.model, { highlight: tableHighlight });
    if (validApplied.model?.page?.pageNumber) html += `\n${PAGE_NUMBER_FOOTER_HTML}`;
    return html;
  }, [validApplied, mode, tableHighlight]);
  const draftHasTable = mode === "html" && /<table[\s>]/i.test(draft);
  const pageNumberOn = Boolean(validApplied?.model?.page?.pageNumber);

  const handleHistoryChange = useCallback((h) => {
    setHistoryState((prev) => (
      prev.canUndo === h.canUndo && prev.canRedo === h.canRedo ? prev : h
    ));
  }, []);
  const toolbarHistory = useMemo(() => ({
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
    onUndo: () => editorRef.current?.undo(),
    onRedo: () => editorRef.current?.redo(),
  }), [historyState]);

  const goList = () => navigate("/dashboard/documents");

  // ── Chặn mất dữ liệu khi rời trang lúc chưa lưu ────────────────────
  // Đóng/ tải lại tab: beforeunload của trình duyệt. Bấm nút rời trang
  // trong editor (Quay lại, Tài liệu của tôi, mở thư viện mẫu…): hộp
  // xác nhận dùng chung. Autosave thu hẹp khoảng trống này nhưng không
  // xoá hết (độ trễ debounce, autosave có thể tắt hoặc lưu lỗi).
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const leaveTo = (url) => {
    if (!isDirty) { navigate(url); return; }
    askConfirm({
      title: "Chưa lưu thay đổi",
      message: "Tài liệu đang có thay đổi chưa lưu. Rời trang bây giờ sẽ mất các thay đổi đó.",
      confirmLabel: "Rời trang",
      danger: true,
      onConfirm: () => navigate(url),
    });
  };
  const leaveEditor = () => leaveTo("/dashboard/documents");

  // ── Nạp tài liệu ──────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const doc = await documentService.get(documentId);
        if (!alive) return;
        setName(doc.name || "");
        setDocType(doc.docType);
        setMode(doc.mode);
        setDrafts({ html: doc.mode === "html" ? doc.source || "" : "", json: doc.mode === "json" ? doc.source || "" : "" });
        const res = applySource(doc.source || "", doc.mode, doc.docType);
        if (res.ok) {
          setApplied(buildApplied(doc.mode, doc.docType, res));
          setAppliedSource(doc.source || "");
          // PowerPoint không có dòng trạng thái "mã nguồn hợp lệ" như Word:
          // tài liệu có dữ liệu mà đọc ra 0 slide thì phải báo rõ, tránh
          // giáo viên tưởng tài liệu trống và xoá nhầm.
          if (doc.docType === "powerpoint" && (doc.source || "").length > 200) {
            const slideCount = Array.isArray(res.model?.slides) ? res.model.slides.length : 0;
            if (slideCount === 0) {
              showToast?.("Tài liệu có dữ liệu nhưng không đọc được slide nào — file có thể được tạo từ phiên bản cũ. Hãy kiểm tra lại trước khi xoá.", "error");
            }
          }
        } else {
          setApplyErrors(res.errors);
          showToast?.("Không đọc được nội dung tài liệu — mã nguồn đang có lỗi. Nội dung chi tiết lỗi hiển thị ở khung soạn.", "error");
        }
        setSavedSnapshot(snapshotOf({ name: (doc.name || "").trim(), docType: doc.docType, mode: doc.mode, source: doc.source || "" }));
        // Tỷ lệ slide do luồng nhập .pptx từ trang danh sách gửi qua
        // sessionStorage (tài liệu không lưu tỷ lệ) — đọc một lần rồi xoá.
        if (doc.docType === "powerpoint") {
          try {
            const r = sessionStorage.getItem(`docstudio.ratio.${documentId}`);
            if (r === "16:9" || r === "4:3") setRatio(r);
            if (r) sessionStorage.removeItem(`docstudio.ratio.${documentId}`);
          } catch { /* trình duyệt chặn — bỏ qua */ }
        }
      } catch (e) {
        if (alive) setLoadError(e?.message || "Không tải được tài liệu");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [documentId]);

  // ── Áp dụng mã nguồn vào preview (pipeline dùng chung) ────────────────
  // Thành công → thay `applied` + xoá lỗi. Thất bại → CHỈ ghi lỗi, preview
  // giữ nguyên bản hợp lệ gần nhất (không ghi đè tài liệu tốt). Tuỳ chọn
  // keepSlide: áp dụng realtime trong lúc soạn thì GIỮ slide đang xem
  // (chỉ kẹp lại khi slide đó đã bị xoá) thay vì nhảy về slide đầu như
  // các lần áp dụng chủ động (chuyển chế độ, nạp mẫu…).
  const doApply = useCallback((src, md, dt, opts = {}) => {
    const res = applySource(src, md, dt);
    if (res.ok) {
      setApplied(buildApplied(md, dt, res));
      setAppliedSource(src);
      setApplyErrors([]);
      if (opts.keepSlide) {
        const count = Array.isArray(res.model?.slides) ? res.model.slides.length : 0;
        if (count > 0) setSlideIndex((i) => Math.min(i, count - 1));
      } else {
        setSlideIndex(0); // nội dung mới áp dụng → preview về slide đầu (như đợt 1)
      }
      return true;
    }
    setApplyErrors(res.errors);
    return false;
  }, []);

  // ── Áp dụng REALTIME: ngừng sửa 600ms là tự áp dụng ───────────────────
  // Mọi thay đổi ở khung mã nguồn (gõ tay, chèn snippet, Format, dán…)
  // đều chảy qua `drafts` nên chỉ cần MỘT effect canh bản nháp hiện tại:
  // sau APPLY_DEBOUNCE_MS không đổi nữa thì chạy ĐÚNG pipeline doApply.
  // Các thao tác vốn đã áp dụng ngay tại chỗ (chuyển chế độ, nạp mẫu,
  // nhập file, thao tác slide, chèn khối JSON…) khiến appliedSource khớp
  // bản nháp → effect tự bỏ qua: không áp dụng hai lần, không vòng lặp
  // (áp dụng xong appliedSource === draft, effect dừng hẳn).
  useEffect(() => {
    if (loading) return undefined;
    if (applied && appliedSource === draft && applied.mode === mode && applied.docType === docType) return undefined;
    const t = setTimeout(() => { doApply(draft, mode, docType, { keepSlide: true }); }, APPLY_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [loading, draft, mode, docType, applied, appliedSource, doApply]);

  // ── Click editor → preview cuộn tới + bôi xanh đoạn tương ứng ─────────
  // Con trỏ đặt vào dòng nào thì ánh xạ sang khối/slide (JSON) hoặc thẻ
  // (HTML) chứa dòng đó, rồi báo preview cuộn tới và nháy xanh. Debounce
  // nhẹ để không cuộn giật cục khi giữ phím mũi tên.
  const handleCursor = ({ offset }) => {
    clearTimeout(cursorTimer.current);
    cursorTimer.current = setTimeout(() => {
      let target = null;
      if (mode === "json") {
        const key = docType === "powerpoint" ? "slides" : "blocks";
        const idx = jsonItemIndexAt(draft, key, offset);
        if (idx != null) {
          target = docType === "powerpoint" ? { kind: "slide", index: idx } : { kind: "block", index: idx };
        }
      } else {
        const anchor = htmlAnchorAt(draft, offset);
        if (anchor) target = { kind: "tag", tag: anchor.tag, index: anchor.index };
      }
      if (target) setReveal({ ...target, token: ++revealToken.current });
      // Khối tại con trỏ (chế độ Normal) là đích mặc định của thanh
      // định dạng chữ — dùng lại đúng phép ánh xạ của reveal.
      setCursorPick({
        key: `${documentId}|${mode}|${docType}`,
        index: target?.kind === "block" ? target.index : null,
      });
    }, 130);
  };
  useEffect(() => () => clearTimeout(cursorTimer.current), []);

  // ── Chuyển chế độ soạn ────────────────────────────────────────────────
  const switchMode = (target) => {
    if (docType === "powerpoint") {
      showToast?.("PowerPoint chỉ hỗ trợ chế độ chỉnh sửa trực tiếp trên slide.", "info");
      return;
    }
    if (target === mode) return;
    let nextDrafts = drafts;
    if (!drafts[target]) {
      const conv = convertSource(drafts[mode], mode, docType);
      if (!conv.ok) {
        setApplyErrors(conv.errors);
        showToast?.("Chưa chuyển đổi được — mã nguồn hiện tại đang có lỗi, sửa xong hãy chuyển chế độ.", "error");
        return;
      }
      nextDrafts = { ...drafts, [target]: conv.source };
      setDrafts(nextDrafts);
      setNotice(`Đã tự chuyển đổi nội dung từ ${modeName(mode)} sang ${modeName(target)}. Bản nháp ở chế độ trước vẫn được giữ nguyên.`);
    } else {
      setNotice(`Mỗi chế độ giữ bản nháp riêng — nội dung ${modeName(target)} trước đây vẫn còn. Muốn đồng bộ từ chế độ kia, dùng nút "Chuyển đổi" ở thanh công cụ của khung soạn.`);
    }
    setMode(target);
    doApply(nextDrafts[target], target, docType);
  };

  const convertIntoCurrent = () => {
    if (docType === "powerpoint") {
      showToast?.("PowerPoint chỉ hỗ trợ chế độ chỉnh sửa trực tiếp trên slide.", "info");
      return;
    }
    const other = mode === "html" ? "json" : "html";
    const run = () => {
      const conv = convertSource(drafts[other], other, docType);
      if (!conv.ok) {
        setApplyErrors(conv.errors);
        showToast?.("Chuyển đổi thất bại — mã nguồn ở chế độ kia đang có lỗi.", "error");
        return;
      }
      setDrafts((d) => ({ ...d, [mode]: conv.source }));
      doApply(conv.source, mode, docType);
      setNotice(`Đã chuyển đổi nội dung từ ${modeName(other)} sang chế độ hiện tại.`);
    };
    if (draft.trim()) {
      askConfirm({
        title: "Chuyển đổi nội dung",
        message: `Chuyển đổi từ ${modeName(other)} sẽ GHI ĐÈ bản nháp ${modeName(mode)} hiện tại. Tiếp tục?`,
        confirmLabel: "Chuyển đổi",
        danger: false,
        onConfirm: run,
      });
    } else run();
  };

  // const changeDocType = (next) => {
  //   if (next === docType) return;
  //   setDocType(next);
  //   doApply(draft, mode, next);
  //   setTool("content");
  //   showToast?.(`Đã chuyển sang ${next === "word" ? "Word" : "PowerPoint"}`, "success");
  // };

  // ── Mẫu thư viện ──────────────────────────────────────────────────────
  const loadCatalogTemplate = (template) => {
    if (!template) return;
    const run = () => {
      const src = template.sourceFor(template.defaultMode);
      setDocType(template.kind);
      setMode(template.defaultMode);
      setDrafts({
        html: template.defaultMode === "html" ? src : "",
        json: template.defaultMode === "json" ? src : "",
      });
      doApply(src, template.defaultMode, template.kind);
      setTool("content");
      setNotice(`Đã nạp mẫu “${template.name}” — sửa nội dung theo bài dạy rồi bấm Lưu.`);
    };
    if (draft.trim() || isDirty) {
      askConfirm({
        title: "Nạp mẫu tài liệu",
        message: `Nạp mẫu “${template.name}” sẽ thay thế nội dung đang soạn. Thay đổi chưa lưu sẽ mất. Tiếp tục?`,
        confirmLabel: "Nạp mẫu",
        danger: false,
        onConfirm: run,
      });
    } else run();
  };

  const importUploaded = (result) => {
    const run = () => {
      setDocType(result.docType);
      setMode(result.mode);
      setDrafts({
        html: result.mode === "html" ? result.source : "",
        json: result.mode === "json" ? result.source : "",
      });
      if (!name.trim()) setName(result.name);
      if (result.ratio) setRatio(result.ratio); // .pptx: khớp tỷ lệ slide của file gốc
      doApply(result.source, result.mode, result.docType);
      setTool("content");
      setUploadOpen(false);
      setNotice(`Đã nhập “${result.name}” từ file — kiểm tra nội dung rồi bấm Lưu.`);
      showToast?.("Đã nhập file vào tài liệu đang soạn", "success");
    };
    if (draft.trim() || isDirty) {
      askConfirm({
        title: "Nhập file vào tài liệu",
        message: "Nội dung file sẽ thay thế bản nháp hiện tại. Thay đổi chưa lưu sẽ mất. Tiếp tục?",
        confirmLabel: "Nhập file",
        danger: false,
        onConfirm: run,
      });
    } else run();
  };

  // ── Lưu (một hàm dùng chung cho Lưu tay + tự động lưu) ─────────────
  // quiet = autosave: thành công thì không toast (chỉ cập nhật chỉ báo
  // trạng thái kèm giờ lưu), thất bại thì đánh dấu "Chưa lưu được" thay
  // vì làm phiền bằng toast lặp lại.
  const saveDocument = useCallback(async ({ quiet = false } = {}) => {
    if (saveInFlight.current) return false;
    saveInFlight.current = true;
    setSaving(true);
    try {
      const updated = await documentService.update(documentId, {
        name: name.trim() || "Tài liệu chưa đặt tên",
        docType, mode, source: draft,
      });
      setName(updated.name || "");
      setSavedSnapshot(snapshotOf({
        name: (updated.name || "").trim(), docType: updated.docType,
        mode: updated.mode, source: updated.source || "",
      }));
      setSaveFailed(false);
      setLastSaved({ auto: quiet, at: new Date() });
      if (!quiet) showToast?.("Đã lưu tài liệu", "success");
      return true;
    } catch (e) {
      setSaveFailed(true);
      if (!quiet) showToast?.(e?.message || "Lưu thất bại", "error");
      return false;
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }, [documentId, name, docType, mode, draft]);

  const handleSave = () => saveDocument();

  // Tự động lưu bản nháp: 2,5 giây sau khi ngừng sửa. Mỗi snapshot chỉ
  // thử một lần — mất mạng thì không lặp vô hạn; sửa tiếp sẽ thử lại.
  // CHỈ lưu bản đã áp dụng thành công (realtime): mã đang lỗi cú pháp
  // (appliedStale) thì không ghi đè bản tốt trên máy chủ bằng trạng thái
  // hỏng — sửa đúng, áp dụng được là tự lưu tiếp. Lưu tay (nút Lưu) vẫn
  // lưu nguyên bản nháp theo chủ ý của giáo viên như cũ.
  useEffect(() => {
    if (!autosave || loading || !isDirty) return undefined;
    if (!validApplied || appliedStale) return undefined;
    const snap = snapshotOf({ name: name.trim(), docType, mode, source: draft });
    if (autoAttemptRef.current === snap) return undefined;
    const t = setTimeout(() => {
      autoAttemptRef.current = snap;
      saveDocument({ quiet: true });
    }, 2500);
    return () => clearTimeout(t);
  }, [autosave, loading, isDirty, name, docType, mode, draft, saveDocument, validApplied, appliedStale]);

  useEffect(() => {
    try { localStorage.setItem("docstudio.autosave", autosave ? "on" : "off"); } catch { /* trình duyệt chặn — bỏ qua */ }
  }, [autosave]);

  // ── Nhân bản ngay trong editor ─────────────────────────────────────
  // Bản sao lấy từ BẢN NHÁP ĐANG SOẠN (gồm cả thay đổi chưa lưu) để
  // giáo viên tách nhánh một giáo án mà không phải lưu trước; tài liệu
  // gốc trên máy chủ không đổi.
  const doDuplicate = async () => {
    setDuplicating(true);
    try {
      const created = await documentService.create({
        name: `${(name.trim() || "Tài liệu chưa đặt tên")} (bản sao)`.slice(0, 200),
        docType, mode, source: draft,
      });
      showToast?.("Đã nhân bản tài liệu — đang mở bản sao", "success");
      navigate(`/dashboard/documents/${created.id}`);
    } catch (e) {
      showToast?.(e?.message || "Nhân bản thất bại", "error");
    } finally { setDuplicating(false); }
  };
  const handleDuplicate = () => {
    if (isDirty) {
      askConfirm({
        title: "Nhân bản tài liệu",
        message: "Bản sao sẽ gồm cả các thay đổi CHƯA LƯU hiện tại; tài liệu gốc vẫn giữ bản đã lưu gần nhất trên máy chủ. Tiếp tục?",
        confirmLabel: "Nhân bản",
        danger: false,
        onConfirm: doDuplicate,
      });
    } else doDuplicate();
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) {
      showToast?.("Vui lòng nhập yêu cầu để AI tạo nội dung.", "error");
      return;
    }
    setGenerating(true);
    try {
      // TODO: Gọi API AI để tạo document
      // Tạm thời: tạo nội dung mẫu dựa trên loại tài liệu
      let aiContent = "";
      const prompt = aiPrompt.trim().toLowerCase();

      if (docType === "word") {
        if (mode === "html") {
          // Tạo HTML cho Word
          if (prompt.includes("toán") || prompt.includes("math")) {
            aiContent = `<h1>Bài học Toán</h1>\n<p>Đây là nội dung bài học Toán được tạo bởi AI.</p>\n<ul>\n<li>Khái niệm cơ bản</li>\n<li>Ví dụ minh họa</li>\n<li>Bài tập thực hành</li>\n</ul>`;
          } else if (prompt.includes("văn") || prompt.includes("literature")) {
            aiContent = `<h1>Bài học Ngữ Văn</h1>\n<p>Đây là nội dung bài học Ngữ Văn được tạo bởi AI.</p>\n<blockquote>Trích dẫn từ tác phẩm</blockquote>\n<p>Phân tích nội dung và nghệ thuật.</p>`;
          } else {
            aiContent = `<h1>Tài liệu học tập</h1>\n<p>Đây là nội dung tài liệu học tập được tạo bởi AI dựa trên yêu cầu của bạn.</p>\n<p>Bạn có thể chỉnh sửa nội dung này theo ý muốn.</p>`;
          }
        } else {
          // Tạo JSON cho Word
          if (prompt.includes("toán") || prompt.includes("math")) {
            aiContent = `{
  "title": "Bài học Toán",
  "blocks": [
    {
      "type": "heading",
      "level": 1,
      "text": "Bài học Toán",
      "align": "center"
    },
    {
      "type": "paragraph",
      "text": "Đây là nội dung bài học Toán được tạo bởi AI."
    },
    {
      "type": "list",
      "ordered": false,
      "items": ["Khái niệm cơ bản", "Ví dụ minh họa", "Bài tập thực hành"]
    }
  ]
}`;
          } else {
            aiContent = `{
  "title": "Tài liệu học tập",
  "blocks": [
    {
      "type": "heading",
      "level": 1,
      "text": "Tài liệu học tập",
      "align": "center"
    },
    {
      "type": "paragraph",
      "text": "Đây là nội dung tài liệu học tập được tạo bởi AI dựa trên yêu cầu của bạn."
    }
  ]
}`;
          }
        }
      } else {
        // PowerPoint
        if (mode === "html") {
          aiContent = `<section class="slide slide--title">\n<h1>Bài trình bày</h1>\n<p class="slide-subtitle">Được tạo bởi AI</p>\n</section>\n<section class="slide slide--content">\n<h2>Nội dung chính</h2>\n<ul>\n<li>Slide 1: Giới thiệu</li>\n<li>Slide 2: Nội dung chi tiết</li>\n<li>Slide 3: Kết luận</li>\n</ul>\n</section>`;
        } else {
          aiContent = `{
  "title": "Bài trình bày",
  "slides": [
    {
      "type": "title",
      "title": "Bài trình bày",
      "subtitle": "Được tạo bởi AI"
    },
    {
      "type": "content",
      "title": "Nội dung chính",
      "content": ["Slide 1: Giới thiệu", "Slide 2: Nội dung chi tiết", "Slide 3: Kết luận"]
    }
  ]
}`;
        }
      }

      // Chèn nội dung: Word dùng editor insert, PowerPoint cập nhật draft trực tiếp
      if (docType === "word") {
        const ok = editorRef.current?.insert(`\n${aiContent}\n`);
        if (!ok) {
          showToast?.("Không thể chèn nội dung. Vui lòng thử lại.", "error");
          return;
        }
      } else {
        // PowerPoint: cập nhật draft JSON/HTML và tự động áp dụng
        setDrafts((d) => ({ ...d, [mode]: aiContent }));
        // Nếu đang mở preview, apply ngay để cập nhật slides
        if (previewOpen) {
          const res = applySource(aiContent, mode, docType);
          if (res.ok) {
            setApplied(buildApplied(mode, docType, res));
            setAppliedSource(aiContent);
            setApplyErrors([]);
          }
        }
      }
      showToast?.("Đã tạo nội dung với AI. Bạn có thể chỉnh sửa nội dung này.", "success");
      setAiPrompt("");
    } catch (e) {
      showToast?.(e?.message || "Không thể tạo nội dung với AI. Vui lòng thử lại.", "error");
    } finally {
      setGenerating(false);
    }
  };

  // ── Xuất file thật (.docx / .pptx) ────────────────────────────────────
  // Cả hai nút xuất dùng chung bước "đảm bảo preview đang phản ánh đúng
  // bản nháp hiện tại": chưa áp dụng (hoặc đã sửa sau lần áp dụng gần
  // nhất) thì áp dụng lại ngay; mã lỗi → báo lỗi và KHÔNG xuất.
  const ensureApplied = (label) => {
    let current = validApplied;
    if (!current || appliedStale) {
      const res = applySource(draft, mode, docType);
      if (!res.ok) {
        setApplyErrors(res.errors);
        showToast?.(`Mã nguồn đang có lỗi — sửa xong mới xuất được file ${label}.`, "error");
        return null;
      }
      current = buildApplied(mode, docType, res);
      setApplied(current);
      setAppliedSource(draft);
      setApplyErrors([]);
    }
    return current;
  };

  const handleExportWord = async () => {
    const current = ensureApplied("Word");
    if (!current) return;
    setExporting(true);
    try {
      const out = await exportWordDocx(current.model, name);
      setExportReport({
        ok: true,
        message: `Đã xuất file ${out.fileName} — mở và sửa tiếp được trong Microsoft Word.`,
        warnings: [...(current.warnings || []), ...out.warnings],
      });
    } catch (e) {
      setExportReport({ ok: false, message: `Xuất Word thất bại: ${e?.message || "lỗi không rõ"} — nội dung đang soạn vẫn nguyên vẹn.`, warnings: [] });
    } finally { setExporting(false); }
  };

  // ── Xuất PowerPoint (.pptx thật, đợt 2) ───────────────────────────────
  // Tỷ lệ slide lấy theo tỷ lệ đang chọn trong preview (16:9 / 4:3).
  // Cảnh báo gồm cả cảnh báo parse HTML (chế độ HTML) + cảnh báo xuất.
  const handleExportPptx = async () => {
    const current = ensureApplied("PowerPoint");
    if (!current) return;
    setExporting(true);
    try {
      const out = await exportPresentationPptx(current.model, { docName: name, ratio });
      setExportReport({
        ok: true,
        message: `Đã xuất file ${out.fileName} — mỗi slide là một slide PowerPoint thật (chữ sửa được), mở và sửa tiếp được trong Microsoft PowerPoint.`,
        warnings: [...(current.warnings || []), ...out.warnings],
      });
    } catch (e) {
      setExportReport({ ok: false, message: `Xuất PowerPoint thất bại: ${e?.message || "lỗi không rõ"} — nội dung đang soạn vẫn nguyên vẹn.`, warnings: [] });
    } finally { setExporting(false); }
  };

  const handleExport = docType === "word" ? handleExportWord : handleExportPptx;

  // ── Thao tác slide bằng nút (chế độ JSON, PowerPoint) ─────────────────
  // Cơ chế đồng bộ: parse + validate BẢN NHÁP JSON hiện tại (mã lỗi thì
  // từ chối thao tác, không đụng gì) → slideOps sửa đối tượng → serialize
  // JSON.stringify(…, null, 2) ghi lại vào bản nháp → dựng lại preview.
  // Sau thao tác, trạng thái "Chưa lưu" bật đúng vì bản nháp đã đổi.
  const handleSlideOp = (op, arg, fromIndex) => {
    if (mode !== "json" || docType !== "powerpoint") return;
    let obj;
    try {
      obj = JSON.parse(draft);
    } catch {
      showToast?.("Mã JSON đang sai cú pháp — sửa xong mới thao tác slide bằng nút được.", "error");
      return;
    }
    const schemaErrors = validateDocumentJson(obj, "powerpoint");
    if (schemaErrors.length) {
      setApplyErrors(schemaErrors.map((e) => ({
        message: e.path ? `${e.path}: ${e.message}` : e.message, path: e.path,
      })));
      showToast?.("Mã JSON đang có lỗi — sửa xong mới thao tác slide bằng nút được.", "error");
      return;
    }
    const commit = (result, message) => {
      if (!result) return;
      const src = JSON.stringify(result.json, null, 2);
      setDrafts((d) => ({ ...d, json: src }));
      // Preview dựng từ model chuyển TRỰC TIẾP (không qua validate) để
      // slide khung sườn "image" chưa có src vẫn hiện khung nhắc trong
      // preview; lần áp dụng tự động kế tiếp (khi sửa mã) sẽ báo đúng
      // trường src cần điền.
      setApplied(buildApplied("json", "powerpoint", { model: presentationJsonToModel(result.json) }));
      setAppliedSource(src);
      setApplyErrors([]);
      setSlideIndex(result.index);
      setNotice(message);
    };
    if (op === "add") {
      commit(insertSlideAfter(obj, slideIndex, arg),
        `Đã thêm slide mới sau slide ${slideIndex + 1} — hãy sửa nội dung của nó trong mã JSON rồi bấm Lưu.`);
    } else if (op === "duplicate") {
      commit(duplicateSlide(obj, slideIndex), "Đã nhân bản slide hiện tại — bản sao nằm ngay sau bản gốc.");
    } else if (op === "move") {
      commit(moveSlide(obj, slideIndex, arg), arg < 0 ? "Đã di chuyển slide lên trước." : "Đã di chuyển slide xuống sau.");
    } else if (op === "moveTo") {
      const from = typeof fromIndex === "number" ? fromIndex : slideIndex;
      commit(moveSlideTo(obj, from, arg), `Đã chuyển slide ${from + 1} tới vị trí ${arg + 1}.`);
    } else if (op === "delete") {
      const target = (obj.slides || [])[slideIndex];
      askConfirm({
        title: "Xoá slide",
        message: `Xoá slide ${slideIndex + 1}${target?.title ? ` "${target.title}"` : ""} khỏi bản nháp? Mã JSON sẽ được sửa ngay — bấm Lưu mới ghi lên máy chủ.`,
        confirmLabel: "Xoá slide",
        danger: true,
        onConfirm: () => commit(removeSlide(obj, slideIndex), "Đã xoá slide khỏi bản nháp."),
      });
    }
  };

  // ── Thanh định dạng chữ (desktop + mobile dùng CHUNG một đường) ────
  // Chế độ Beautiful: bọc thẻ/span quanh vùng đang bôi đen trong khung
  // soạn (qua CodeEditor.replaceRange — giữ undo, chảy qua realtime
  // apply như gõ tay; HTML lỗi vẫn bị pipeline chặn như cũ).
  // Chế độ Normal (Word): sửa ĐÚNG khối đích trong bản nháp JSON (khối
  // tại con trỏ hoặc khối chạm chọn ở xem trước mobile) bằng
  // applyBlockFormat rồi áp dụng ngay — cùng cơ chế với thao tác slide.
  // Mã JSON đang lỗi → từ chối thao tác, không đụng vào bản nháp.
  const applyFormat = (op) => {
    if (mode === "html") {
      const sel = editorRef.current?.getSelection();
      if (!sel) {
        showToast?.("Khung soạn chưa sẵn sàng — bấm vào khung soạn rồi thử lại.", "error");
        return;
      }
      // Kiểu tiêu đề ở Beautiful: đổi THẺ của khối chứa vùng chọn (cần
      // sửa cả thẻ mở/đóng ngoài vùng chọn) — chỉ áp được khi vùng chọn
      // nằm trọn trong một thẻ khối hoặc bao trọn cả phần tử.
      if (op.type === "heading") {
        const res = retitleHtmlBlock(draft, sel.from, sel.to, op.value);
        if (!res) {
          showToast?.("Hãy bôi đen trọn một đoạn văn hoặc một tiêu đề (toàn bộ chữ trong một thẻ) rồi chọn kiểu tiêu đề.", "error");
          return;
        }
        editorRef.current?.replaceRange(res.from, res.to, res.text);
        return;
      }
      if (sel.from === sel.to) {
        showToast?.("Hãy bôi đen đoạn chữ trong khung soạn trước khi áp định dạng.", "error");
        return;
      }
      const replacement = wrapHtmlSelection(draft, sel.from, sel.to, op);
      if (replacement == null) {
        showToast?.("Thao tác này chưa áp dụng được ở chế độ HTML/CSS — căn lề/danh sách sửa trực tiếp trong mã HTML.", "error");
        return;
      }
      editorRef.current?.replaceRange(sel.from, sel.to, replacement);
      return;
    }
    if (docType !== "word") {
      showToast?.("Thanh định dạng chữ áp dụng cho tài liệu Word (PowerPoint ở chế độ Normal dùng text thuần theo slide).", "error");
      return;
    }
    let obj;
    try {
      obj = JSON.parse(draft);
    } catch {
      showToast?.("Mã JSON đang sai cú pháp — sửa xong mới dùng thanh định dạng được.", "error");
      return;
    }
    const schemaErrors = validateDocumentJson(obj, "word");
    if (schemaErrors.length) {
      setApplyErrors(schemaErrors.map((e) => ({
        message: e.path ? `${e.path}: ${e.message}` : e.message, path: e.path,
      })));
      showToast?.("Mã JSON đang có lỗi — sửa xong mới dùng thanh định dạng được.", "error");
      return;
    }
    const blocks = Array.isArray(obj.blocks) ? obj.blocks : [];
    const idx = targetBlockIndex;
    if (idx == null || !blocks[idx]) {
      showToast?.("Hãy đặt con trỏ vào một khối nội dung trong khung soạn (hoặc chạm chọn khối ở Xem trước) trước.", "error");
      return;
    }
    const next = applyBlockFormat(blocks[idx], op);
    if (!next) {
      showToast?.("Khối đang chọn không áp dụng được thao tác này.", "error");
      return;
    }
    blocks[idx] = next;
    const src = JSON.stringify(obj, null, 2);
    setDrafts((d) => ({ ...d, json: src }));
    doApply(src, "json", docType);
  };

  // ── Giai đoạn 1 Word: các thao tác mới trên bản nháp JSON ─────────
  // Một cổng parse + validate DÙNG CHUNG cho mọi thao tác sửa bản nháp
  // JSON theo khối (chèn khối, thao tác bảng, tìm/thay, cấu hình
  // trang): mã đang lỗi thì từ chối thao tác, không đụng vào bản nháp.
  const parseWordDraft = () => {
    let obj;
    try {
      obj = JSON.parse(draft);
    } catch {
      showToast?.("Mã JSON đang sai cú pháp — sửa xong mới dùng được thao tác này.", "error");
      return null;
    }
    const schemaErrors = validateDocumentJson(obj, "word");
    if (schemaErrors.length) {
      setApplyErrors(schemaErrors.map((e) => ({
        message: e.path ? `${e.path}: ${e.message}` : e.message, path: e.path,
      })));
      showToast?.("Mã JSON đang có lỗi — sửa xong mới dùng được thao tác này.", "error");
      return null;
    }
    return obj;
  };
  const commitWordDraft = (obj) => {
    const src = JSON.stringify(obj, null, 2);
    setDrafts((d) => ({ ...d, json: src }));
    doApply(src, "json", docType);
    return src;
  };

  // Chèn các khối Word mới NGAY SAU khối đích (chưa có khối đích thì
  // thêm vào cuối tài liệu) — đường chèn của menu Chèn trên thanh công
  // cụ, nhân bản bảng và mẫu bảng cá nhân.
  const insertWordBlocks = (newBlocks, label) => {
    const obj = parseWordDraft();
    if (!obj) return false;
    const blocks = Array.isArray(obj.blocks) ? obj.blocks : [];
    const at = targetBlockIndex != null && blocks[targetBlockIndex]
      ? targetBlockIndex + 1
      : blocks.length;
    blocks.splice(at, 0, ...newBlocks);
    obj.blocks = blocks;
    commitWordDraft(obj);
    showToast?.(`Đã chèn ${label} — bấm Lưu để ghi lại.`, "success");
    return true;
  };

  // ── Tìm & thay thế nội dung (Normal) ──────────────────────────────
  const handleFindReplace = () => {
    if (mode === "html") editorRef.current?.openSearch();
    else setFindOpen(true);
  };
  const findReplaceCount = (q) => {
    try { return countWordMatches(JSON.parse(draft), q); } catch { return 0; }
  };
  const doFindReplace = (q, replacement, all) => {
    let obj;
    try {
      obj = JSON.parse(draft);
    } catch {
      showToast?.("Mã JSON đang sai cú pháp — sửa xong mới tìm/thay được.", "error");
      return 0;
    }
    const { json, count } = replaceWordMatches(obj, q, replacement, { all });
    if (count > 0) commitWordDraft(json);
    return count;
  };

  // ── Menu Chèn trên thanh công cụ Word ─────────────────────────────
  const handleInsertItem = (action) => {
    if (action === "image") {
      setTool("image");
      if (isMobileLayout) setMobileSheet("tools");
      return;
    }
    if (action === "pageNumber") {
      const current = validApplied?.model?.page || null;
      const turningOn = !current?.pageNumber;
      if (!current && !turningOn) return;
      applyPageConfig({ ...(current || {}), pageNumber: turningOn });
      showToast?.(turningOn
        ? "Đã bật đánh số trang — số trang thật sẽ có trong file DOCX; bản xem trước chỉ hiện dòng chân “Số trang”."
        : "Đã tắt đánh số trang.", "success");
      return;
    }
    const today = new Date();
    const dateText = `Ngày ${today.getDate()} tháng ${today.getMonth() + 1} năm ${today.getFullYear()}`;
    if (mode === "html") {
      const snippets = {
        table3: () => tableHtmlFromRows([["", "", ""], ["", "", ""], ["", "", ""]]),
        signature: () => wordBlockToHtml({ type: "signature", role: "Chức danh", name: "Họ và tên" }),
        date: () => `<p>${dateText}</p>`,
        pageBreak: () => wordBlockToHtml({ type: "pageBreak" }),
      };
      const make = snippets[action];
      if (make) insertSnippet(make(), { stay: true });
      return;
    }
    const blocksByAction = {
      table3: [{ type: "table", rows: [["", "", ""], ["", "", ""], ["", "", ""]] }],
      signature: [{ type: "signature", role: "Chức danh", name: "Họ và tên" }],
      date: [{ type: "paragraph", text: dateText }],
      pageBreak: [{ type: "pageBreak" }],
    };
    const labels = { table3: "bảng 3×3", signature: "khối chữ ký", date: "đoạn ngày tháng", pageBreak: "ngắt trang" };
    if (blocksByAction[action]) insertWordBlocks(blocksByAction[action], labels[action]);
  };

  // ── Cấu hình trang (tab Cài đặt + nút Số trang) ───────────────────
  // Ghi vào ĐÚNG nguồn của chế độ đang soạn: field `page` trong JSON
  // (Normal) hoặc khối <style id="docstudio-page"> (Beautiful) — đều
  // qua pipeline áp dụng + autosave như mọi thay đổi khác.
  const applyPageConfig = (cfg) => {
    const clean = cfg ? normalizePageConfig(cfg) : undefined;
    if (mode === "json") {
      const obj = parseWordDraft();
      if (!obj) return;
      if (clean) obj.page = clean;
      else delete obj.page;
      commitWordDraft(obj);
    } else {
      const src = applyPageToHtmlSource(draft, clean || null);
      setDrafts((d) => ({ ...d, html: src }));
      doApply(src, "html", docType);
    }
    showToast?.(clean
      ? "Đã áp dụng cấu hình trang vào tài liệu."
      : "Đã xoá cấu hình trang — tài liệu về mặc định cũ.", "success");
  };
  const handleSavePageDefault = (cfg) => {
    const saved = saveWordPageDefaults(cfg);
    setSavedPageDefault(saved || null);
    showToast?.(saved
      ? "Đã lưu cấu hình trang làm mặc định của bạn (trên máy này)."
      : "Cấu hình đang trống — chưa có gì để lưu làm mặc định.", "info");
  };

  // ── Thao tác trên khối bảng đang chọn (Normal) ────────────────────
  const handleTableOp = (op) => {
    const obj = parseWordDraft();
    if (!obj) return;
    const blocks = Array.isArray(obj.blocks) ? obj.blocks : [];
    const idx = targetBlockIndex;
    if (idx == null || blocks[idx]?.type !== "table") {
      showToast?.("Hãy đặt con trỏ vào một khối bảng trong khung soạn (hoặc chạm chọn bảng ở Xem trước) trước.", "error");
      return;
    }
    const block = blocks[idx];
    if (op.kind === "duplicate") {
      blocks.splice(idx + 1, 0, duplicateTableBlock(block));
      commitWordDraft(obj);
      showToast?.("Đã nhân bản bảng ngay bên dưới.", "success");
      return;
    }
    const ops = {
      addRow: () => [addTableRow(block), "Đã thêm một hàng vào cuối bảng."],
      removeRow: () => [removeTableRow(block), "Đã xoá hàng cuối của bảng."],
      addCol: () => [addTableColumn(block), "Đã thêm một cột vào cuối bảng."],
      removeCol: () => [removeTableColumn(block), "Đã xoá cột cuối của bảng."],
      sort: () => [sortTableByColumn(block, op.col, op.dir), `Đã sắp xếp bảng theo cột ${op.dir === "desc" ? "giảm dần" : "tăng dần"}.`],
      stt: () => [addSttColumn(block), "Đã thêm/cập nhật cột STT."],
      statsRow: () => [appendStatsRow(block, op.col, op.statKind), op.statKind === "avg" ? "Đã thêm hàng Trung bình vào cuối bảng." : "Đã thêm hàng Tổng vào cuối bảng."],
      equalize: () => [equalizeTableWidths(block), "Đã chia đều bề rộng các cột."],
    };
    const run = ops[op.kind];
    if (!run) return;
    const [next, message] = run();
    if (!next) {
      showToast?.("Thao tác này không áp dụng được cho bảng hiện tại.", "error");
      return;
    }
    blocks[idx] = next;
    commitWordDraft(obj);
    showToast?.(message, "success");
  };

  const handleSaveTableTemplate = (tplName) => {
    const obj = parseWordDraft();
    if (!obj) return;
    const block = (obj.blocks || [])[targetBlockIndex];
    if (!block || block.type !== "table") {
      showToast?.("Hãy chọn một khối bảng trước khi lưu mẫu.", "error");
      return;
    }
    const tpl = saveTableTemplate(tplName || `Mẫu bảng ${tableTemplates.length + 1}`, block);
    if (tpl) {
      setTableTemplates(loadTableTemplates());
      showToast?.(`Đã lưu mẫu bảng “${tpl.name}” — chèn lại từ tab Thành phần.`, "success");
    }
  };

  const handleInsertTableTemplate = (tpl) => {
    if (mode === "html") {
      insertSnippet(tableHtmlFromRows(tpl.rows), { stay: true });
      return;
    }
    insertWordBlocks([{
      type: "table",
      rows: tpl.rows.map((r) => [...r]),
      ...(Array.isArray(tpl.colWidths) ? { colWidths: [...tpl.colWidths] } : {}),
    }], `mẫu bảng “${tpl.name}”`);
  };

  const handleRemoveTableTemplate = (tpl) => {
    removeTableTemplate(tpl.id);
    setTableTemplates(loadTableTemplates());
    showToast?.(`Đã xoá mẫu bảng “${tpl.name}”.`, "success");
  };

  const handleFormat = () => {
    const res = editorRef.current?.format();
    if (res && !res.ok && res.error) {
      setApplyErrors([{
        message: `JSON sai cú pháp${res.error.line ? ` ở dòng ${res.error.line}, cột ${res.error.column}` : ""}: ${res.error.message}`,
        line: res.error.line,
      }]);
    }
  };

  // ── Công cụ chèn nhanh ở rail trái ────────────────────────────────────
  // stay = giữ nguyên panel đang mở (thư viện Thành phần: giáo viên chèn
  // liên tiếp nhiều mẫu); mặc định giữ hành vi cũ — chèn xong về Nội dung.
  const insertSnippet = (snippet, { stay = false } = {}) => {
    const ok = editorRef.current?.insert(`\n${snippet}\n`);
    if (!ok) {
      showToast?.("Chưa chèn được — bấm vào khung mã nguồn rồi thử lại.", "error");
      return false;
    }
    if (!stay) setTool("content");
    showToast?.("Đã chèn vào mã nguồn — preview tự cập nhật.", "success");
    return true;
  };

  const appendJsonItem = (mutate, label, { stay = false, message = null, jumpIndex = null } = {}) => {
    let obj;
    try {
      obj = JSON.parse(draft);
    } catch {
      showToast?.("Mã JSON đang sai cú pháp — sửa trước khi chèn nội dung.", "error");
      return;
    }
    mutate(obj);
    const src = JSON.stringify(obj, null, 2);
    setDrafts((d) => ({ ...d, json: src }));
    doApply(src, "json", docType);
    if (docType === "powerpoint" && Array.isArray(obj.slides)) {
      setSlideIndex(jumpIndex ?? obj.slides.length - 1);
    }
    if (!stay) setTool("content");
    showToast?.(message ?? `Đã thêm ${label} — bấm Lưu để ghi lại.`, "success");
  };

  // ── Thư viện Thành phần: mẫu nào ĐÃ CÓ trong tài liệu hiện tại
  // (nhận diện bằng componentMatch theo đúng nội dung mẫu) thì thẻ hiện
  // nút "Update" và bấm vào sẽ thay đúng phần tử đó tại chỗ; mẫu chưa
  // có hiện nút "Tạo mới" và chèn qua các đường chèn hiện có (snippet
  // HTML tại con trỏ / thêm khối Word / thêm slide).
  useEffect(() => { setPendingPlace(null); }, [mode, docType]);
  useEffect(() => {
    if (!pendingPlace) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setPendingPlace(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingPlace]);

  const componentPresence = useMemo(() => {
    const map = new Map();
    if (mode === "html") {
      for (const comp of COMPONENTS) map.set(comp.id, !!findComponentInHtml(draft, comp));
      return map;
    }
    let doc = null;
    try { doc = JSON.parse(draft); } catch { /* JSON đang sai cú pháp: coi như chưa có gì */ }
    for (const comp of COMPONENTS) {
      map.set(comp.id, docType === "word"
        ? findComponentInBlocks(doc?.blocks, comp) >= 0
        : findComponentInSlides(doc?.slides, comp) >= 0);
    }
    return map;
  }, [draft, mode, docType]);

  const handleInsertComponent = (comp) => {
    if (componentPresence.get(comp.id)) {
      // ── Update: thay đúng phần tử đã có tại chỗ ──
      if (mode === "html") {
        const src = editorRef.current?.getValue?.() ?? draft;
        const span = findComponentInHtml(src, comp);
        if (span && editorRef.current?.replaceRange(span.from, span.to, comp.html())) {
          showToast?.(`Đã cập nhật thành phần “${comp.name}” tại chỗ trong tài liệu.`, "success");
        } else {
          showToast?.("Không tìm lại được phần tử để cập nhật — bấm vào khung mã nguồn rồi thử lại.", "error");
        }
        return;
      }
      if (docType === "word") {
        appendJsonItem((o) => {
          const idx = findComponentInBlocks(o.blocks || [], comp);
          if (idx >= 0) o.blocks.splice(idx, comp.word().length, ...comp.word());
        }, `thành phần “${comp.name}”`, {
          stay: true,
          message: `Đã cập nhật thành phần “${comp.name}” tại chỗ — bấm Lưu để ghi lại.`,
        });
        return;
      }
      if (typeof comp.ppt === "function") {
        let parsed = null;
        try { parsed = JSON.parse(draft); } catch { /* JSON lỗi: appendJsonItem sẽ báo */ }
        const slideIdx = findComponentInSlides(parsed?.slides, comp);
        appendJsonItem((o) => {
          const idx = findComponentInSlides(o.slides || [], comp);
          if (idx >= 0) o.slides.splice(idx, 1, comp.ppt());
        }, `slide “${comp.name}”`, {
          stay: true,
          jumpIndex: slideIdx >= 0 ? slideIdx : null,
          message: `Đã cập nhật slide “${comp.name}” tại chỗ — bấm Lưu để ghi lại.`,
        });
        return;
      }
    }
    // ── Tạo mới ở tài liệu Word (desktop): vào chế độ đặt — phần tử
    // hiện dạng bóng mờ trong khung Xem trước, giáo viên di chuột tới
    // vị trí muốn chèn rồi bấm để đặt (xem handlePlaceComponent).
    if (docType === "word" && !interactivePreview) {
      setPendingPlace({ comp });
      openPreview();
      showToast?.(`Di chuột trong khung Xem trước tới vị trí muốn chèn “${comp.name}” rồi bấm để đặt — Esc để huỷ.`, "success");
      return;
    }
    if (mode === "html") {
      insertSnippet(comp.html(), { stay: true });
      return;
    }
    if (docType === "word") {
      appendJsonItem((o) => {
        o.blocks = [...(o.blocks || []), ...comp.word()];
      }, `thành phần “${comp.name}”`, { stay: true });
      return;
    }
    if (typeof comp.ppt === "function") {
      appendJsonItem((o) => {
        o.slides = [...(o.slides || []), comp.ppt()];
      }, `slide “${comp.name}”`, { stay: true });
    } else {
      showToast?.(`Thành phần “${comp.name}” chỉ dùng cho tài liệu Word.`, "error");
    }
  };

  // Chốt vị trí đặt: childIndex là chỉ số phần tử cấp 1 trong preview
  // (0 = trước phần tử đầu, n = sau phần tử cuối) do framePlacer báo.
  const handlePlaceComponent = (childIndex) => {
    const comp = pendingPlace?.comp;
    if (!comp) return;
    if (mode === "html") {
      const src = editorRef.current?.getValue?.() ?? draft;
      const spans = htmlTopLevelSpans(src);
      let offset;
      if (!spans.length) {
        const bodyTag = /<body\b[^>]*>/i.exec(src);
        offset = bodyTag ? bodyTag.index + bodyTag[0].length : src.length;
      } else if (childIndex <= 0) {
        offset = spans[0].from;
      } else if (childIndex >= spans.length) {
        offset = spans[spans.length - 1].to;
      } else {
        offset = spans[childIndex].from;
      }
      if (editorRef.current?.replaceRange(offset, offset, `\n${comp.html()}\n`)) {
        showToast?.(`Đã đặt “${comp.name}” vào vị trí đã chọn.`, "success");
        setPendingPlace(null);
      } else {
        showToast?.("Chưa đặt được — bấm vào khung mã nguồn rồi thử lại.", "error");
      }
      return;
    }
    appendJsonItem((o) => {
      if (!Array.isArray(o.blocks)) o.blocks = [];
      const idx = Math.max(0, Math.min(childIndex, o.blocks.length));
      o.blocks.splice(idx, 0, ...comp.word());
    }, `thành phần “${comp.name}”`, {
      stay: true,
      message: `Đã đặt “${comp.name}” vào vị trí đã chọn — bấm Lưu để ghi lại.`,
    });
    setPendingPlace(null);
  };

  const parseTableText = (text) => String(text || "")
    .split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    .map((line) => line.split("|").map((cell) => cell.trim()));

  // Chọn ảnh từ hộp thoại dùng chung ImagePickerModal (thư viện ảnh qua
  // API /images, dán link có kiểm tra, tải lên Cloudinary qua đúng
  // POST /images/upload): chỉ ĐẶT đường dẫn vào ô "Đường dẫn ảnh" — đường
  // chèn vào tài liệu vẫn là handleInsertImage như cũ (thẻ <img> ở chế độ
  // HTML, khối image ở Word, slide image ở PowerPoint). Tài liệu chỉ lưu
  // URL nên không còn trần 600 KB của cách nhúng data URI cũ, và ảnh tải
  // lên nằm trong thư viện dùng chung cho lần sau.
  const handlePickDocumentImage = (url) => {
    if (!url) return;
    setSrcPreviewState("idle");
    setToolForm((f) => ({
      ...f,
      src: url,
      alt: f.alt || fileNameToAlt(url),
    }));
    showToast?.("Đã chọn ảnh — bấm Chèn hình ảnh để đưa vào tài liệu.", "success");
  };

  const handleInsertImage = () => {
    const src = toolForm.src.trim();
    if (!src) { showToast?.("Nhập URL/đường dẫn ảnh trước.", "error"); return; }
    const alt = toolForm.alt.trim();
    if (mode === "html") {
      insertSnippet(`<img src="${escAttr(src)}" alt="${escAttr(alt)}" style="max-width:100%;height:auto">`);
      return;
    }
    if (docType === "word") {
      appendJsonItem((o) => { o.blocks = [...(o.blocks || []), { type: "image", src, alt }]; }, "khối hình ảnh");
    } else {
      appendJsonItem((o) => {
        o.slides = [...(o.slides || []), { type: "image", title: toolForm.title.trim() || "Hình ảnh", src, alt }];
      }, "slide hình ảnh");
    }
  };

  const handleInsertTable = () => {
    const rows = parseTableText(toolForm.text);
    if (!rows.length || rows.some((row) => row.length === 0)) {
      showToast?.("Nhập bảng dạng mỗi dòng một hàng, các ô cách nhau bằng dấu |", "error");
      return;
    }
    if (mode === "html") {
      const html = [
        '<table border="1" cellspacing="0" cellpadding="8" style="border-collapse:collapse;width:100%">',
        ...rows.map((row, ri) => `  <tr>${row.map((cell) => (
          ri === 0 ? `<th>${escHtml(cell)}</th>` : `<td>${escHtml(cell)}</td>`
        )).join("")}</tr>`),
        "</table>",
      ].join("\n");
      insertSnippet(html);
      return;
    }
    if (docType === "word") {
      appendJsonItem((o) => { o.blocks = [...(o.blocks || []), { type: "table", rows }]; }, "bảng");
    } else {
      appendJsonItem((o) => {
        o.slides = [...(o.slides || []), { type: "table", title: toolForm.title.trim() || "Bảng", rows }];
      }, "slide bảng");
    }
  };

  const handleInsertList = () => {
    const items = toolForm.text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (!items.length) { showToast?.("Nhập ít nhất một mục danh sách.", "error"); return; }
    if (mode === "html") {
      const tag = toolForm.ordered ? "ol" : "ul";
      insertSnippet(`<${tag}>\n${items.map((item) => `  <li>${escHtml(item)}</li>`).join("\n")}\n</${tag}>`);
      return;
    }
    if (docType === "word") {
      appendJsonItem((o) => {
        o.blocks = [...(o.blocks || []), { type: "list", ordered: toolForm.ordered, items }];
      }, "danh sách");
    } else {
      appendJsonItem((o) => {
        o.slides = [...(o.slides || []), {
          type: "content", title: toolForm.title.trim() || "Danh sách", content: items,
        }];
      }, "slide danh sách");
    }
  };

  const handleInsertQuote = () => {
    const text = toolForm.text.trim();
    if (!text) { showToast?.("Nhập nội dung trích dẫn trước.", "error"); return; }
    if (mode === "html") {
      insertSnippet(`<blockquote style="margin:16px 0;padding:8px 16px;border-left:4px solid #cbd5e1;color:#475569;font-style:italic">${escHtml(text).replace(/\n/g, "<br>")}</blockquote>`);
      return;
    }
    if (docType === "word") {
      appendJsonItem((o) => { o.blocks = [...(o.blocks || []), { type: "paragraph", text: `“${text}”` }]; }, "trích dẫn");
    } else {
      appendJsonItem((o) => {
        o.slides = [...(o.slides || []), { type: "content", title: "Trích dẫn", content: [`“${text}”`] }];
      }, "slide trích dẫn");
    }
  };

  // ── Kéo thanh phân chia ───────────────────────────────────────────────
  const startDrag = (e) => {
    e.preventDefault();
    const container = splitRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const move = (ev) => {
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplit(Math.min(75, Math.max(25, pct)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const toggleFullscreen = () => {
    const el = previewRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    else el.requestFullscreen?.().catch(() => { });
  };

  // Đóng/mở pane Xem trước (§5): nút X ở đầu pane — trên mobile X quay
  // về khung soạn như cũ; trên desktop X thu gọn hẳn pane (editor nới
  // rộng theo), mở lại bằng nút "Xem trước" ở đầu khung soạn. Pane chỉ
  // ẩn bằng CSS (class is-closed), không unmount → nội dung/zoom/cuộn
  // giữ nguyên, dữ liệu đang soạn không bị động vào.
  const closePreview = () => {
    if (showPreviewMobile) setShowPreviewMobile(false);
    else setPreviewOpen(false);
  };
  const openPreview = () => {
    setPreviewOpen(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) setShowPreviewMobile(true);
  };

  // In / lưu PDF: chỉ áp dụng khi preview là iframe sandbox (Word mọi
  // chế độ + PowerPoint chế độ HTML) — trang cha gọi print() lên chính
  // tài liệu trong iframe, trình duyệt mở hộp thoại in và giáo viên
  // chọn "Lưu dưới dạng PDF" là có PDF thật. Nhờ vậy bản in CHỈ chứa
  // nội dung tài liệu (không lẫn giao diện app); khổ giấy/lề/ngắt trang
  // do CSS @page + @media print nằm sẵn trong tài liệu xem trước quyết
  // định (xem WORD_PREVIEW_CSS trong modelRender.js). Điều kiện cần:
  // sandbox của iframe phải có allow-modals, nếu không Chrome âm thầm
  // bỏ qua print() — SandboxFrame đã bật cờ này. Preview slide dạng DOM
  // (PowerPoint JSON) không in sạch được nên không hiện nút ở đó.
  const handlePrintPreview = () => {
    const frame = previewRef.current?.querySelector("iframe");
    const win = frame?.contentWindow;
    if (!win) {
      showToast?.("Bản xem trước chưa sẵn sàng để in — chờ một chút rồi thử lại.", "error");
      return;
    }
    try {
      win.focus();
      win.print();
    } catch {
      showToast?.("Trình duyệt không mở được hộp thoại in cho bản xem trước.", "error");
    }
  };

  if (loading) {
    return <div className="docstudio-screen" style={themeStyle}><div className="document-studio-editor__text admin-muted-text">Đang tải tài liệu…</div></div>;
  }
  if (loadError) {
    return (
      <div className="docstudio-screen" style={themeStyle}>
        <div className="document-studio-editor__block">
          <p className="document-studio-editor__text--2">{loadError}</p>
          <Button type="button" onClick={goList} className="document-studio-editor__button admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Về danh sách</Button>
        </div>
      </div>
    );
  }

  // const warnings = validApplied?.warnings || []; // Not used currently

  const renderToolPanel = () => {
    if (tool === "templates") {
      const list = templatesFor(docType);
      const matching = list.filter((tpl) => matchesQuery(
        templateQuery,
        [tpl.name, tpl.categoryLabel, tpl.subjects, ...(tpl.tags || [])].join(" "),
      ));
      return (
        <aside className="docstudio-flyout">
          <h3>Mẫu {docType === "word" ? "Word" : "PowerPoint"} có sẵn</h3>
          <p className="docstudio-flyout-hint">
            {list.length} mẫu thiết kế riêng. Nạp mẫu sẽ thay thế nội dung đang soạn sau khi bạn xác nhận.
          </p>
          <label className="docstudio-template-search">
            <Search className="document-studio-editor__search" />
            <Input variant="plain" eventChange value={templateQuery} onChange={(e) => setTemplateQuery(e.target.value)}
              placeholder="Tìm mẫu theo tên, môn…" aria-label="Tìm mẫu" />
          </label>
          <div className="docstudio-template-list">
            {matching.map((tpl) => (
              <Button key={tpl.id} type="button"
                className="docstudio-template"
                onClick={() => loadCatalogTemplate(tpl)}>
                <span className="docstudio-template-swatch" style={{
                  "--sw-a": tpl.theme.accent,
                  "--sw-b": tpl.theme.accent2,
                  "--sw-soft": tpl.theme.soft,
                }} aria-hidden="true">
                  <i /><i /><i />
                </span>
                <span className="document-studio-editor__text--3 admin-min-width-zero">
                  <b>{tpl.name}</b>
                  <small>{tpl.categoryLabel} · {modeName(tpl.defaultMode)} · {tpl.gradeRange}</small>
                </span>
              </Button>
            ))}
            {!matching.length && (
              <p className="docstudio-template-empty">Không có mẫu phù hợp từ khóa.</p>
            )}
          </div>
          <Button type="button" className="docstudio-btn-primary" onClick={() => leaveTo("/dashboard/documents/templates")}>
            <LayoutTemplate className="document-studio-editor__layout-template" /> Mở thư viện đầy đủ
          </Button>
          <Button type="button" className="docstudio-btn-ghost" onClick={() => setUploadOpen(true)}>
            <Upload className="document-studio-editor__upload" /> Tải file lên (DOCX/PPTX/HTML/JSON)
          </Button>
        </aside>
      );
    }

    if (tool === "settings") {
      return (
        <aside className="docstudio-flyout">
          <h3>Cài đặt tài liệu</h3>
          <label className="docstudio-label" htmlFor="docstudio-name">Tên tài liệu</label>
          <Input variant="plain" eventChange id="docstudio-name" className="docstudio-input" value={name}
            onChange={(e) => setName(e.target.value)} placeholder="Tên tài liệu…" />

          {docType === "word" && (
            <PageSettings
              key={JSON.stringify(validApplied?.model?.page || null)}
              value={validApplied?.model?.page || null}
              hasTheme={Boolean(validApplied?.model?.theme)}
              savedDefault={savedPageDefault}
              onApply={applyPageConfig}
              onSaveDefault={handleSavePageDefault}
              onClear={() => applyPageConfig(null)}
            />
          )}

          {docType === "powerpoint" && (
            <>
              <label className="docstudio-label" htmlFor="docstudio-ratio">Tỷ lệ slide</label>
              <Select variant="plain" eventChange id="docstudio-ratio" className="docstudio-select" value={ratio}
                onChange={(e) => setRatio(e.target.value)}>
                <option value="16:9">16:9 (mặc định)</option>
                <option value="4:3">4:3</option>
              </Select>
            </>
          )}

          <label className="docstudio-check">
            <Input variant="plain" eventChange type="checkbox" checked={autosave}
              onChange={(e) => setAutosave(e.target.checked)} />
            Tự động lưu bản nháp khi soạn
          </label>

          <div className="document-studio-editor__panel">
            <span className="docstudio-label">Tạo nội dung với AI</span>
            <p className="document-studio-editor__text--4 docstudio-flyout-hint">
              {docType === "word"
                ? "Nhập yêu cầu, AI sẽ sinh mã HTML hoặc JSON phù hợp cho loại tài liệu hiện tại."
                : "Nhập yêu cầu, AI sẽ tạo slide PowerPoint với nội dung phù hợp."}
            </p>

            <div className="document-studio-editor__block--2">
              <div className="document-studio-editor__layout admin-flex-row">
                <Button type="button" className="docstudio-btn-small" onClick={() => setAiPrompt("Tạo giáo án bài toán lớp 3 về phép nhân")}>
                  Toán học
                </Button>
                <Button type="button" className="docstudio-btn-small" onClick={() => setAiPrompt("Tạo bài giảng ngữ văn về tác phẩm văn học")}>
                  Ngữ văn
                </Button>
                <Button type="button" className="docstudio-btn-small" onClick={() => setAiPrompt("Tạo slide bài giảng khoa học tự nhiên")}>
                  Khoa học
                </Button>
                <Button type="button" className="docstudio-btn-small" onClick={() => setAiPrompt("Tạo tài liệu ôn tập lịch sử")}>
                  Lịch sử
                </Button>
              </div>
            </div>

            <div className="document-studio-editor__layout--2 admin-flex-row">
              <Input type="textarea" variant="plain" eventChange id="docstudio-ai-prompt" className="document-studio-editor__textarea admin-flex-grow docstudio-input"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Nhập yêu cầu chi tiết... VD: Tạo giáo án bài toán lớp 3 về phép nhân với 3 ví dụ minh họa và bài tập thực hành..." />
            </div>

            <div className="document-studio-editor__layout--3 admin-flex-row">
              <Button type="button" className="document-studio-editor__button--2 admin-flex-grow docstudio-btn-primary" onClick={handleAiGenerate} disabled={generating}>
                <Sparkles className="document-studio-editor__sparkles" /> {generating ? "Đang tạo…" : `Tạo ${docType === "word" ? "Word" : "PowerPoint"}`}
              </Button>
            </div>

            <p className="document-studio-editor__text--5 docstudio-flyout-hint">
              {docType === "word"
                ? <>AI sẽ tạo nội dung phù hợp với chế độ <strong>{mode === "html" ? "HTML/CSS" : "Normal"}</strong> và loại tài liệu <strong>Word</strong>.</>
                : <>AI sẽ tạo nội dung cho <strong>PowerPoint</strong> với các slide được thiết kế sẵn.</>}
            </p>
          </div>

          <Button type="button" className="docstudio-btn-primary" onClick={handleSave} disabled={saving}>
            <Save className="document-studio-editor__save" /> {saving ? "Đang lưu…" : "Lưu tài liệu"}
          </Button>
          <Button type="button" className="docstudio-btn-ghost" onClick={handleDuplicate} disabled={duplicating}>
            <Copy className="document-studio-editor__copy" /> {duplicating ? "Đang nhân bản…" : "Nhân bản tài liệu"}
          </Button>
          <Button type="button" className="docstudio-btn-ghost" onClick={convertIntoCurrent}>
            <ArrowLeftRight className="document-studio-editor__arrow-left-right" /> Chuyển đổi từ {modeName(mode === "html" ? "json" : "html")}
          </Button>
          <Button type="button" className="docstudio-btn-ghost" onClick={leaveEditor}>
            <ArrowLeft className="document-studio-editor__arrow-left" /> Về danh sách tài liệu
          </Button>
        </aside>
      );
    }

    if (tool === "image") {
      const srcValue = toolForm.src.trim();
      return (
        <aside className="docstudio-flyout">
          <h3>Chèn hình ảnh</h3>
          <p className="docstudio-flyout-hint">
            {mode === "html" ? "Chèn thẻ <img> tại vị trí con trỏ." : docType === "word" ? "Thêm một khối hình ảnh vào cuối tài liệu." : "Thêm một slide hình ảnh vào cuối bài."}
          </p>
          <Button type="button" className="docstudio-btn-ghost" onClick={() => setImagePickerOpen(true)}>
            <ImageIcon className="document-studio-editor__image-icon" /> Thư viện ảnh / tải lên / dán link…
          </Button>
          <p className="docstudio-flyout-hint">
            Chọn ảnh có sẵn trong thư viện ảnh dùng chung, tải ảnh mới lên thư viện, hoặc dán link ảnh — tài liệu chỉ lưu đường dẫn nên không bị nặng file.
          </p>
          <label className="docstudio-label" htmlFor="docstudio-img-src">Đường dẫn ảnh</label>
          <Input variant="plain" eventChange id="docstudio-img-src" className="docstudio-input" value={toolForm.src}
            onChange={(e) => { setSrcPreviewState("idle"); setToolForm((f) => ({ ...f, src: e.target.value })); }}
            placeholder="https://… hoặc /images/…" />
          {srcValue && (
            <div className="docstudio-img-preview">
              <img key={srcValue} src={srcValue} alt=""
                onLoad={() => setSrcPreviewState("ok")}
                onError={() => setSrcPreviewState("error")} />
              {srcPreviewState === "error" && (
                <p className="docstudio-img-error" role="alert">
                  Chưa tải được ảnh từ đường dẫn này — kiểm tra lại link; ảnh hỏng sẽ không hiện trong bản xem trước và khi xuất file.
                </p>
              )}
            </div>
          )}
          {docType === "powerpoint" && mode === "json" && (
            <>
              <label className="docstudio-label" htmlFor="docstudio-img-title">Tiêu đề slide</label>
              <Input variant="plain" eventChange id="docstudio-img-title" className="docstudio-input" value={toolForm.title}
                onChange={(e) => setToolForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="VD: Hình minh hoạ" />
            </>
          )}
          <label className="docstudio-label" htmlFor="docstudio-img-alt">Mô tả ảnh (alt)</label>
          <Input variant="plain" eventChange id="docstudio-img-alt" className="docstudio-input" value={toolForm.alt}
            onChange={(e) => setToolForm((f) => ({ ...f, alt: e.target.value }))}
            placeholder="Mô tả ngắn cho ảnh" />
          <Button type="button" className="docstudio-btn-primary" onClick={handleInsertImage}>
            <ImageIcon className="document-studio-editor__image-icon" /> Chèn hình ảnh
          </Button>
        </aside>
      );
    }

    // Form tuỳ chỉnh cũ (bảng / danh sách / trích dẫn tự nhập) — giữ
    // nguyên handler và toolForm, nay mở từ mục Thành phần.
    const renderCustomForm = (kind) => {
      const isTable = kind === "table";
      const kindLabel = CUSTOM_FORM_KINDS.find((k) => k.id === kind)?.label || "Tuỳ chỉnh";
      return (
        <aside className="docstudio-flyout">
          <Button type="button" className="docstudio-comp-back" onClick={() => setCustomKind(null)}>
            <ArrowLeft className="document-studio-editor__arrow-left--2" /> Thư viện thành phần
          </Button>
          <h3>{kindLabel}</h3>
          <p className="docstudio-flyout-hint">
            {isTable
              ? "Mỗi dòng là một hàng, các ô cách nhau bằng dấu |. Hàng đầu tiên là hàng tiêu đề."
              : "Mỗi dòng là một mục. Nội dung sẽ được chèn vào bản nháp hiện tại."}
          </p>
          {(docType === "powerpoint" && mode === "json") && (
            <>
              <label className="docstudio-label" htmlFor="docstudio-tool-title">Tiêu đề slide</label>
              <Input variant="plain" eventChange id="docstudio-tool-title" className="docstudio-input" value={toolForm.title}
                onChange={(e) => setToolForm((f) => ({ ...f, title: e.target.value }))}
                placeholder={isTable ? "VD: Bảng so sánh" : "VD: Mục tiêu bài học"} />
            </>
          )}
          <label className="docstudio-label" htmlFor="docstudio-tool-text">
            {isTable ? "Nội dung bảng" : kind === "quote" ? "Nội dung trích dẫn" : "Các mục"}
          </label>
          <Input type="textarea" variant="plain" eventChange id="docstudio-tool-text" className="docstudio-textarea" value={toolForm.text}
            onChange={(e) => setToolForm((f) => ({ ...f, text: e.target.value }))}
            placeholder={isTable ? "Cột 1 | Cột 2\nÔ 1 | Ô 2" : "Mục 1\nMục 2"} />
          {kind === "list" && (
            <label className="docstudio-check">
              <Input variant="plain" eventChange type="checkbox" checked={toolForm.ordered}
                onChange={(e) => setToolForm((f) => ({ ...f, ordered: e.target.checked }))} />
              Danh sách có thứ tự (1, 2, 3…)
            </label>
          )}
          <Button type="button" className="docstudio-btn-primary" onClick={
            isTable ? handleInsertTable : kind === "list" ? handleInsertList : handleInsertQuote
          }>
            <Play className="document-studio-editor__play" /> Chèn vào tài liệu
          </Button>
        </aside>
      );
    };

    if (tool === "components") {
      if (customKind) return renderCustomForm(customKind);
      const matching = COMPONENTS.filter((comp) => {
        if (componentGroup !== "all" && comp.group !== componentGroup) return false;
        const groupLabel = COMPONENT_GROUPS.find((g) => g.id === comp.group)?.label || "";
        return matchesQuery(componentQuery, comp.name, comp.keywords || "", groupLabel);
      });
      const groupsToShow = COMPONENT_GROUPS
        .map((g) => ({ ...g, items: matching.filter((c) => c.group === g.id) }))
        .filter((g) => g.items.length);
      return (
        <aside className="docstudio-flyout">
          <h3>Thư viện thành phần</h3>
          <p className="docstudio-flyout-hint">
            {mode === "html"
              ? "Bấm vào một mẫu để chèn tại vị trí con trỏ trong khung mã nguồn."
              : docType === "word"
                ? "Bấm vào một mẫu để thêm vào cuối tài liệu."
                : "Bấm vào một mẫu để thêm thành slide mới ở cuối bài."}
            {" "}Mẫu đã có trong tài liệu hiện nút <strong>Cập nhật</strong> — bấm để cập nhật đúng phần tử đó tại chỗ, không chèn thêm bản nữa; mẫu chưa có hiện nút <strong>Tạo mới</strong> — bấm rồi di chuột trong khung Xem trước tới vị trí muốn chèn và bấm để đặt. Nội dung chèn xong sửa lại như nội dung thường.
          </p>
          <label className="docstudio-template-search">
            <Search className="document-studio-editor__search" />
            <Input variant="plain" eventChange value={componentQuery} onChange={(e) => setComponentQuery(e.target.value)}
              placeholder="Tìm thành phần (gõ không dấu cũng được)…" aria-label="Tìm thành phần" />
          </label>
          <div className="docstudio-comp-chips" role="tablist" aria-label="Lọc theo nhóm thành phần">
            {[{ id: "all", label: "Tất cả" }, ...COMPONENT_GROUPS].map((g) => (
              <Button key={g.id} type="button" role="tab" aria-selected={componentGroup === g.id}
                className={`docstudio-comp-chip ${componentGroup === g.id ? "is-active" : ""}`}
                onClick={() => setComponentGroup(g.id)}>
                {g.label}
              </Button>
            ))}
          </div>
          <div className="docstudio-comp-list">
            {groupsToShow.map((g) => (
              <div key={g.id} className="docstudio-comp-group">
                <h4>{g.label}</h4>
                <div className="docstudio-comp-grid">
                  {g.items.map((comp) => (
                    <ComponentCard key={comp.id} comp={comp}
                      available={componentAvailable(comp, mode, docType)}
                      exists={!!componentPresence.get(comp.id)}
                      onInsert={handleInsertComponent} />
                  ))}
                </div>
              </div>
            ))}
            {!groupsToShow.length && (
              <p className="docstudio-template-empty">Không có thành phần phù hợp từ khóa.</p>
            )}
          </div>
          <div className="docstudio-comp-custom">
            <span className="docstudio-label">Hoặc tự tạo nội dung</span>
            <div className="docstudio-comp-custom-btns">
              {CUSTOM_FORM_KINDS.map((k) => (
                <Button key={k.id} type="button" className="docstudio-comp-custom-btn"
                  onClick={() => setCustomKind(k.id)}>
                  {k.label}…
                </Button>
              ))}
            </div>
          </div>
          {docType === "word" && tableTemplates.length > 0 && (
            <TableTemplateList templates={tableTemplates}
              onInsert={handleInsertTableTemplate} onRemove={handleRemoveTableTemplate} />
          )}
        </aside>
      );
    }

    return null;
  };

  return (
    <div className={`docstudio-screen ${docType === "powerpoint" ? "is-powerpoint" : "is-word"}`} style={themeStyle}>
      {/* ── Thanh trên cùng ─────────────────────────────────────────── */}
      <header className="docstudio-topbar">
        <Button type="button" onClick={leaveEditor} className="docstudio-ghost-btn" title="Quay lại danh sách tài liệu">
          <ArrowLeft className="document-studio-editor__arrow-left" /> <span className="document-studio-editor__text--6">Quay lại</span>
        </Button>
        <Button type="button" onClick={leaveEditor} className="docstudio-logo" title="Về danh sách tài liệu">
          <BookOpen className="document-studio-editor__book-open" />
        </Button>
        <span className="document-studio-editor__text--7 docstudio-topbar-sep" />
        <div className="document-studio-editor__block--3 admin-min-width-zero">
          <h1 className="docstudio-topbar-title">Teacher Document Studio</h1>
          <Input variant="plain" eventChange value={name} onChange={(e) => setName(e.target.value)}
            className="docstudio-name-input" placeholder="Tên tài liệu…" aria-label="Tên tài liệu" />
        </div>

        <div className="document-studio-editor__layout--4 admin-flex-row">
          <span className={`docstudio-save-state ${saveFailed && isDirty ? "is-failed" : isDirty ? "is-dirty" : "is-saved"}`}
            title={saveFailed ? "Lần lưu gần nhất thất bại — kiểm tra kết nối mạng rồi bấm Lưu lại" : undefined}>
            {saving ? "Đang lưu…"
              : saveFailed && isDirty ? "⚠ Không lưu được"
                : isDirty ? "● Có thay đổi chưa lưu"
                  : lastSaved
                    ? `✓ Đã lưu${lastSaved.auto ? " tự động" : ""} lúc ${lastSaved.at.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                    : "✓ Đã lưu"}
          </span>
          <Button type="button" className="docstudio-ai-btn" onClick={() => setAiOpen(true)}>
            <Sparkles className="document-studio-editor__sparkles" /> <span className="document-studio-editor__text--6">Trợ lý AI</span>
          </Button>
          <Button type="button" className="docstudio-ghost-btn" onClick={leaveEditor}>
            <FolderOpen className="document-studio-editor__folder-open" /> <span className="document-studio-editor__text--8">Tài liệu của tôi</span>
          </Button>
          <span className="docstudio-avatar" title="Giáo viên"><UserRound className="document-studio-editor__user-round" /></span>
          <Button type="button" className="document-studio-editor__button--3 docstudio-export-btn" onClick={handleExport} disabled={exporting}
            title={`Xuất file ${docType === "word" ? ".docx" : ".pptx"} thật`}>
            <Download className="document-studio-editor__download" /> {exporting ? "Đang xuất…" : theme.exportLabel}
          </Button>
          <Button type="button" className="docstudio-save-btn" onClick={handleSave} disabled={saving}>
            <Save className="document-studio-editor__save" /> <span className="document-studio-editor__text--6">Lưu</span>
          </Button>
        </div>
      </header>

      {pendingPlace && (
        <div className="docstudio-placebar" role="status">
          <MousePointerClick className="document-studio-editor__mouse-pointer-click" />
          <span>
            Đang đặt: <strong>{pendingPlace.comp.name}</strong> — di chuột trong khung
            Xem trước tới vị trí muốn chèn rồi bấm để đặt phần tử vào đó.
          </span>
          <Button type="button" onClick={() => setPendingPlace(null)}>Huỷ (Esc)</Button>
        </div>
      )}

      {/* {notice && (
        <div className="mx-3 mt-2 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[13px] text-sky-900" role="status">
          <span className="flex-1">{notice}</span>
          <Button type="button" className="shrink-0" onClick={() => setNotice("")} aria-label="Đóng thông báo">
            <X className="h-4 w-4" />
          </Button>
        </div>
      )} */}

      <div className="docstudio-body">
        {/* ── Workspace: rail | công cụ | soạn thảo | xem trước ──────── */}
        <div className="docstudio-workspace">
          <aside className="docstudio-rail" aria-label="Công cụ soạn thảo">
            {RAIL_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <Button key={item.id} type="button"
                  className={`docstudio-rail-btn ${active ? "is-active" : ""}`}
                  onClick={() => {
                    setTool(item.id);
                    if (item.id === "content") editorRef.current?.focus();
                  }}>
                  <Icon /> <span>{item.label}</span>
                </Button>
              );
            })}
          </aside>

          {tool !== "content" && renderToolPanel()}

          <div ref={splitRef} className={`docstudio-split ${previewOpen ? "" : "is-preview-closed"}`}>
            {!(docType === "powerpoint" && previewOpen) && (
              <section
                className={`docstudio-editor docstudio-split-editor ${showPreviewMobile ? "document-studio-editor__section" : "document-studio-editor__section--2 admin-flex-row"}`}
                style={{ "--split-pct": `${split}%` }}>
              <div className="docstudio-editor-head">
                {docType === "word" ? (
                  <>
                    <div className="docstudio-tabs" role="tablist" aria-label="Chế độ soạn"
                      style={{ "--seg-pos": mode === "json" ? 0 : 1 }}>
                      {[["json", "{ } Normal"], ["html", "<> HTML/CSS"]].map(([m, label]) => (
                        <Button key={m} type="button" role="tab" aria-selected={mode === m}
                          className={`docstudio-tab ${mode === m ? "is-active" : ""}`}
                          onClick={() => switchMode(m)}>
                          {label}
                        </Button>
                      ))}
                    </div>
                    <span className="document-studio-editor__text--9 admin-flex-grow" />
                    {!previewOpen && (
                      <Button type="button" className="docstudio-tool-btn" onClick={openPreview}
                        title="Mở lại khung xem trước">
                        <Eye className="document-studio-editor__eye" /> Xem trước
                      </Button>
                    )}
                    <Button type="button" className="docstudio-tool-btn" onClick={() => editorRef.current?.openSearch()} title="Tìm & thay thế (Ctrl+F / Ctrl+H)">
                      <Search className="document-studio-editor__search" /> Tìm
                    </Button>
                    <Button type="button" className="docstudio-tool-btn" onClick={handleFormat} title="Định dạng mã nguồn">
                      <Wand2 className="document-studio-editor__wand2" /> Format
                    </Button>
                  </>
                ) : (
                  // PowerPoint: chỉ hiển thị nút Xem trước
                  <>
                    <span className="document-studio-editor__text--9 admin-flex-grow" />
                    {!previewOpen && (
                      <Button type="button" className="docstudio-tool-btn" onClick={openPreview}
                        title="Mở lại khung xem trước">
                        <Eye className="document-studio-editor__eye" /> Xem trước
                      </Button>
                    )}
                  </>
                )}
              </div>

              {docType === "word" && showFormatTools && (
                <FormatControls layout="bar" state={formatState} onFormat={applyFormat}
                  htmlMode={mode === "html"} history={toolbarHistory}
                  onFindReplace={handleFindReplace} onInsertItem={handleInsertItem}
                  pageNumberOn={pageNumberOn} />
              )}

              {docType === "word" && mode === "json" && targetTableBlock && (
                <TableTools block={targetTableBlock} onOp={handleTableOp}
                  onSaveTemplate={handleSaveTableTemplate}
                  searchQuery={tableQuery} onSearchChange={setTableQuery}
                  matchRows={tableMatchRows} />
              )}
              {docType === "word" && mode === "html" && draftHasTable && (
                <TableToolsDisabled />
              )}

              {docType === "word" ? (
                <>
                  <div className="docstudio-editor-code">
                    <CodeEditor ref={editorRef} value={draft} language={mode === "json" ? "json" : "html"}
                      onChange={(text) => setDrafts((d) => (d[mode] === text ? d : { ...d, [mode]: text }))}
                      onCursor={handleCursor} onHistoryChange={handleHistoryChange} />
                  </div>

                  <div className="docstudio-editor-foot">
                    <span className={`docstudio-valid ${applyErrors.length ? "is-error" : ""}`}>
                      {applyErrors.length ? <FileWarning className="document-studio-editor__file-warning" /> : <Check className="document-studio-editor__check" />}
                      {applyErrors.length ? "Mã nguồn có lỗi" : "Mã nguồn hợp lệ"}
                    </span>
                    {applyStatus === "error" && <span className="docstudio-stale">• Chưa áp dụng được — lỗi cú pháp</span>}
                    {applyStatus === "pending" && <span className="docstudio-stale">• Đang áp dụng…</span>}
                    {applyStatus === "applied" && <span className="docstudio-applied">• Đã áp dụng</span>}
                    {/* {docStats && (
                      <span className="docstudio-stats">
                        {docStats.kind === "presentation" ? `${docStats.count} slide` : `${docStats.count} khối`}
                        {` · ≈ ${docStats.words} từ · nháp ${draftKb >= 100 ? Math.round(draftKb) : draftKb.toFixed(1)} KB`}
                      </span>
                    )} */}
                    <span className="document-studio-editor__text--9 admin-flex-grow" />
                    {/* <Button type="button" className="docstudio-convert-btn" onClick={convertIntoCurrent}
                      title={`Chuyển đổi nội dung từ ${modeName(mode === "html" ? "json" : "html")} sang chế độ hiện tại`}>
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">Chuyển đổi</span>
                    </Button> */}
                  </div>
                </>
              ) : null /* PowerPoint: không hiển thị thông báo chỉnh sửa, slide sửa trực tiếp trên Preview bên phải */}
            </section>
          )}

          {previewOpen && (
              <div role="separator" aria-orientation="vertical" onPointerDown={startDrag}
                className="document-studio-editor__block--4 docstudio-divider" />
            )}

            <section ref={previewRef} aria-hidden={!previewOpen}
              className={`docstudio-preview ${showPreviewMobile ? "document-studio-editor__section--2 admin-flex-row" : "document-studio-editor__section"} ${previewOpen ? "" : "is-closed"}`}>
              <div className="docstudio-preview-head">
                {docType === "word" && (
                  <>
                    <span className="docstudio-preview-title">
                      Xem trước — trang A4
                    </span>
                    {appliedStale && (
                      <span className="docstudio-stale">
                        {applyErrors.length ? "(mã nguồn có lỗi — đang xem bản hợp lệ gần nhất)" : "(đang áp dụng…)"}
                      </span>
                    )}
                  </>
                )}
                <span className="document-studio-editor__text--9 admin-flex-grow" />
                {docType === "word" && (
                  <Button type="button" className="docstudio-zoom-btn"
                    onClick={closePreview} title="Đóng khung xem trước" aria-label="Đóng khung xem trước">
                    <X className="document-studio-editor__x" />
                  </Button>
                )}
              </div>
              <div className="docstudio-preview-body">
                {docType === "word" ? (
                  interactivePreview ? (
                    <InteractiveWordPreview
                      model={validApplied?.model}
                      selectedIndex={targetBlockIndex}
                      highlight={tableHighlight}
                      onSelectBlock={(i) => setPicked({ key: pickKey, index: i })} />
                  ) : (
                    <WordPreview
                      bodyHtml={previewBodyHtml}
                      cssText={validApplied?.cssText || ""}
                      zoom={zoom} reveal={reveal}
                      placing={!!pendingPlace}
                      placeSnippetHtml={pendingPlace?.comp?.html?.() || ""}
                      onPlace={handlePlaceComponent} />
                  )
                ) : (
                  docType === "powerpoint" ? (
                    <PowerPointEditor
                      model={validApplied?.model || null}
                      onModelUpdate={(updatedModel) => {
                        // Cập nhật model khi người dùng chỉnh sửa
                        const src = JSON.stringify(updatedModel, null, 2);
                        setDrafts((d) => ({ ...d, json: src }));
                        setApplied(buildApplied("json", "powerpoint", { model: updatedModel }));
                        setAppliedSource(src);
                      }}
                      zoom={zoom}
                      ratio={ratio}
                      onRatioChange={setRatio}
                      index={slideIndex}
                      onIndexChange={setSlideIndex}
                      editable={true}
                      onSlideOp={handleSlideOp}
                    />
                  ) : (
                    <PowerPointEditor
                      model={validApplied?.model || null}
                      onModelUpdate={(updatedModel) => {
                        // Cập nhật model khi người dùng chỉnh sửa
                        const src = JSON.stringify(updatedModel, null, 2);
                        setDrafts((d) => ({ ...d, json: src }));
                        setApplied(buildApplied("json", "powerpoint", { model: updatedModel }));
                        setAppliedSource(src);
                      }}
                      zoom={zoom}
                      ratio={ratio}
                      onRatioChange={setRatio}
                      index={slideIndex}
                      onIndexChange={setSlideIndex}
                      editable={true}
                      onSlideOp={handleSlideOp}
                    />
                  )
                )}
              </div>
              <div className="docstudio-preview-foot">
                <Button type="button" className="docstudio-zoom-btn" aria-label="Thu nhỏ"
                  onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}>
                  <ZoomOut className="document-studio-editor__zoom-out" />
                </Button>
                <span className="docstudio-zoom-val">{Math.round(zoom * 100)}%</span>
                <Button type="button" className="docstudio-zoom-btn" aria-label="Phóng to"
                  onClick={() => setZoom((z) => Math.min(MAX_PREVIEW_ZOOM, +(z + 0.1).toFixed(2)))}>
                  <ZoomIn className="document-studio-editor__zoom-in" />
                </Button>
                <Button type="button" className="docstudio-zoom-btn" aria-label="Toàn màn hình" onClick={toggleFullscreen}>
                  <Expand className="document-studio-editor__expand" />
                </Button>
                {(docType === "word" || mode === "html") && !interactivePreview && (
                  <Button type="button" className="docstudio-zoom-btn" aria-label="In / lưu PDF" onClick={handlePrintPreview}
                    title="In hoặc lưu PDF qua hộp thoại in của trình duyệt">
                    <Printer className="document-studio-editor__printer" />
                  </Button>
                )}
              </div>
            </section>
          </div>
        </div>
      </div >

      {/* ── Thanh định dạng chữ dính đáy (mobile, kiểu Word) ────────── */}
      {
        showFormatTools && (
          <MobileFormatBar state={formatState} onFormat={applyFormat}
            onInsert={() => { setTool("components"); setMobileSheet("tools"); }}
            onOpenPanel={() => setMobileSheet("format")} />
        )
      }

      {/* ── Điều hướng mobile: Soạn / Xem / Công cụ / Lưu / Xuất ─────── */}
      <nav className="docstudio-mobile-nav" aria-label="Thao tác soạn tài liệu">
        <Button type="button" className={!showPreviewMobile && !mobileSheet ? "is-active" : ""}
          onClick={() => { setShowPreviewMobile(false); setMobileSheet(null); setTool("content"); editorRef.current?.focus(); }}>
          <FileText /> <span>Soạn</span>
        </Button>
        <Button type="button" className={showPreviewMobile ? "is-active" : ""}
          onClick={() => { setShowPreviewMobile(true); setMobileSheet(null); }}>
          <Eye /> <span>Xem</span>
        </Button>
        <Button type="button" className={mobileSheet === "tools" ? "is-active" : ""}
          onClick={() => setMobileSheet("tools")}>
          <Settings /> <span>Công cụ</span>
        </Button>
        <Button type="button" onClick={handleSave} disabled={saving}>
          <Save /> <span>{saving ? "Đang lưu" : "Lưu"}</span>
        </Button>
        <Button type="button" onClick={handleExport} disabled={exporting}>
          <Download /> <span>{exporting ? "Đang xuất" : "Xuất"}</span>
        </Button>
      </nav>

      {
        mobileSheet === "tools" && (
          <div className="docstudio-mobile-sheet-wrap">
            <Button type="button" className="docstudio-mobile-sheet-backdrop"
              onClick={() => setMobileSheet(null)} aria-label="Đóng bảng công cụ" />
            <section className="docstudio-mobile-sheet" role="dialog" aria-modal="true" aria-label="Công cụ soạn thảo">
              <header className="docstudio-mobile-sheet-head">
                <strong>Công cụ soạn thảo</strong>
                <Button type="button" onClick={() => setMobileSheet(null)} aria-label="Đóng"><X /></Button>
              </header>
              <div className="docstudio-mobile-sheet-tools">
                {[...RAIL_ITEMS, { id: "templates", label: "Mẫu", icon: LayoutTemplate }].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Button key={item.id} type="button"
                      className={`docstudio-rail-btn ${tool === item.id ? "is-active" : ""}`}
                      onClick={() => setTool(item.id)}>
                      <Icon /> <span>{item.label}</span>
                    </Button>
                  );
                })}
              </div>
              <div className="docstudio-mobile-sheet-body">
                {renderToolPanel()}
                <Button type="button" className="docstudio-btn-ghost" onClick={() => { setMobileSheet(null); setUploadOpen(true); }}>
                  <Upload className="document-studio-editor__upload" /> Tải file lên (DOCX/PPTX/HTML/JSON)
                </Button>
              </div>
            </section>
          </div>
        )
      }

      {
        mobileSheet === "format" && (
          <FormatSheet state={formatState} onFormat={applyFormat} htmlMode={mode === "html"}
            onClose={() => setMobileSheet(null)}
            history={toolbarHistory} onFindReplace={handleFindReplace}
            onInsertItem={handleInsertItem} pageNumberOn={pageNumberOn}
            hint={mode === "html"
              ? "Hãy bôi đen đoạn chữ trong khung Soạn trước — định dạng sẽ bọc thẻ quanh đúng đoạn đó."
              : "Định dạng áp lên khối đang chọn: đặt con trỏ vào khối trong khung Soạn, hoặc chạm chọn khối ở tab Xem."} />
        )
      }

      {/* ── Tìm & thay thế nội dung (chế độ Normal) ─────────────────── */}
      <FindReplaceDialog open={findOpen} onClose={() => setFindOpen(false)}
        onCount={findReplaceCount} onReplace={doFindReplace} />

      {/* ── Kết quả xuất file (.docx / .pptx thật) ─────────────────────── */}
      {
        exportReport && (
          <Modal onClose={() => setExportReport(null)}>
            <h3 className="document-studio-editor__subsection-title">
              {exportReport.ok ? "Xuất file thành công" : "Xuất file thất bại"}
            </h3>
            <p className="document-studio-editor__text--10 admin-muted-text">{exportReport.message}</p>
            {exportReport.warnings?.length > 0 && (
              <details className="document-studio-editor__panel--2 admin-bg-surface admin-accent-surface">
                <summary className="document-studio-editor__text--11">
                  {exportReport.warnings.length} cảnh báo chuyển đổi
                </summary>
                <ul className="document-studio-editor__list">
                  {exportReport.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </details>
            )}
            <div className="document-studio-editor__layout--5 admin-flex-row">
              <Button type="button" onClick={() => setExportReport(null)}
                className="document-studio-editor__button admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Đóng</Button>
            </div>
          </Modal>
        )
      }

      {/* ── Trợ lý AI: mở nhanh mẫu có sẵn (tính năng AI tự soạn đang phát triển) ── */}
      {
        aiOpen && (
          <Modal onClose={() => setAiOpen(false)}>
            <h3 className="document-studio-editor__subsection-title">Trợ lý AI</h3>
            <p className="document-studio-editor__text--12 admin-muted-text">
              Trợ lý AI tự soạn nội dung đang được phát triển. Trong lúc chờ, bạn có thể bắt đầu từ một mẫu thiết kế sẵn:
            </p>
            <div className="document-studio-editor__grid">
              {templatesFor(docType).slice(0, 4).map((tpl) => (
                <Button key={tpl.id} type="button"
                  className="document-studio-editor__button--4 admin-panel-surface admin-flex-row admin-bg-surface"
                  onClick={() => { setAiOpen(false); loadCatalogTemplate(tpl); }}>
                  <span className="docstudio-template-swatch" style={{
                    "--sw-a": tpl.theme.accent,
                    "--sw-b": tpl.theme.accent2,
                    "--sw-soft": tpl.theme.soft,
                  }} aria-hidden="true"><i /><i /><i /></span>
                  <span className="document-studio-editor__text--13 admin-min-width-zero">
                    <b className="document-studio-editor__text--14">{tpl.name}</b>
                    <small className="document-studio-editor__note admin-muted-text">{tpl.categoryLabel} · {tpl.gradeRange}</small>
                  </span>
                </Button>
              ))}
            </div>
            <div className="document-studio-editor__layout--6 admin-flex-row">
              <Button type="button" onClick={() => { setAiOpen(false); leaveTo("/dashboard/documents/templates"); }}
                className="document-studio-editor__button--5 admin-bg-surface admin-pill">
                Mở thư viện mẫu
              </Button>
              <Button type="button" onClick={() => setAiOpen(false)}
                className="document-studio-editor__button admin-ink-surface admin-bg-surface admin-accent-surface admin-pill">Đóng</Button>
            </div>
          </Modal>
        )
      }

      <DocumentUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onImported={importUploaded}
        initialMode={mode}
        initialDocType={docType}
      />

      <ImagePickerModal
        open={imagePickerOpen}
        onClose={() => setImagePickerOpen(false)}
        onPick={handlePickDocumentImage}
      />

      <ConfirmModal {...confirmProps} />
    </div >
  );
}
