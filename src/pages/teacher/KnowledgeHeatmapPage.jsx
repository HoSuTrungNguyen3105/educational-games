// pages/teacher/KnowledgeHeatmapPage.jsx
//
// Bản đồ nhiệt điểm mù (Knowledge Heatmap) — giáo viên nhìn nhanh lỗ hổng
// kiến thức của lớp: ma trận học sinh × chủ đề tô màu theo mức thành thạo,
// thẻ cảnh báo tổng hợp ở đầu trang, thống kê sai theo từng câu hỏi.
//
// Mọi số liệu do server tổng hợp từ dữ liệu làm bài THẬT (bài nộp + ván
// game đã được server chấm) qua GET /api/heatmap/class/:classId — trang
// này không tự tính, không có số mẫu. Ô/câu chưa có dữ liệu thời gian thì
// hiện "—" kèm chú thích, không suy diễn.
//
// Đợt 2 (Gói can thiệp 1 chạm): giáo viên tick chọn học sinh (theo hàng
// hoặc chọn nhanh cả nhóm đỏ/vàng của một chủ đề) + chọn chủ đề ôn tập →
// nút "Tạo gói ôn tập 1 chạm" mở RemediationPackModal: server tự trích
// câu cơ bản cùng chủ đề thành bài đích danh cho nhóm đã chọn, kèm thông
// báo + nhắc lặp lại cách quãng +3/+7 ngày (POST /api/remediation/packs).

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Flame, Info, PackagePlus } from "lucide-react";
import { Loader } from "../../components/ui";
import { classService, heatmapService } from "../../services/api.js";
import RemediationPackModal from "./RemediationPackModal.jsx";
import { formatDateVN } from "../../lib/formatVi.js";

const LEVEL_META = {
  green: { label: "Thành thạo", cell: "edu-bg-emerald-100 edu-text-emerald-900 edu-hover-bg-emerald-200", dot: "edu-bg-emerald-500" },
  yellow: { label: "Cần lưu ý", cell: "edu-bg-amber-100 edu-text-amber-900 edu-hover-bg-amber-200", dot: "edu-bg-amber-500" },
  red: { label: "Điểm mù", cell: "edu-bg-rose-100 edu-text-rose-900 edu-hover-bg-rose-200", dot: "edu-bg-rose-500" },
  insufficient: { label: "Chưa đủ dữ liệu", cell: "edu-bg-slate-100 edu-text-slate-500 edu-hover-bg-slate-200", dot: "edu-bg-slate-400" },
  none: { label: "Chưa làm", cell: "edu-text-slate-300", dot: "edu-bg-slate-300" },
};

const fmtSec = (v) => (v == null ? "—" : `${v} giây`);

