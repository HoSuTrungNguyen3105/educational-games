import { useEffect, useRef, useState } from "react";
import { Check, ClipboardList, Download, Info, Loader2, Pencil, Plus, RotateCcw, School, Star, Trash2, Upload } from "lucide-react";
import { ConfirmModal, GhostButton, Input, Modal, Select } from "../../../components/ui";
import { useConfirm } from "../../../hooks/useConfirm.js";
import { genderFromWord, parseNameLine } from "../../../hooks/useClassRoster.js";
import { classService } from "../../../services/api.js";
import { apiLocalClassId, buildApiClassEntry } from "./apiRoster.js";
import { GENDER_BADGE, GENDER_LABEL } from "./shared.js";

/**
 * RosterPanel — panel "Danh sách lớp & Điểm" DÙNG CHUNG cho mọi tab của
 * trang Công cụ lớp học (Gọi tên đợt 1; Chia nhóm / Bảng điểm / Chỗ ngồi /
 * Nề nếp các đợt sau dùng lại nguyên panel này).
 *
 * Nhận toàn bộ hook useClassRoster qua props `roster` (trang cha giữ hook
 * và truyền xuống) để các tab chia sẻ CÙNG một danh sách lớp.
 *
 * Hai chế độ xem:
 *  - "Điểm & Điểm danh": STT, sao đặc biệt, tên, badge giới tính, điểm, +1/−1.
 *  - "Sửa danh sách": textarea mỗi dòng 1 tên → Áp dụng (giữ điểm/sao theo
 *    tên khớp qua roster.setStudents / importStudents replace).
 * Nhập/xuất Excel bằng thư viện `xlsx` đã có trong dự án (dynamic import
 * như src/services/question-import/excel.parser.js).
 *
 * Khu "Lớp từ hệ thống EduPlay": nạp danh sách lớp THẬT từ API /classes
 * (classService.list) và học sinh THẬT của lớp từ
 * /classes/:id/students (classService.getStudents) — không dữ liệu mẫu.
 * Lớp hệ thống đang dùng tự đồng bộ lại mỗi phiên mở trang; điểm/nhóm/
 * chỗ ngồi vận hành tại lớp vẫn lưu trên máy này.
 */

function studentToLine(s) {
  return s.gender ? `${s.name} - ${GENDER_LABEL[s.gender]}` : s.name;
}

