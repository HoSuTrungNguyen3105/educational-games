import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Checkbox, ConfirmModal, EmptyState, Input, Loader, ManagementHeader, Modal, Select } from "../../components/ui";
import { classService } from "../../services/api.js";
import { classAccessApi, joinCodeUrl } from "../../services/classAccessApi.js";
import { readImportFile, downloadImportTemplate } from "../../lib/classAccessImport.js";
import { useConfirm } from "../../hooks/useConfirm.js";
import QrCodeImage from "../../components/QrCodeImage.jsx";
import {
  Copy, Download, FileSpreadsheet, Printer, QrCode, RefreshCw, ShieldCheck, Upload, Users,
} from "lucide-react";

// Mục 9: mã QR lớp/phụ huynh có hạn + nhập Excel xem trước.
// Giáo viên chỉ thấy lớp mình phụ trách (API chốt lại phạm vi), admin mọi lớp.
// Vào lại trang: GET danh sách mã, mã còn hạn tạo từ bản này hiện lại QR/link;
// mã cũ chỉ lưu hash thì không khôi phục được, chỉ còn trạng thái để thu hồi.

const EXPIRY_OPTIONS = [
  { value: "24", label: "1 ngày" },
  { value: "72", label: "3 ngày" },
  { value: "168", label: "7 ngày" },
  { value: "336", label: "14 ngày" },
  { value: "720", label: "30 ngày (chỉ mã lớp)" },
];
const STATUS_LABEL = {
  active: "Đang dùng được",
  expired: "Đã hết hạn",
  revoked: "Đã thu hồi",
  exhausted: "Đã hết lượt dùng",
};
const ROLE_LABEL = { student: "Học sinh", teacher: "Giáo viên", parent: "Phụ huynh", admin: "Quản trị" };
const IMPORT_STATUS_LABEL = { ok: "Tạo được", duplicate: "Trùng — bỏ qua", error: "Lỗi — sửa file" };

function formatExpiry(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("vi-VN", { hour12: false });
}

function initialClassId() {
  try {
    const query = window.location.hash.split("?")[1] || "";
    return new URLSearchParams(query).get("classId") || "";
  } catch {
    return "";
  }
}

function CreatedCodeCard({ created, onCopy }) {
  if (!created) return null;
  const url = joinCodeUrl(created.code);
  return (
    <div className="class-access__qr-card">
      <QrCodeImage value={url} size={220} alt={`Mã QR ${created.kind === "class" ? "vào lớp" : "liên kết phụ huynh"}`} />
      <div className="class-access__qr-info">
        <p className="class-access__qr-title">
          {created.kind === "class"
            ? `Quét để vào lớp ${created.className}`
            : `Quét để liên kết với ${created.studentName}`}
        </p>
        <p className="class-access__qr-code">{created.code}</p>
        <p className="class-access__muted">
          Hết hạn: <b>{formatExpiry(created.expiresAt)}</b> · Tối đa {created.maxUses} lượt dùng.
          Còn {Math.max(0, created.maxUses - (created.usedCount || 0))} lượt dùng. Mở lại QR cần nhập mật khẩu.{created.replaced ? " Đây là mã mới cấp thay mã cũ, mã cũ đã thu hồi." : ""}
        </p>
        <div className="class-access__row">
          <Button variant="ghost" onClick={() => onCopy(created.code, "Đã sao chép mã")}>
            <Copy className="class-access__icon" /> Sao chép mã
          </Button>
          <Button variant="ghost" onClick={() => onCopy(url, "Đã sao chép link quét mã")}>
            <Copy className="class-access__icon" /> Sao chép link
          </Button>
          <Button variant="ghost" onClick={() => window.print()}>
            <Printer className="class-access__icon" /> In mã QR
          </Button>
        </div>
      </div>
    </div>
  );
}

