import { useEffect, useRef, useState } from "react";
import { Check, ClipboardList, Download, Info, Loader2, Pencil, Plus, RotateCcw, School, Star, Trash2, Upload } from "lucide-react";
import { ConfirmModal, Input, Modal, Select, Button } from "../../../components/ui";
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
 * chỗ ngồi đồng bộ lên hệ thống để học sinh xem được.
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

  // Mặc định chọn lớp THẬT có học sinh khi lớp đang mở trống/local.
  const autoPickedRef = useRef(false);
  useEffect(() => {
    if (autoPickedRef.current || !apiClasses?.length) return;
    if (activeClass?.source === "api" && (activeClass.students?.length || 0) > 0) return;
    const firstReal = apiClasses.find((c) => (c.studentCount || 0) > 0);
    if (!firstReal) return;
    autoPickedRef.current = true;
    syncApiClass(firstReal, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiClasses]);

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
  // Lớp hệ thống: roster chuẩn từ API — không sửa danh sách/nhập Excel/
  // đổi tên/xoá ở local (hook useClassRoster cũng chặn), local chỉ giữ
  // điểm thi đua + dấu sao theo từng học sinh thật.
  const isApiClass = activeClass.source === "api";
  const effectiveView = isApiClass ? "points" : view;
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
    <section className="class-tools-roster-panel__section admin-flat-shadow admin-flex-row admin-bg-surface">
      <div className="class-tools-roster-panel__layout admin-flex-row">
        <h2 className="class-tools-roster-panel__section-title admin-flex-row">
          <ClipboardList className="class-tools-roster-panel__clipboard-list" />
          Danh sách lớp &amp; Điểm
        </h2>
        <span className="class-tools-roster-panel__badge admin-muted-text admin-panel-surface admin-bg-surface admin-pill">
          {students.length} học sinh • {starCount} đặc biệt
        </span>
      </div>

      <div className="class-tools-roster-panel__layout--2 admin-flex-row">
        <div className="class-tools-roster-panel__block admin-flex-grow admin-min-width-zero">
          <Select
            value={activeClass.id}
            onChange={(id) => roster.setActiveClass(id)}
            options={classes.map((c, i) => {
              const base = c.name || `Lớp ${i + 1} (chưa đặt tên)`;
              return { value: c.id, label: c.source === "api" ? `${base} — lớp hệ thống` : base };
            })}
          />
        </div>
        {!isApiClass && (
          <Button type="button" title="Đổi tên lớp" onClick={() => setClassModal({ mode: "rename", name: activeClass.name })}
            className="class-tools-roster-panel__button admin-muted-text">
            <Pencil className="class-tools-roster-panel__pencil" />
          </Button>
        )}
      </div>

      <div className="class-tools-roster-panel__layout--3 admin-flex-row admin-bg-surface admin-accent-surface">
        <div className="class-tools-roster-panel__layout--4 admin-flex-row">
          <School className="class-tools-roster-panel__school" />
          Lớp từ hệ thống EduPlay
          {apiClasses === null && <Loader2 className="class-tools-roster-panel__loader2" />}
        </div>
        {apiError ? (
          <p className="class-tools-roster-panel__text">{apiError}</p>
        ) : apiClasses === null ? (
          <p className="class-tools-roster-panel__text--2">Đang tải danh sách lớp…</p>
        ) : apiClasses.length === 0 ? (
          <p className="class-tools-roster-panel__text--2">Tài khoản của bạn chưa có lớp nào trên hệ thống.</p>
        ) : (
          <div className="class-tools-roster-panel__layout--5 admin-flex-row">
            {apiClasses.map((cls) => {
              const localId = apiLocalClassId(cls.id);
              const imported = classes.some((c) => c.id === localId);
              const isActive = activeClass.id === localId;
              return (
                <Button
                  key={cls.id}
                  type="button"
                  onClick={() => syncApiClass(cls)}
                  disabled={syncingId !== null}
                  className={`class-tools-roster-panel__button--2 ${
                    isActive
                      ? "class-tools-roster-panel__button--3 admin-white-text admin-bg-surface admin-accent-surface"
                      : "class-tools-roster-panel__button--4 admin-bg-surface"
                  }`}
                >
                  <span>{cls.name}</span>
                  {typeof cls.studentCount === "number" && (
                    <span className={isActive ? "class-tools-roster-panel__text--3" : "class-tools-roster-panel__text--4"}>· {cls.studentCount} HS</span>
                  )}
                  {syncingId === String(cls.id) ? (
                    <Loader2 className="class-tools-roster-panel__loader2" />
                  ) : isActive ? (
                    <span className="class-tools-roster-panel__text--5">Đang dùng · Đồng bộ lại</span>
                  ) : imported ? (
                    <span className="class-tools-roster-panel__text--6">
                      <Check className="class-tools-roster-panel__check" /> Đã nạp
                    </span>
                  ) : (
                    <span className="class-tools-roster-panel__text--7">Nạp lớp</span>
                  )}
                </Button>
              );
            })}
          </div>
        )}
        <p className="class-tools-roster-panel__text--8">
          Nạp lớp lấy danh sách học sinh thật của lớp trên hệ thống. Nhóm và chỗ ngồi
          lưu lên hệ thống để học sinh xem được; điểm thi đua tại lớp lưu trên máy này.
        </p>
      </div>

      {activeClass.source === "api" && (
        <div className="class-tools-roster-panel__layout--6 admin-flex-row admin-bg-surface admin-accent-surface">
          <Info className="class-tools-roster-panel__info" />
          <p className="class-tools-roster-panel__text--9">
            <b>Học sinh thật từ hệ thống:</b> danh sách đồng bộ từ lớp trên EduPlay
            {typeof activeClass.apiStudentCount === "number" && (
              <> ({activeClass.apiStudentCount} học sinh)</>
            )}
            . Nhóm và chỗ ngồi lưu lên hệ thống để học sinh xem; điểm thi đua tại lớp lưu trên máy này.
            Thêm/bớt học sinh làm ở Quản lý lớp rồi bấm Đồng bộ lại — danh sách ở đây không sửa tay được.
          </p>
        </div>
      )}

      <div className="class-tools-roster-panel__layout--7 admin-flex-row">
        <Button type="button" onClick={() => setClassModal({ mode: "add", name: "" })}
          className="class-tools-roster-panel__button--5 admin-white-text admin-bg-surface admin-accent-surface">
          <Plus className="class-tools-roster-panel__plus" /> Lớp
        </Button>
        {!isApiClass && (
        <Button type="button"
          onClick={() => askConfirm({
            title: "Xoá lớp",
            message: `Xoá lớp "${activeClass.name || "(chưa đặt tên)"}" cùng toàn bộ danh sách và điểm của lớp này?`,
            confirmLabel: "Xoá lớp",
            onConfirm: () => roster.removeClass(activeClass.id),
          })}
          className="class-tools-roster-panel__button--6 admin-bg-surface admin-accent-surface">
          <Trash2 className="class-tools-roster-panel__trash2" /> Xoá
        </Button>
        )}
        <Button type="button" onClick={handleExport}
          className="class-tools-roster-panel__button--7 admin-bg-surface admin-accent-surface">
          <Download className="class-tools-roster-panel__download" /> Xuất Excel
        </Button>
        {!isApiClass && (
          <Button type="button" onClick={() => fileRef.current?.click()}
            className="class-tools-roster-panel__button--8 admin-bg-surface admin-accent-surface">
            <Upload className="class-tools-roster-panel__upload" /> Nhập Excel
          </Button>
        )}
        <Input variant="plain" eventChange ref={fileRef} type="file" accept=".xlsx,.xls" className="class-tools-roster-panel__field" onChange={handleImportFile} />
      </div>

      <div className="class-tools-roster-panel__layout--8 admin-flex-row">
        <div className="class-tools-roster-panel__layout--9 admin-flex-row admin-bg-surface admin-accent-surface">
          {[
            { key: "points", label: "Điểm & Điểm danh" },
            ...(isApiClass ? [] : [{ key: "edit", label: "Sửa danh sách" }]),
          ].map((t) => (
            <Button key={t.key} type="button" onClick={() => switchView(t.key)}
              className={`class-tools-roster-panel__button--9 ${effectiveView === t.key ? "class-tools-roster-panel__button--10 admin-flat-shadow admin-bg-surface" : "class-tools-roster-panel__button--11 admin-muted-text"}`}>
              {t.label}
            </Button>
          ))}
        </div>
        <Button type="button"
          onClick={() => askConfirm({
            title: "Đặt lại điểm",
            message: "Đưa điểm của toàn bộ học sinh trong lớp về 0?",
            confirmLabel: "Đặt lại",
            danger: false,
            onConfirm: () => { roster.resetPoints(); showToast?.("Đã đặt lại điểm của cả lớp về 0"); },
          })}
          className="class-tools-roster-panel__button--12">
          <RotateCcw className="class-tools-roster-panel__rotate-ccw" /> Đặt lại điểm = 0
        </Button>
      </div>

      {effectiveView === "points" ? (
        students.length === 0 ? (
          <div className="class-tools-roster-panel__panel admin-bg-surface">
            <p className="class-tools-roster-panel__text--10">Lớp chưa có học sinh nào</p>
            <p className="class-tools-roster-panel__text--11 admin-muted-text">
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
          <ul className="class-tools-roster-panel__list admin-flex-row">
            {students.map((s, i) => (
              <li key={s.id} className={`class-tools-roster-panel__list-item admin-flex-row ${s.star ? "class-tools-roster-panel__list-item--2 admin-bg-surface admin-accent-surface" : "class-tools-roster-panel__list-item--3 admin-bg-surface"}`}>
                <span className="class-tools-roster-panel__text--12 admin-muted-text">{i + 1}.</span>
                <Button type="button" title={s.star ? "Bỏ đánh dấu đặc biệt" : "Đánh dấu đặc biệt (ưu tiên khi gọi tên)"}
                  onClick={() => roster.updateStudent(s.id, { star: !s.star })}
                  className="class-tools-roster-panel__button--13">
                  <Star className={`class-tools-roster-panel__star ${s.star ? "class-tools-roster-panel__star--2" : "class-tools-roster-panel__star--3 admin-muted-text"}`} />
                </Button>
                <span className="class-tools-roster-panel__text--13 admin-flex-grow admin-min-width-zero">{s.name}</span>
                {s.gender && (
                  <span className={`class-tools-roster-panel__text--14 admin-pill ${GENDER_BADGE[s.gender]}`}>
                    {GENDER_LABEL[s.gender]}
                  </span>
                )}
                <span className="class-tools-roster-panel__badge--2 admin-panel-surface admin-bg-surface">
                  {s.points}
                </span>
                <Button type="button" onClick={() => roster.adjustPoints(s.id, 1)}
                  className="class-tools-roster-panel__button--14 admin-white-text admin-bg-surface admin-accent-surface">+1</Button>
                <Button type="button" onClick={() => roster.adjustPoints(s.id, -1)}
                  className="class-tools-roster-panel__button--15 admin-bg-surface">−1</Button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="class-tools-roster-panel__layout--10 admin-flex-row">
          <Input
            type="textarea"
            rows={12}
            value={editText}
            onChange={setEditText}
            placeholder={"Mỗi dòng một học sinh, ví dụ:\nNguyễn Văn An - Nam\nTrần Thị Bình - Nữ\nLê Hoàng Cúc"}
          />
          <p className="class-tools-roster-panel__text--15 admin-muted-text">
            Dán thẳng từ Excel/Word cũng được (cột STT và cột giới tính tự nhận).
            Học sinh trùng tên với danh sách cũ được giữ nguyên điểm và dấu sao.
          </p>
          <div className="class-tools-roster-panel__layout--11 admin-flex-row">
            <Button variant="ghost" onClick={applyEditText} className="class-tools-roster-panel__ghost-button">Áp dụng danh sách</Button>
          </div>
        </div>
      )}

      {classModal && (
        <Modal onClose={() => setClassModal(null)}>
          <h3 className="class-tools-roster-panel__subsection-title">
            {classModal.mode === "add" ? "Thêm lớp mới" : "Đổi tên lớp"}
          </h3>
          <Input
            label="Tên lớp"
            placeholder="Ví dụ: 3A, 4B…"
            value={classModal.name}
            onChange={(v) => setClassModal((m) => ({ ...m, name: v }))}
            maxLength={40}
          />
          <div className="class-tools-roster-panel__layout--12 admin-flex-row">
            <Button variant="ghost" onClick={() => setClassModal(null)}>Hủy</Button>
            <Button type="button" onClick={submitClassModal}
              className="class-tools-roster-panel__button--16 admin-ink-surface admin-flat-shadow admin-bg-surface admin-accent-surface">
              {classModal.mode === "add" ? "Thêm lớp" : "Lưu tên"}
            </Button>
          </div>
        </Modal>
      )}

      <ConfirmModal {...confirmProps} />
    </section>
  );
}