/** Đọc file Excel → [{ name, gender }] (cột tên đầu tiên có dữ liệu + cột giới tính nếu có). */
async function readRosterExcel(file) {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(new Uint8Array(buffer), { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
  const cellText = (v) => String(v ?? "").trim();

  // Tìm hàng tiêu đề (nếu có) để biết cột tên / cột giới tính.
  let headerIdx = -1;
  let nameCol = -1;
  let genderCol = -1;
  for (let r = 0; r < Math.min(rows.length, 5); r += 1) {
    const row = rows[r] || [];
    row.forEach((cell, c) => {
      const t = cellText(cell).toLowerCase();
      if (nameCol < 0 && /(họ.*tên|tên.*học sinh|^tên$|name)/i.test(t)) { nameCol = c; headerIdx = r; }
      if (genderCol < 0 && /(giới tính|gender)/i.test(t)) { genderCol = c; headerIdx = headerIdx < 0 ? r : headerIdx; }
    });
    if (nameCol >= 0) break;
  }
  if (nameCol < 0) {
    // Không có tiêu đề: cột tên = cột đầu tiên chứa chữ (không phải toàn số).
    const colCount = Math.max(0, ...rows.map((r) => (r || []).length));
    for (let c = 0; c < colCount && nameCol < 0; c += 1) {
      if (rows.some((r) => { const t = cellText((r || [])[c]); return t && !/^\d+$/.test(t); })) nameCol = c;
    }
    if (nameCol < 0) return [];
    if (genderCol < 0) genderCol = nameCol + 1;
  }

  const entries = [];
  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const row = rows[r] || [];
    let rawName = cellText(row[nameCol]);
    if (/^\d+$/.test(rawName) && cellText(row[nameCol + 1])) rawName = cellText(row[nameCol + 1]);
    if (!rawName) continue;
    const parsed = parseNameLine(rawName);
    if (!parsed) continue;
    const gender = (genderCol >= 0 ? genderFromWord(cellText(row[genderCol])) : null) ?? parsed.gender;
    entries.push({ name: parsed.name, gender });
  }
  return entries;
}

async function exportRosterExcel(activeClass) {
  const XLSX = await import("xlsx");
  const rows = activeClass.students.map((s) => ({
    "Họ tên": s.name,
    "Giới tính": s.gender ? GENDER_LABEL[s.gender] : "",
    "Điểm": s.points,
    "Đặc biệt": s.star ? "Có" : "",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Danh sách lớp");
  const safeName = (activeClass.name || "lop-chua-dat-ten").replace(/[\\/:*?"<>|]/g, "-");
  XLSX.writeFile(wb, `Danh-sach-${safeName}.xlsx`);
}

// Lớp hệ thống đã đồng bộ học sinh thật trong phiên này (module-level
// để chuyển tab không nạp lại/ghi đè chỉnh sửa tại lớp của giáo viên).
const syncedApiClasses = new Set();

export default function RosterPanel({ roster, showToast }) {
  const { classes, activeClass } = roster;
  const { askConfirm, confirmProps } = useConfirm();
  const [view, setView] = useState("points"); // "points" | "edit"
  const [editText, setEditText] = useState("");
  const [classModal, setClassModal] = useState(null); // { mode: "add"|"rename", name }
  const fileRef = useRef(null);

  // Danh sách lớp THẬT từ hệ thống (API /classes qua classService.list —
  // đúng đường gọi của trang quản lý lớp): null = đang tải; lỗi thì báo
  // rõ và panel vẫn dùng bình thường với các lớp lưu trên máy này.
  const [apiClasses, setApiClasses] = useState(null);
  const [apiError, setApiError] = useState("");
  const [syncingId, setSyncingId] = useState(null);
  useEffect(() => {
    let cancelled = false;
    classService
      .list()
      .then((list) => {
        if (!cancelled) setApiClasses(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) {
          setApiClasses([]);
          setApiError("Không tải được danh sách lớp từ hệ thống. Bạn vẫn dùng được các lớp đã lưu trên máy này.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Đồng bộ một lớp hệ thống: lấy học sinh THẬT từ
   * /classes/:id/students (không phân trang — lấy đủ sĩ số) rồi dựng
   * bản sao local qua buildApiClassEntry (giữ điểm/sao/nhóm/chỗ ngồi
   * của học sinh khớp, loại dữ liệu mẫu cũ). Lớp chưa có học sinh thì
   * danh sách rỗng và báo rõ, không bịa. Lỗi API: giữ nguyên bản local
   * hiện có và báo lỗi, không thay bằng dữ liệu giả.
   */
  const syncApiClass = async (apiCls, { silent = false } = {}) => {
    const localId = apiLocalClassId(apiCls.id);
    const existing = classes.find((c) => c.id === localId) || null;
    if (!silent) setSyncingId(String(apiCls.id));
    try {
      const apiStudents = await classService.getStudents(apiCls.id);
      const entry = buildApiClassEntry(apiCls, apiStudents, existing);
      roster.upsertClass(entry);
      syncedApiClasses.add(String(apiCls.id));
      if (!silent) {
        showToast?.(
          entry.students.length
            ? `Đã đồng bộ lớp "${apiCls.name}" — ${entry.students.length} học sinh thật từ hệ thống`
            : `Lớp "${apiCls.name}" chưa có học sinh nào trên hệ thống`,
        );
      }
      return true;
    } catch {
      if (!silent) {
        showToast?.(`Không tải được học sinh của lớp "${apiCls.name}" từ hệ thống`, "error");
      }
      return false;
    } finally {
      if (!silent) setSyncingId(null);
    }
  };

  // Lớp hệ thống đang dùng (kể cả bản sao mẫu cũ trong localStorage)
  // tự đồng bộ học sinh thật một lần mỗi phiên mở trang.
  const activeApiClassId = activeClass?.source === "api" ? activeClass.apiClassId : null;
  useEffect(() => {
    if (!activeApiClassId || syncedApiClasses.has(String(activeApiClassId))) return;
    syncedApiClasses.add(String(activeApiClassId)); // tránh gọi trùng khi đổi tab
    // Đồng bộ với hệ thống bên ngoài (API học sinh) — setState chỉ ở callback sau fetch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncApiClass(
      { id: activeApiClassId, name: activeClass?.name },
      { silent: true },
    ).then((ok) => {
      if (!ok) {
        syncedApiClasses.delete(String(activeApiClassId));
        setApiError("Không đồng bộ được học sinh thật của lớp đang dùng. Bấm vào lớp ở trên để thử lại.");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApiClassId]);

  if (!activeClass) return null;
  const students = activeClass.students;
  const starCount = students.filter((s) => s.star).length;

  const switchView = (next) => {
    if (next === "edit") setEditText(students.map(studentToLine).join("\n"));
    setView(next);
  };

  const applyEditText = () => {
    const count = roster.importStudents(editText.split("\n"), { replace: true });
    showToast?.(`Đã nạp danh sách ${count} học sinh`);
    setView("points");
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const entries = await readRosterExcel(file);
      if (!entries.length) {
        showToast?.("Không đọc được tên học sinh nào từ file Excel", "error");
        return;
      }
      const doImport = () => {
        roster.importStudents(entries, { replace: true });
        showToast?.(`Đã nạp ${entries.length} học sinh từ file Excel`);
        setView("points");
      };
      if (students.length) {
        askConfirm({
          title: "Nạp danh sách từ Excel",
          message: `Danh sách hiện tại có ${students.length} học sinh. Nạp file sẽ thay bằng ${entries.length} học sinh trong file (điểm và sao của học sinh trùng tên được giữ lại).`,
          confirmLabel: "Thay thế",
          danger: false,
          onConfirm: doImport,
        });
      } else doImport();
    } catch {
      showToast?.("Đọc file Excel thất bại — kiểm tra lại định dạng file", "error");
    }
  };

  const handleExport = async () => {
    if (!students.length) {
      showToast?.("Danh sách đang trống, chưa có gì để xuất", "error");
      return;
    }
    try {
      await exportRosterExcel(activeClass);
    } catch {
      showToast?.("Xuất Excel thất bại", "error");
    }
  };

  const submitClassModal = () => {
    const name = (classModal?.name ?? "").trim();
    if (classModal?.mode === "add") {
      roster.addClass(name);
      showToast?.(name ? `Đã thêm lớp "${name}"` : "Đã thêm lớp mới (chưa đặt tên)");
    } else if (classModal?.mode === "rename") {
      roster.renameClass(activeClass.id, name);
      showToast?.("Đã đổi tên lớp");
    }
    setClassModal(null);
  };

  return (
    <section className="edu-bg-white edu-rounded-3xl edu-border edu-border-ink-10 edu-shadow-sm edu-p-4 edu-flex edu-flex-col edu-gap-3">
      <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-flex-wrap">
        <h2 className="edu-font-display edu-font-bold edu-text-ink edu-flex edu-items-center edu-gap-2">
          <ClipboardList className="edu-w-5 edu-h-5 edu-text-emerald-600" />
          Danh sách lớp &amp; Điểm
        </h2>
        <span className="edu-text-xs edu-font-semibold edu-text-ink-60 edu-bg-paper2 edu-border edu-border-ink-10 edu-rounded-full edu-px-2-5 edu-py-1">
          {students.length} học sinh • {starCount} đặc biệt
        </span>
      </div>

      <div className="edu-flex edu-items-center edu-gap-2">
        <div className="edu-flex-1 edu-min-w-0-179d12">
          <Select
            value={activeClass.id}
            onChange={(id) => roster.setActiveClass(id)}
            options={classes.map((c, i) => {
              const base = c.name || `Lớp ${i + 1} (chưa đặt tên)`;
              return { value: c.id, label: c.source === "api" ? `${base} — lớp hệ thống` : base };
            })}
          />
        </div>
        <button type="button" title="Đổi tên lớp" onClick={() => setClassModal({ mode: "rename", name: activeClass.name })}
          className="edu-shrink-0 edu-w-9 edu-h-9 edu-grid edu-place-items-center edu-rounded-xl edu-border edu-border-ink-15 edu-text-ink-60 edu-hover-bg-ink-5 edu-transition">
          <Pencil className="edu-w-4 edu-h-4" />
        </button>
      </div>

      <div className="edu-rounded-2xl edu-border edu-border-sky-200 edu-bg-sky-50-70 edu-px-3 edu-py-2-5 edu-flex edu-flex-col edu-gap-2">
        <div className="edu-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-display edu-font-bold edu-text-sky-900">
          <School className="edu-w-4 edu-h-4" />
          Lớp từ hệ thống EduPlay
          {apiClasses === null && <Loader2 className="edu-w-3-5 edu-h-3-5 edu-animate-spin" />}
        </div>
        {apiError ? (
          <p className="edu-text-11px edu-leading-relaxed edu-text-rose-600">{apiError}</p>
        ) : apiClasses === null ? (
          <p className="edu-text-11px edu-text-sky-900-60">Đang tải danh sách lớp…</p>
        ) : apiClasses.length === 0 ? (
          <p className="edu-text-11px edu-text-sky-900-60">Tài khoản của bạn chưa có lớp nào trên hệ thống.</p>
        ) : (
          <div className="edu-flex edu-flex-wrap edu-gap-1-5">
            {apiClasses.map((cls) => {
              const localId = apiLocalClassId(cls.id);
              const imported = classes.some((c) => c.id === localId);
              const isActive = activeClass.id === localId;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => syncApiClass(cls)}
                  disabled={syncingId !== null}
                  className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-text-xs edu-font-semibold edu-rounded-xl edu-px-2-5 edu-py-1-5 edu-border edu-transition edu-active-scale-0-98 ${
                    isActive
                      ? "edu-bg-sky-600 edu-text-white edu-border-sky-600"
                      : "edu-bg-white edu-text-sky-900 edu-border-sky-200 edu-hover-bg-sky-100"
                  }`}
                >
                  <span>{cls.name}</span>
                  {typeof cls.studentCount === "number" && (
                    <span className={isActive ? "edu-text-sky-100" : "edu-text-sky-700-70"}>· {cls.studentCount} HS</span>
                  )}
                  {syncingId === String(cls.id) ? (
                    <Loader2 className="edu-w-3-5 edu-h-3-5 edu-animate-spin" />
                  ) : isActive ? (
                    <span className="edu-text-10px edu-font-bold edu-uppercase edu-tracking-wide">Đang dùng · Đồng bộ lại</span>
                  ) : imported ? (
                    <span className="edu-inline-flex edu-items-center edu-gap-0-5 edu-text-10px edu-font-bold edu-uppercase edu-tracking-wide edu-text-emerald-600">
                      <Check className="edu-w-3 edu-h-3" /> Đã nạp
                    </span>
                  ) : (
                    <span className="edu-text-10px edu-font-bold edu-uppercase edu-tracking-wide edu-text-sky-600">Nạp lớp</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="edu-text-10px edu-leading-relaxed edu-text-sky-900-55">
          Nạp lớp lấy danh sách học sinh thật của lớp trên hệ thống. Điểm, nhóm và chỗ ngồi
          vận hành tại lớp chỉ lưu trên máy này, không ghi lên hệ thống.
        </p>
      </div>

      {activeClass.source === "api" && (
        <div className="edu-flex edu-gap-2 edu-rounded-2xl edu-border edu-border-sky-200 edu-bg-sky-50 edu-px-3 edu-py-2-5">
          <Info className="edu-w-4 edu-h-4 edu-text-sky-600 edu-shrink-0 edu-mt-0-5-f8e47d" />
          <p className="edu-text-11px edu-leading-relaxed edu-text-sky-800">
            <b>Học sinh thật từ hệ thống:</b> danh sách đồng bộ từ lớp trên EduPlay
            {typeof activeClass.apiStudentCount === "number" && (
              <> ({activeClass.apiStudentCount} học sinh)</>
            )}
            . Điểm, nhóm và chỗ ngồi tại lớp chỉ lưu trên máy này.
          </p>
        </div>
      )}

      <div className="edu-flex edu-items-center edu-gap-2 edu-flex-wrap">
        <button type="button" onClick={() => setClassModal({ mode: "add", name: "" })}
          className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-0-98 edu-transition">
          <Plus className="edu-w-3-5 edu-h-3-5" /> Lớp
        </button>
        <button type="button"
          onClick={() => askConfirm({
            title: "Xoá lớp",
            message: `Xoá lớp "${activeClass.name || "(chưa đặt tên)"}" cùng toàn bộ danh sách và điểm của lớp này?`,
            confirmLabel: "Xoá lớp",
            onConfirm: () => roster.removeClass(activeClass.id),
          })}
          className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-rose-50 edu-text-rose-600 edu-border edu-border-rose-200 edu-hover-bg-rose-100 edu-active-scale-0-98 edu-transition">
          <Trash2 className="edu-w-3-5 edu-h-3-5" /> Xoá
        </button>
        <button type="button" onClick={handleExport}
          className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-emerald-50 edu-text-emerald-700 edu-border edu-border-emerald-200 edu-hover-bg-emerald-100 edu-active-scale-0-98 edu-transition">
          <Download className="edu-w-3-5 edu-h-3-5" /> Xuất Excel
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}
          className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-display edu-font-semibold edu-rounded-xl edu-px-3 edu-py-2 edu-bg-ink-5 edu-text-ink edu-border edu-border-ink-15 edu-hover-bg-ink-10 edu-active-scale-0-98 edu-transition">
          <Upload className="edu-w-3-5 edu-h-3-5" /> Nhập Excel
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" className="edu-hidden" onChange={handleImportFile} />
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-justify-between edu-gap-2">
        <div className="edu-flex edu-max-w-full edu-flex-wrap edu-rounded-xl edu-bg-ink-5 edu-p-1">
          {[
            { key: "points", label: "Điểm & Điểm danh" },
            { key: "edit", label: "Sửa danh sách" },
          ].map((t) => (
            <button key={t.key} type="button" onClick={() => switchView(t.key)}
              className={`edu-text-xs edu-font-display edu-font-semibold edu-rounded-lg edu-px-3 edu-py-1-5 edu-transition ${view === t.key ? "edu-bg-white edu-text-ink edu-shadow-sm" : "edu-text-ink-50 edu-hover-text-ink"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <button type="button"
          onClick={() => askConfirm({
            title: "Đặt lại điểm",
            message: "Đưa điểm của toàn bộ học sinh trong lớp về 0?",
            confirmLabel: "Đặt lại",
            danger: false,
            onConfirm: () => { roster.resetPoints(); showToast?.("Đã đặt lại điểm của cả lớp về 0"); },
          })}
          className="edu-inline-flex edu-items-center edu-gap-1 edu-text-xs edu-font-semibold edu-text-rose-500 edu-hover-text-rose-600 edu-transition">
          <RotateCcw className="edu-w-3-5 edu-h-3-5" /> Đặt lại điểm = 0
        </button>
      </div>

      {view === "points" ? (
        students.length === 0 ? (
          <div className="edu-rounded-2xl edu-border edu-border-dashed edu-border-ink-20 edu-bg-paper2-60 edu-px-4 edu-py-6 edu-text-center">
            <p className="edu-text-sm edu-font-semibold edu-text-ink">Lớp chưa có học sinh nào</p>
            <p className="edu-text-xs edu-text-ink-55 edu-mt-1-cc2c9a edu-leading-relaxed">
              {activeClass.source === "api" ? (
                <>Lớp này chưa có học sinh ghi danh trên hệ thống. Khi học sinh tham gia lớp,
                bấm <b>Đồng bộ lại</b> ở nút lớp phía trên để nạp danh sách thật.</>
              ) : (
                <>Chuyển sang thẻ <b>“Sửa danh sách”</b> để dán danh sách (mỗi dòng một tên,
                có thể ghi thêm “- Nam” / “- Nữ” ở cuối), hoặc bấm <b>Nhập Excel</b> để nạp từ file.</>
              )}
            </p>
          </div>
        ) : (
          <ul className="edu-flex edu-flex-col edu-gap-1-5 edu-max-h-540px edu-overflow-y-auto edu-pr-1">
            {students.map((s, i) => (
              <li key={s.id} className={`edu-flex edu-items-center edu-gap-2 edu-rounded-2xl edu-border edu-px-2-5 edu-py-2 ${s.star ? "edu-border-amber-300 edu-bg-amber-50-70" : "edu-border-ink-10 edu-bg-white"}`}>
                <span className="edu-text-xs edu-font-bold edu-text-ink-40 edu-w-5 edu-text-right edu-shrink-0">{i + 1}.</span>
                <button type="button" title={s.star ? "Bỏ đánh dấu đặc biệt" : "Đánh dấu đặc biệt (ưu tiên khi gọi tên)"}
                  onClick={() => roster.updateStudent(s.id, { star: !s.star })}
                  className="edu-shrink-0 edu-active-scale-90 edu-transition">
                  <Star className={`edu-w-18px edu-h-18px ${s.star ? "edu-fill-amber-400 edu-text-amber-500" : "edu-text-ink-25 edu-hover-text-amber-400"}`} />
                </button>
                <span className="edu-flex-1 edu-min-w-0-179d12 edu-truncate edu-text-sm edu-font-semibold edu-text-ink">{s.name}</span>
                {s.gender && (
                  <span className={`edu-shrink-0 edu-text-10px edu-font-bold edu-rounded-full edu-border edu-px-2 edu-py-0-5 ${GENDER_BADGE[s.gender]}`}>
                    {GENDER_LABEL[s.gender]}
                  </span>
                )}
                <span className="edu-shrink-0 edu-min-w-8 edu-text-center edu-text-sm edu-font-bold edu-text-ink edu-bg-paper2 edu-border edu-border-ink-10 edu-rounded-lg edu-px-1-5 edu-py-0-5">
                  {s.points}
                </span>
                <button type="button" onClick={() => roster.adjustPoints(s.id, 1)}
                  className="edu-shrink-0 edu-text-xs edu-font-bold edu-rounded-lg edu-px-2 edu-py-1 edu-bg-emerald-600 edu-text-white edu-hover-bg-emerald-700 edu-active-scale-95 edu-transition">+1</button>
                <button type="button" onClick={() => roster.adjustPoints(s.id, -1)}
                  className="edu-shrink-0 edu-text-xs edu-font-bold edu-rounded-lg edu-px-2 edu-py-1 edu-bg-white edu-text-ink edu-border edu-border-ink-20 edu-hover-bg-ink-5 edu-active-scale-95 edu-transition">−1</button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="edu-flex edu-flex-col edu-gap-2">
          <Input
            type="textarea"
            rows={12}
            value={editText}
            onChange={setEditText}
            placeholder={"Mỗi dòng một học sinh, ví dụ:\nNguyễn Văn An - Nam\nTrần Thị Bình - Nữ\nLê Hoàng Cúc"}
          />
          <p className="edu-text-11px edu-text-ink-50 edu-leading-relaxed">
            Dán thẳng từ Excel/Word cũng được (cột STT và cột giới tính tự nhận).
            Học sinh trùng tên với danh sách cũ được giữ nguyên điểm và dấu sao.
          </p>
          <div className="edu-flex edu-justify-end">
            <GhostButton onClick={applyEditText} className="edu-px-4 edu-py-2 edu-text-sm edu-rounded-xl">Áp dụng danh sách</GhostButton>
          </div>
        </div>
      )}

      {classModal && (
        <Modal onClose={() => setClassModal(null)}>
          <h3 className="edu-font-display edu-text-lg edu-text-ink edu-mb-3">
            {classModal.mode === "add" ? "Thêm lớp mới" : "Đổi tên lớp"}
          </h3>
          <Input
            label="Tên lớp"
            placeholder="Ví dụ: 3A, 4B…"
            value={classModal.name}
            onChange={(v) => setClassModal((m) => ({ ...m, name: v }))}
            maxLength={40}
          />
          <div className="edu-flex edu-justify-end edu-gap-2 edu-mt-4">
            <GhostButton onClick={() => setClassModal(null)}>Hủy</GhostButton>
            <button type="button" onClick={submitClassModal}
              className="edu-font-display edu-font-semibold edu-rounded-2xl edu-px-5 edu-py-3 edu-bg-ink edu-text-paper edu-hover-bg-ink2 edu-active-scale-0-98 edu-transition edu-shadow-0-3px-0-rgba-0-0-0-0-18">
              {classModal.mode === "add" ? "Thêm lớp" : "Lưu tên"}
            </button>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </section>
  );
}