function CodeList({ codes, loading, error, onReload, onRevoke, onReveal, revoking }) {
  const [selected, setSelected] = useState(() => new Set());
  // eslint-disable-next-line react-hooks/set-state-in-effect -- danh sách mã đổi thì bỏ chọn cũ để không thu hồi nhầm
  useEffect(() => { setSelected(new Set()); }, [codes]);
  const activeIds = useMemo(
    () => (codes || []).filter((c) => c.status === "active").map((c) => c.id),
    [codes],
  );
  const toggle = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  if (loading) return <Loader label="Đang tải danh sách mã..." />;
  if (error) {
    return (
      <div className="class-access__error">
        <span>{error}</span>
        <Button variant="ghost" onClick={onReload}>Thử lại</Button>
      </div>
    );
  }
  if (!codes?.length) {
    return <EmptyState icon={<QrCode />} title="Chưa có mã nào" subtitle="Tạo mã đầu tiên ở khung phía trên." />;
  }
  return (
    <div className="class-access__block">
      <div className="class-access__row class-access__row--between">
        <span className="class-access__muted">{codes.length} mã gần nhất</span>
        <div className="class-access__row">
          <Button variant="ghost" onClick={onReload}>
            <RefreshCw className="class-access__icon" /> Tải lại
          </Button>
          <Button
            variant="danger"
            disabled={!selected.size || revoking}
            onClick={() => onRevoke([...selected])}
          >
            Thu hồi {selected.size ? `${selected.size} mã đã chọn` : "mã đã chọn"}
          </Button>
        </div>
      </div>
      <div className="class-access__table-wrap">
        <table className="class-access__table">
          <thead>
            <tr>
              <th>
                <Checkbox
                  checked={activeIds.length > 0 && activeIds.every((id) => selected.has(id))}
                  onChange={() => setSelected(
                    activeIds.every((id) => selected.has(id)) ? new Set() : new Set(activeIds),
                  )}
                  label="Chọn mã đang dùng được"
                />
              </th>
              <th>Mã</th><th>Đối tượng</th><th>Trạng thái</th>
              <th>Lượt dùng</th><th>Hết hạn</th><th>Tạo lúc</th><th />
            </tr>
          </thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.status === "active" && (
                    <Checkbox checked={selected.has(c.id)} onChange={() => toggle(c.id)} label="Chọn để thu hồi" />
                  )}
                </td>
                <td className="class-access__mono">{c.codeHint}</td>
                <td>{c.kind === "class" ? `Lớp ${c.className || ""}` : c.studentName || "Học sinh"}</td>
                <td>
                  <span className={`class-access__badge class-access__badge--${c.status}`}>
                    {STATUS_LABEL[c.status] || c.status}
                  </span>
                </td>
                <td>{c.usedCount}/{c.maxUses}</td>
                <td>{formatExpiry(c.expiresAt)}</td>
                <td>{formatExpiry(c.createdAt)}</td>
                <td>
                  <div className="class-access__row">
                    {c.status === "active" && (
                      <Button variant="ghost" size="sm" onClick={() => onReveal(c)}>
                        {c.canReveal ? "Hiện QR" : "Mở lại QR"}
                      </Button>
                    )}
                    {c.status === "active" && (
                      <Button variant="danger" size="sm" disabled={revoking} onClick={() => onRevoke([c.id])}>
                        Thu hồi
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ClassAccessPage({ user, showToast } = {}) {
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState("class");
  const { askConfirm, confirmProps } = useConfirm();

  const [classes, setClasses] = useState(null);
  const [classesError, setClassesError] = useState("");
  const [classId, setClassId] = useState(initialClassId);
  const [students, setStudents] = useState(null);
  const [studentId, setStudentId] = useState("");

  const [expiryHours, setExpiryHours] = useState("168");
  const [maxUses, setMaxUses] = useState("50");
  const [parentExpiryHours, setParentExpiryHours] = useState("72");
  const [parentMaxUses, setParentMaxUses] = useState("2");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);
  const [codes, setCodes] = useState(null);
  const [codesLoading, setCodesLoading] = useState(false);
  const [codesError, setCodesError] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [reopenTarget, setReopenTarget] = useState(null);
  const [reopenPassword, setReopenPassword] = useState("");
  const [reopenError, setReopenError] = useState("");
  const [reopening, setReopening] = useState(false);

  // Nhập Excel
  const fileRef = useRef(null);
  const [importClassId, setImportClassId] = useState("");
  const [defaultPassword, setDefaultPassword] = useState("123456");
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const copyText = useCallback(async (text, message) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast?.(message, "success");
    } catch {
      showToast?.("Không sao chép được, hãy chọn và sao chép thủ công", "error");
    }
  }, [showToast]);

  useEffect(() => {
    let alive = true;
    classService.list()
      .then((list) => {
        if (!alive) return;
        const arr = Array.isArray(list) ? list : [];
        setClasses(arr);
        setClassId((current) => (arr.some((c) => c.id === current) ? current : arr[0]?.id || ""));
      })
      .catch((e) => { if (alive) setClassesError(e.message || "Không tải được danh sách lớp"); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đổi lớp thì nạp lại sĩ số bất đồng bộ
    if (!classId) { setStudents([]); return; }
    let alive = true;
    setStudents(null);
    classService.getStudents(classId)
      .then((list) => {
        if (!alive) return;
        const arr = Array.isArray(list) ? list : [];
        setStudents(arr);
        setStudentId((current) => (arr.some((s) => s.id === current) ? current : arr[0]?.id || ""));
      })
      .catch(() => { if (alive) setStudents([]); });
    return () => { alive = false; };
  }, [classId]);

  const loadCodes = useCallback(async () => {
    if (tab === "class" && !classId) { setCodes([]); return; }
    if (tab === "parent" && !studentId) { setCodes([]); return; }
    if (tab === "import") return;
    setCodesLoading(true);
    setCodesError("");
    try {
      const list = await classAccessApi.listCodes(
        tab === "class" ? { classId } : { studentId },
      );
      const arr = Array.isArray(list) ? list : [];
      setCodes(arr);
      // Không tự hiện QR khi vào lại trang: mở lại phải nhập mật khẩu (modal).
    } catch (e) {
      setCodesError(e.message || "Không tải được danh sách mã");
    } finally {
      setCodesLoading(false);
    }
  }, [tab, classId, studentId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loadCodes tự setState sau await
  useEffect(() => { loadCodes(); }, [loadCodes]);

  async function createCode(kind) {
    setCreating(true);
    try {
      const result = await classAccessApi.createCode(kind === "class"
        ? { kind, classId, expiresInHours: Number(expiryHours), maxUses: Number(maxUses) }
        : { kind, studentId, expiresInHours: Number(parentExpiryHours), maxUses: Number(parentMaxUses) });
      setCreated(result);
      showToast?.("Đã tạo mã QR có hạn", "success");
      await loadCodes();
    } catch (e) {
      showToast?.(e.message || "Tạo mã thất bại", "error");
    } finally {
      setCreating(false);
    }
  }

  function reveal(code) { setReopenTarget(code); setReopenPassword(""); setReopenError(""); }
  async function submitReopen() {
    if (!reopenTarget || !reopenPassword) { setReopenError("Nhập mật khẩu của bạn để hiện mã QR"); return; }
    setReopening(true); setReopenError("");
    try {
      const result = await classAccessApi.reopenCode(reopenTarget.id, reopenPassword);
      setCreated(result); setReopenTarget(null); setReopenPassword("");
      showToast?.(result.replaced ? "Đã cấp mã mới thay mã cũ, mã cũ đã thu hồi" : "Đã hiện mã QR", "success");
      await loadCodes();
    } catch (e) { setReopenError(e.message || "Mật khẩu không đúng, chưa hiện mã QR"); }
    finally { setReopening(false); }
  }

  function revoke(ids) {
    if (!ids.length) return;
    askConfirm({
      title: "Thu hồi mã QR",
      message: `Thu hồi ${ids.length} mã? Mã bị thu hồi không dùng được nữa ngay lập tức, người đã vào lớp/liên kết rồi không bị ảnh hưởng.`,
      confirmLabel: "Thu hồi",
      danger: true,
      onConfirm: async () => {
        setRevoking(true);
        try {
          const result = await classAccessApi.revokeCodes(ids);
          showToast?.(
            `Đã thu hồi ${result.revoked.length} mã${result.failed.length ? `, ${result.failed.length} mã lỗi` : ""}`,
            result.failed.length && !result.revoked.length ? "error" : "success",
          );
          if (created && result.revoked.includes(created.id)) setCreated(null);
          await loadCodes();
        } catch (e) {
          showToast?.(e.message || "Thu hồi mã thất bại", "error");
        } finally {
          setRevoking(false);
        }
      },
    });
  }

  async function onImportFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportError("");
    setImportResult(null);
    setPreview(null);
    const { rows, error } = await readImportFile(file);
    if (error) { setImportError(error); setImportRows(null); return; }
    setImportRows(rows);
    setImportFileName(file.name);
    await runPreview(rows);
  }

  async function runPreview(rows = importRows) {
    if (!rows?.length) return;
    setPreviewing(true);
    setImportError("");
    try {
      const result = await classAccessApi.importPreview(rows, {
        defaultClassId: importClassId || undefined,
        defaultPassword,
      });
      setPreview(result);
    } catch (e) {
      setImportError(e.message || "Xem trước thất bại");
    } finally {
      setPreviewing(false);
    }
  }

  function commitImport() {
    if (!importRows?.length || !preview?.summary?.ok) return;
    askConfirm({
      title: "Nhập danh sách",
      message: `Tạo ${preview.summary.ok} tài khoản từ file ${importFileName}? `
        + `${preview.summary.duplicate} dòng trùng sẽ bỏ qua, ${preview.summary.error} dòng lỗi không tạo.`,
      confirmLabel: `Tạo ${preview.summary.ok} tài khoản`,
      danger: false,
      onConfirm: async () => {
        setCommitting(true);
        setImportError("");
        try {
          const result = await classAccessApi.importCommit(importRows, {
            defaultClassId: importClassId || undefined,
            defaultPassword,
          });
          setImportResult(result);
          setPreview(null);
          showToast?.(`Đã tạo ${result.created.length} tài khoản`, "success");
        } catch (e) {
          setImportError(e.message || "Nhập danh sách thất bại");
        } finally {
          setCommitting(false);
        }
      },
    });
  }

  function downloadCreatedCsv() {
    const lines = [
      "Họ tên,Tên đăng nhập,Mật khẩu,Vai trò,Lớp",
      ...(importResult?.created || []).map((u) => [u.name, u.username, u.password, ROLE_LABEL[u.role] || u.role, u.className || ""]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tai-khoan-da-nhap.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const classOptions = (classes || []).map((c) => ({
    value: c.id,
    label: `${c.name}${c.code ? ` (${c.code})` : ""}${c.studentCount != null ? ` · ${c.studentCount} học sinh` : ""}`,
  }));
  const visiblePreviewRows = (preview?.rows || []).filter(
    (r) => statusFilter === "all" || r.status === statusFilter,
  );

  return (
    <div className="class-access">
      <ConfirmModal {...confirmProps} />
      {reopenTarget && (
        <Modal onClose={() => !reopening && setReopenTarget(null)}>
          <div className="class-access__reopen">
            <h2 className="class-access__section-title">Nhập mật khẩu để hiện mã QR</h2>
            <p className="class-access__muted">
              Nhập lại mật khẩu tài khoản của bạn, đúng mới hiện mã QR.
              {!reopenTarget.canReveal && " Mã cũ chỉ lưu bản băm nên không khôi phục được: hệ thống sẽ cấp mã mới cùng hạn và lượt còn lại, đồng thời thu hồi mã cũ."}
            </p>
            <label className="class-access__label">
              Mật khẩu
              <Input type="password" value={reopenPassword} autoFocus
                onChange={(v) => setReopenPassword(String(v))}
                onKeyDown={(e) => { if (e.key === "Enter") submitReopen(); }} />
            </label>
            {reopenError && <p className="class-access__error">{reopenError}</p>}
            <div className="class-access__row">
              <Button variant="primary" disabled={reopening || !reopenPassword} onClick={submitReopen}>
                {reopening ? "Đang kiểm tra..." : reopenTarget.canReveal ? "Hiện mã QR" : "Cấp mã mới và hiện QR"}
              </Button>
              <Button variant="ghost" disabled={reopening} onClick={() => setReopenTarget(null)}>Huỷ</Button>
            </div>
          </div>
        </Modal>
      )}
      <ManagementHeader
        title="Mã QR & nhập Excel"
        subtitle={isAdmin
          ? "Mã vào lớp / liên kết phụ huynh có hạn dùng, thu hồi được; nhập danh sách có xem trước trùng/lỗi"
          : "Mã QR cho lớp bạn phụ trách; nhập học sinh vào lớp của bạn có xem trước trùng/lỗi"}
      />

      <div className="class-access__tabs" role="tablist" aria-label="Mục mã QR và nhập Excel">
        {[
          ["class", "Mã QR vào lớp"],
          ["parent", "Mã QR phụ huynh"],
          ["import", "Nhập Excel / CSV"],
        ].map(([key, label]) => (
          <Button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`class-access__tab${tab === key ? " class-access__tab--active" : ""}`}
            onClick={() => { setTab(key); setCreated(null); }}
          >
            {label}
          </Button>
        ))}
      </div>

      {classesError && <p className="class-access__error">{classesError}</p>}
      {classes === null && !classesError && <Loader label="Đang tải danh sách lớp..." />}
      {classes !== null && classes.length === 0 && (
        <EmptyState
          icon={<Users />}
          title="Chưa có lớp nào"
          subtitle={isAdmin ? "Tạo lớp ở Quản lý lớp trước." : "Bạn chưa được phân công lớp nào, liên hệ quản trị viên."}
        />
      )}

      {classes?.length > 0 && tab !== "import" && (
        <section className="class-access__panel">
          <div className="class-access__form-grid">
            <label className="class-access__label">
              Lớp
              <Select value={classId} onChange={setClassId} options={classOptions} />
            </label>
            {tab === "parent" && (
              <label className="class-access__label">
                Học sinh
                <Select
                  value={studentId}
                  onChange={setStudentId}
                  options={(students || []).map((s) => ({
                    value: s.id,
                    label: `${s.name || s.username} (@${s.username})`,
                  }))}
                  disabled={!students?.length}
                />
              </label>
            )}
            <label className="class-access__label">
              Hạn dùng
              <Select
                value={tab === "class" ? expiryHours : parentExpiryHours}
                onChange={tab === "class" ? setExpiryHours : setParentExpiryHours}
                options={tab === "class" ? EXPIRY_OPTIONS : EXPIRY_OPTIONS.slice(0, 4)}
              />
            </label>
            <label className="class-access__label">
              Tối đa lượt dùng
              <Input
                type="number"
                min="1"
                max={tab === "class" ? "200" : "5"}
                value={tab === "class" ? maxUses : parentMaxUses}
                onChange={(v) => (tab === "class" ? setMaxUses : setParentMaxUses)(String(v))}
              />
            </label>
            <Button
              variant="primary"
              disabled={creating || !classId || (tab === "parent" && !studentId)}
              onClick={() => createCode(tab)}
            >
              <QrCode className="class-access__icon" />
              {creating ? "Đang tạo..." : tab === "class" ? "Tạo mã QR vào lớp" : "Tạo mã QR phụ huynh"}
            </Button>
          </div>
          <p className="class-access__muted">
            <ShieldCheck className="class-access__icon" />{" "}
            {tab === "class"
              ? "Học sinh quét QR, đăng nhập rồi bấm xác nhận là vào đúng lớp này. Hết hạn/hết lượt hoặc bị thu hồi thì mã không dùng được nữa; nhập sai mã nhiều lần sẽ bị khoá tạm."
              : "Phụ huynh quét QR, đăng nhập/đăng ký tài khoản phụ huynh rồi xác nhận để liên kết với đúng học sinh này. Mặc định 2 lượt cho bố và mẹ."}
            {tab === "parent" && students !== null && students.length === 0
              ? " Lớp này chưa có học sinh nào."
              : ""}
          </p>
          <CreatedCodeCard created={created} onCopy={copyText} />
        </section>
      )}

      {classes?.length > 0 && tab !== "import" && (
        <section className="class-access__panel">
          <h2 className="class-access__section-title">
            {tab === "class" ? "Mã vào lớp đã tạo" : "Mã phụ huynh của học sinh đã chọn"}
          </h2>
          <CodeList
            codes={codes}
            loading={codesLoading}
            error={codesError}
            onReload={loadCodes}
            onRevoke={revoke}
            onReveal={reveal}
            revoking={revoking}
          />
        </section>
      )}

      {tab === "import" && (
        <section className="class-access__panel">
          <h2 className="class-access__section-title">
            <FileSpreadsheet className="class-access__icon" /> Nhập danh sách từ Excel / CSV
          </h2>
          <p className="class-access__muted">
            Chọn file .xlsx/.xls/.csv có cột <b>Họ tên</b> bắt buộc; các cột Tên đăng nhập, Email,
            Số điện thoại, Mật khẩu, Vai trò, Lớp, Giới tính tuỳ chọn. Hệ thống xem trước từng dòng
            (tạo được / trùng / lỗi) rồi mới tạo tài khoản — dòng trùng và lỗi không làm hỏng cả lượt nhập.
            {isAdmin
              ? " Quản trị nhập được mọi vai trò; học sinh không ghi lớp sẽ chưa được gán lớp."
              : " Giáo viên chỉ nhập học sinh vào lớp mình phụ trách — chọn lớp mặc định hoặc ghi cột Lớp trong file."}
          </p>
          <div className="class-access__form-grid">
            <label className="class-access__label">
              Lớp mặc định{isAdmin ? " (tuỳ chọn)" : ""}
              <Select
                value={importClassId}
                onChange={(v) => { setImportClassId(v); setPreview(null); }}
                options={[
                  { value: "", label: isAdmin ? "— Theo cột Lớp trong file —" : "— Chọn lớp —" },
                  ...classOptions,
                ]}
              />
            </label>
            <label className="class-access__label">
              Mật khẩu mặc định (khi file để trống)
              <Input value={defaultPassword} onChange={(v) => { setDefaultPassword(v); setPreview(null); }} />
            </label>
            <div className="class-access__row">
              <Button variant="primary" onClick={() => fileRef.current?.click()}>
                <Upload className="class-access__icon" /> Chọn file Excel/CSV
              </Button>
              <Input
                variant="plain"
                eventChange
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="class-access__file-input"
                onChange={onImportFile}
              />
              <Button variant="ghost" onClick={() => downloadImportTemplate().catch(() => showToast?.("Không tải được file mẫu", "error"))}>
                <Download className="class-access__icon" /> Tải file mẫu
              </Button>
            </div>
          </div>

          {importFileName && (
            <p className="class-access__muted">
              File: <b>{importFileName}</b>
              {importRows ? ` · ${importRows.length} dòng dữ liệu` : ""}
              {previewing ? " · đang xem trước..." : ""}
            </p>
          )}
          {importError && <p className="class-access__error">{importError}</p>}

          {preview && !importResult && (
            <div className="class-access__block">
              <div className="class-access__row class-access__row--between">
                <div className="class-access__row" role="group" aria-label="Lọc dòng xem trước">
                  {[
                    ["all", `Tất cả ${preview.summary.total}`],
                    ["ok", `Tạo được ${preview.summary.ok}`],
                    ["duplicate", `Trùng ${preview.summary.duplicate}`],
                    ["error", `Lỗi ${preview.summary.error}`],
                  ].map(([key, label]) => (
                    <Button
                      key={key}
                      className={`class-access__tab${statusFilter === key ? " class-access__tab--active" : ""}`}
                      onClick={() => setStatusFilter(key)}
                    >
                      {label}
                    </Button>
                  ))}
                  {preview.summary.warning > 0 && (
                    <span className="class-access__badge class-access__badge--warning">
                      {preview.summary.warning} dòng có cảnh báo
                    </span>
                  )}
                </div>
                <div className="class-access__row">
                  <Button variant="ghost" disabled={previewing} onClick={() => runPreview()}>
                    <RefreshCw className="class-access__icon" /> Xem trước lại
                  </Button>
                  <Button
                    variant="primary"
                    disabled={committing || !preview.summary.ok}
                    onClick={commitImport}
                  >
                    {committing ? "Đang nhập..." : `Nhập ${preview.summary.ok} tài khoản tạo được`}
                  </Button>
                </div>
              </div>
              <div className="class-access__table-wrap">
                <table className="class-access__table">
                  <thead>
                    <tr>
                      <th>Dòng</th><th>Họ tên</th><th>Tên đăng nhập</th><th>Email / SĐT</th>
                      <th>Lớp</th><th>Vai trò</th><th>Kết quả</th><th>Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePreviewRows.map((r) => (
                      <tr key={r.line}>
                        <td>{r.line}</td>
                        <td>{r.name || "—"}</td>
                        <td className="class-access__mono">
                          {r.username || "—"}{r.usernameAuto ? " (tự sinh)" : ""}
                        </td>
                        <td>{r.email || r.phone || "—"}</td>
                        <td>{r.className || "—"}</td>
                        <td>{ROLE_LABEL[r.role] || r.role}</td>
                        <td>
                          <span className={`class-access__badge class-access__badge--${r.status}`}>
                            {IMPORT_STATUS_LABEL[r.status]}
                          </span>
                        </td>
                        <td className="class-access__detail">
                          {[...r.issues, ...r.warnings].join("; ") || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {visiblePreviewRows.length === 0 && (
                <p className="class-access__muted">Không có dòng nào ở mục lọc này.</p>
              )}
            </div>
          )}

          {importResult && (
            <div className="class-access__block">
              <p>
                Đã tạo <b>{importResult.created.length}</b> tài khoản
                {importResult.skipped.length ? `, bỏ qua ${importResult.skipped.length} dòng trùng` : ""}
                {importResult.errors.length ? `, ${importResult.errors.length} dòng lỗi` : ""}.
              </p>
              {importResult.created.length > 0 && (
                <>
                  <div className="class-access__table-wrap">
                    <table className="class-access__table">
                      <thead>
                        <tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Mật khẩu</th><th>Vai trò</th><th>Lớp</th></tr>
                      </thead>
                      <tbody>
                        {importResult.created.map((u) => (
                          <tr key={`${u.line}-${u.username}`}>
                            <td>{u.name}</td>
                            <td className="class-access__mono">{u.username}</td>
                            <td className="class-access__mono">{u.password}</td>
                            <td>{ROLE_LABEL[u.role] || u.role}</td>
                            <td>{u.className || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="class-access__row">
                    <Button
                      variant="ghost"
                      onClick={() => copyText(
                        importResult.created.map((u) => `${u.name}\t${u.username}\t${u.password}\t${u.className || ""}`).join("\n"),
                        "Đã sao chép danh sách tài khoản",
                      )}
                    >
                      <Copy className="class-access__icon" /> Sao chép danh sách
                    </Button>
                    <Button variant="ghost" onClick={downloadCreatedCsv}>
                      <Download className="class-access__icon" /> Tải CSV tài khoản
                    </Button>
                  </div>
                </>
              )}
              {(importResult.skipped.length > 0 || importResult.errors.length > 0) && (
                <ul className="class-access__issue-list">
                  {[...importResult.skipped, ...importResult.errors].map((e) => (
                    <li key={`${e.line}-${e.name}`}>Dòng {e.line}{e.name ? ` (${e.name})` : ""}: {e.message}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