export default function KnowledgeHeatmapPage({ showToast }) {
  const [classes, setClasses] = useState(null);
  const [classId, setClassId] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [errorClassId, setErrorClassId] = useState("");
  const [detail, setDetail] = useState(null); // { student, topic, cell }
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  // Đợt 2: chủ đề của gói ôn tập sắp tạo (đặt tự động khi chọn nhanh
  // nhóm đỏ/vàng của một chủ đề; giáo viên đổi được ở thanh chọn).
  const [packTopicKey, setPackTopicKey] = useState("");
  const [packOpen, setPackOpen] = useState(false);
  const [lastPack, setLastPack] = useState(null); // kết quả gói vừa tạo (để hiện link mở bài)
  // Đang tải = đã chọn lớp nhưng dữ liệu trả về chưa phải của lớp đó và
  // lớp đó chưa báo lỗi (trạng thái suy ra, không setState đồng bộ trong effect).
  const loading = !!classId && errorClassId !== classId && data?.class?.id !== classId;

  // Danh sách lớp của giáo viên (server tự lọc theo vai trò/phạm vi).
  useEffect(() => {
    let cancelled = false;
    classService
      .list()
      .then((list) => {
        if (cancelled) return;
        const arr = Array.isArray(list) ? list : [];
        setClasses(arr);
        if (arr.length) setClassId((prev) => prev || arr[0].id);
      })
      .catch(() => { if (!cancelled) setClasses([]); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!classId) return;
    let cancelled = false;
    heatmapService
      .getClassHeatmap(classId)
      .then((d) => { if (!cancelled) { setData(d); setError(""); setErrorClassId(""); } })
      .catch((e) => {
        if (cancelled) return;
        setData(null);
        setError(e?.message || "Không tải được bản đồ nhiệt.");
        setErrorClassId(classId);
        showToast?.(e?.message || "Không tải được bản đồ nhiệt", "error");
      });
    return () => { cancelled = true; };
  }, [classId, showToast]);

  const changeClass = (nextId) => {
    setClassId(nextId);
    setDetail(null);
    setSelectedIds(new Set());
    setPackTopicKey("");
    setPackOpen(false);
    setLastPack(null);
    setError("");
    setErrorClassId("");
  };

  const cellMap = useMemo(() => {
    const m = new Map();
    for (const c of data?.cells || []) m.set(`${c.studentId}|${c.topicKey}`, c);
    return m;
  }, [data]);

  const cellOf = (studentId, topicKey) =>
    cellMap.get(`${studentId}|${topicKey}`) || { studentId, topicKey, answered: 0, correct: 0, accuracy: 0, sessions: 0, avgResponseSec: null, level: "none" };

  const toggleStudent = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  // Chọn nhanh mọi học sinh đang ở một mức (đỏ/vàng) của một chủ đề —
  // đồng thời ghi nhớ chủ đề đó làm chủ đề gói ôn tập (Đợt 2).
  const selectByTopicLevel = (topicKey, levels) => {
    const ids = (data?.cells || [])
      .filter((c) => c.topicKey === topicKey && levels.includes(c.level))
      .map((c) => c.studentId);
    setSelectedIds((prev) => new Set([...prev, ...ids]));
    setPackTopicKey(topicKey);
    showToast?.(`Đã chọn ${ids.length} học sinh`, "success");
  };

  // Gói vừa tạo xong (từ RemediationPackModal): báo toast đúng nội dung
  // đã giao + hiện thẻ kết quả có link mở bài, rồi dọn lựa chọn.
  const handlePackCreated = (result) => {
    setPackOpen(false);
    setLastPack(result);
    const dates = (result.remindDates || [])
      .map((iso) => formatDateVN(iso))
      .join(" và ");
    showToast?.(
      `Đã giao bài ôn tập cho ${result.studentCount} học sinh (${result.questionCount} câu), nhắc ôn lại vào ngày ${dates}`,
      "success",
    );
    if (result.warnings?.length) {
      showToast?.(`Lưu ý: ${result.warnings[0]}`, "error");
    }
    setSelectedIds(new Set());
  };

  const topicQuestions = useMemo(() => {
    if (!detail) return [];
    return (data?.questionStats || []).filter((q) => q.topicKey === detail.topic.key);
  }, [data, detail]);

  return (
    <div className="edu-flex edu-flex-col edu-gap-4">
      <header className="edu-flex edu-flex-wrap edu-items-center edu-gap-3">
        <h1 className="edu-font-display edu-font-bold edu-text-2xl edu-text-ink edu-flex edu-items-center edu-gap-2-5">
          <span className="edu-w-10 edu-h-10 edu-grid edu-place-items-center edu-rounded-2xl edu-bg-rose-600 edu-text-white">
            <Flame className="edu-w-5 edu-h-5" />
          </span>
          Bản đồ nhiệt điểm mù
        </h1>
        <label className="edu-ml-auto edu-flex edu-items-center edu-gap-2 edu-text-sm edu-text-ink-soft">
          Lớp:
          <select
            className="edu-rounded-xl edu-border edu-border-line edu-bg-panel edu-px-3 edu-py-2 edu-text-ink"
            value={classId}
            onChange={(e) => changeClass(e.target.value)}
            disabled={!classes?.length}
          >
            {(classes || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </header>

      {classes !== null && classes.length === 0 && (
        <p className="edu-rounded-2xl edu-border edu-border-line edu-bg-panel edu-p-4 edu-text-ink-soft">
          Bạn chưa được phân phụ trách lớp nào nên chưa có dữ liệu để hiển thị.
        </p>
      )}

      {loading && <Loader />}

      {!loading && error && (
        <p className="edu-rounded-2xl edu-border edu-border-rose-200 edu-bg-rose-50 edu-p-4 edu-text-rose-800">{error}</p>
      )}

      {!loading && !error && data && !data.hasData && (
        <p className="edu-rounded-2xl edu-border edu-border-line edu-bg-panel edu-p-4 edu-text-ink-soft">
          Chưa có dữ liệu — học sinh cần làm bài tập được giao hoặc chơi game trước thì bản đồ nhiệt mới có số liệu.
        </p>
      )}

      {!loading && !error && data && data.hasData && (
        <>
          {/* ── Thẻ cảnh báo tổng hợp ─────────────────────────────── */}
          {data.alerts.length > 0 && (
            <section className="edu-flex edu-flex-col edu-gap-2" aria-label="Cảnh báo điểm mù">
              {data.alerts.map((a) => (
                <div
                  key={a.topicKey}
                  className={`edu-flex edu-items-start edu-gap-2-5 edu-rounded-2xl edu-border edu-p-3-5 ${
                    a.type === "red"
                      ? "edu-border-rose-200 edu-bg-rose-50 edu-text-rose-900"
                      : "edu-border-amber-200 edu-bg-amber-50 edu-text-amber-900"
                  }`}
                >
                  <AlertTriangle className="edu-w-5 edu-h-5 edu-shrink-0 edu-mt-0-5-f8e47d" />
                  <p className="edu-font-medium">{a.text}</p>
                </div>
              ))}
            </section>
          )}

          {/* ── Chú giải mức màu ──────────────────────────────────── */}
          <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-x-4 edu-gap-y-1 edu-text-sm edu-text-ink-soft">
            {["green", "yellow", "red", "insufficient", "none"].map((lv) => (
              <span key={lv} className="edu-inline-flex edu-items-center edu-gap-1-5">
                <span className={`edu-w-3 edu-h-3 edu-rounded ${LEVEL_META[lv].dot}`} />
                {LEVEL_META[lv].label}
              </span>
            ))}
            <span className="edu-inline-flex edu-items-center edu-gap-1-5">
              <Info className="edu-w-4 edu-h-4" />
              Số trong ô = tỷ lệ trả lời đúng. Ô có dưới 3 câu đã làm được tính là chưa đủ dữ liệu.
            </span>
          </div>

          {/* ── Thanh chọn học sinh + tạo gói ôn tập (Đợt 2) ─────── */}
          {selectedIds.size > 0 && (
            <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-rounded-2xl edu-border edu-border-line edu-bg-panel edu-px-4 edu-py-2-5 edu-text-sm">
              <span className="edu-font-medium edu-text-ink">Đã chọn {selectedIds.size} học sinh:</span>
              <span className="edu-text-ink-soft">
                {data.students.filter((s) => selectedIds.has(s.id)).map((s) => s.name).join(", ")}
              </span>
              <label className="edu-flex edu-items-center edu-gap-2 edu-ml-auto edu-text-ink-soft">
                Chủ đề ôn tập:
                <select
                  className="edu-rounded-xl edu-border edu-border-line edu-bg-panel edu-px-2-5 edu-py-1-5 edu-text-ink"
                  value={packTopicKey}
                  onChange={(e) => setPackTopicKey(e.target.value)}
                  aria-label="Chủ đề của gói ôn tập"
                >
                  <option value="">— Chọn chủ đề —</option>
                  {data.topics.map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-xl edu-bg-rose-600 edu-px-3-5 edu-py-1-5 edu-font-semibold edu-text-white edu-hover-bg-rose-700 edu-disabled-opacity-50"
                onClick={() => setPackOpen(true)}
                disabled={!packTopicKey}
                title={packTopicKey ? "Tạo bài ôn tập đích danh cho nhóm học sinh đã chọn" : "Hãy chọn chủ đề ôn tập trước"}
              >
                <PackagePlus className="edu-w-4 edu-h-4" />
                Tạo gói ôn tập 1 chạm
              </button>
              <button
                type="button"
                className="edu-text-rose-600 edu-hover-underline"
                onClick={() => { setSelectedIds(new Set()); setPackTopicKey(""); }}
              >
                Bỏ chọn tất cả
              </button>
            </div>
          )}

          {/* ── Kết quả gói vừa tạo (link mở bài cho giáo viên) ────── */}
          {lastPack && (
            <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2 edu-rounded-2xl edu-border edu-border-emerald-200 edu-bg-emerald-50 edu-px-4 edu-py-3 edu-text-sm edu-text-emerald-900">
              <CheckCircle2 className="edu-w-5 edu-h-5 edu-shrink-0" />
              <span>
                Đã giao bài ôn tập cho <strong>{lastPack.studentCount} học sinh</strong> ({lastPack.questionCount} câu),
                nhắc ôn lại vào ngày{" "}
                {(lastPack.remindDates || []).map((iso) => formatDateVN(iso)).join(" và ")}.
              </span>
              <a
                className="edu-font-semibold edu-underline"
                href={`#/assignment/${lastPack.code}`}
                target="_blank"
                rel="noreferrer"
              >
                Mở bài (mã {lastPack.code})
              </a>
              <button type="button" className="edu-ml-auto edu-hover-underline" onClick={() => setLastPack(null)}>
                Đóng
              </button>
            </div>
          )}

          {/* ── Ma trận nhiệt ─────────────────────────────────────── */}
          <div className="edu-overflow-x-auto edu-rounded-2xl edu-border edu-border-line edu-bg-panel">
            <table className="edu-min-w-full edu-border-collapse edu-text-sm">
              <thead>
                <tr>
                  <th className="edu-sticky edu-left-0 edu-z-10 edu-bg-panel edu-px-3 edu-py-2-5 edu-text-left edu-font-semibold edu-text-ink edu-border-b edu-border-line edu-min-w-44">
                    Học sinh
                  </th>
                  {data.topics.map((t) => (
                    <th key={t.key} className="edu-px-2 edu-py-2-5 edu-text-center edu-font-semibold edu-text-ink edu-border-b edu-border-line edu-min-w-24">
                      {t.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id} className="edu-border-b edu-border-line-60 edu-last-border-0">
                    <th className="edu-sticky edu-left-0 edu-z-10 edu-bg-panel edu-px-3 edu-py-2 edu-text-left edu-font-medium edu-text-ink">
                      <label className="edu-flex edu-items-center edu-gap-2 edu-cursor-pointer">
                        <input
                          type="checkbox"
                          className="edu-w-4 edu-h-4 edu-accent-rose-600"
                          checked={selectedIds.has(s.id)}
                          onChange={() => toggleStudent(s.id)}
                          aria-label={`Chọn ${s.name}`}
                        />
                        {s.name}
                      </label>
                    </th>
                    {data.topics.map((t) => {
                      const cell = cellOf(s.id, t.key);
                      const meta = LEVEL_META[cell.level];
                      return (
                        <td key={t.key} className="edu-p-1">
                          <button
                            type="button"
                            className={`edu-w-full edu-rounded-lg edu-px-2 edu-py-2 edu-text-center edu-font-semibold edu-transition ${meta.cell}`}
                            onClick={() => setDetail({ student: s, topic: t, cell })}
                            title={`${s.name} — ${t.label}: ${meta.label}`}
                          >
                            {cell.level === "none" ? "—" : `${cell.accuracy}%`}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="edu-text-xs edu-text-ink-soft">
            Thời gian phản hồi trung bình chỉ tính từ các lượt làm có ghi thời gian từng câu (bài nộp và các ván
            game gần đây); ô hiện "—" nghĩa là chưa có dữ liệu thời gian cho ô đó.
          </p>

          {/* ── Chi tiết ô / chủ đề ───────────────────────────────── */}
          {detail && (
            <section className="edu-rounded-2xl edu-border edu-border-line edu-bg-panel edu-p-4 edu-flex edu-flex-col edu-gap-3" aria-label="Chi tiết ô">
              <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2">
                <h2 className="edu-font-display edu-font-bold edu-text-lg edu-text-ink">
                  {detail.student.name} — {detail.topic.label}
                </h2>
                <span className={`edu-inline-flex edu-items-center edu-gap-1-5 edu-rounded-full edu-px-2-5 edu-py-1 edu-text-xs edu-font-semibold ${LEVEL_META[detail.cell.level].cell}`}>
                  {LEVEL_META[detail.cell.level].label}
                </span>
                <button type="button" className="edu-ml-auto edu-text-sm edu-text-ink-soft edu-hover-underline" onClick={() => setDetail(null)}>
                  Đóng
                </button>
              </div>
              <dl className="edu-grid edu-grid-cols-2 edu-sm-grid-cols-4 edu-gap-3 edu-text-sm">
                <div><dt className="edu-text-ink-soft">Số câu đã làm</dt><dd className="edu-font-semibold edu-text-ink">{detail.cell.answered}</dd></div>
                <div><dt className="edu-text-ink-soft">Trả lời đúng</dt><dd className="edu-font-semibold edu-text-ink">{detail.cell.correct} ({detail.cell.accuracy}%)</dd></div>
                <div><dt className="edu-text-ink-soft">Số lượt làm</dt><dd className="edu-font-semibold edu-text-ink">{detail.cell.sessions}</dd></div>
                <div><dt className="edu-text-ink-soft">Thời gian TB / câu</dt><dd className="edu-font-semibold edu-text-ink">{fmtSec(detail.cell.avgResponseSec)}</dd></div>
              </dl>

              <div className="edu-flex edu-flex-wrap edu-gap-2">
                <button
                  type="button"
                  className="edu-rounded-xl edu-border edu-border-rose-200 edu-bg-rose-50 edu-px-3 edu-py-1-5 edu-text-sm edu-font-medium edu-text-rose-800 edu-hover-bg-rose-100"
                  onClick={() => selectByTopicLevel(detail.topic.key, ["red"])}
                >
                  Chọn học sinh vùng đỏ của chủ đề này
                </button>
                <button
                  type="button"
                  className="edu-rounded-xl edu-border edu-border-amber-200 edu-bg-amber-50 edu-px-3 edu-py-1-5 edu-text-sm edu-font-medium edu-text-amber-800 edu-hover-bg-amber-100"
                  onClick={() => selectByTopicLevel(detail.topic.key, ["yellow"])}
                >
                  Chọn học sinh vùng vàng của chủ đề này
                </button>
              </div>

              <div>
                <h3 className="edu-font-semibold edu-text-ink edu-mb-2">Câu hỏi thuộc chủ đề này (cả lớp)</h3>
                {topicQuestions.length === 0 ? (
                  <p className="edu-text-sm edu-text-ink-soft">
                    Chưa có thống kê theo từng câu cho chủ đề này — thống kê từng câu có từ bài tập được giao
                    và các ván game gần đây; các ván game cũ chỉ lưu số tổng hợp theo ván.
                  </p>
                ) : (
                  <div className="edu-overflow-x-auto">
                    <table className="edu-min-w-full edu-text-sm">
                      <thead>
                        <tr className="edu-text-left edu-text-ink-soft">
                          <th className="edu-py-1-5 edu-pr-3 edu-font-medium">Câu hỏi</th>
                          <th className="edu-py-1-5 edu-pr-3 edu-font-medium">Số lượt trả lời</th>
                          <th className="edu-py-1-5 edu-pr-3 edu-font-medium">Tỷ lệ làm sai</th>
                          <th className="edu-py-1-5 edu-font-medium">Thời gian TB</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topicQuestions.map((q) => (
                          <tr key={q.questionId} className="edu-border-t edu-border-line-60">
                            <td className="edu-py-1-5 edu-pr-3 edu-text-ink">{q.content || "(không còn nội dung câu hỏi)"}</td>
                            <td className="edu-py-1-5 edu-pr-3 edu-text-ink">{q.attempts}</td>
                            <td className="edu-py-1-5 edu-pr-3 edu-text-ink">{q.wrongRate}% ({q.wrongCount} câu sai)</td>
                            <td className="edu-py-1-5 edu-text-ink">{fmtSec(q.avgTimeSec)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Modal xác nhận tạo gói ôn tập (Đợt 2) ──────────────── */}
      {packOpen && packTopicKey && data && (
        <RemediationPackModal
          classId={classId}
          topic={packTopicKey}
          students={data.students.filter((s) => selectedIds.has(s.id))}
          onClose={() => setPackOpen(false)}
          onCreated={handlePackCreated}
        />
      )}
    </div>
  );
}
