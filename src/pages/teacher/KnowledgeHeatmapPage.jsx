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
import { Loader, Button, Input, Select } from "../../components/ui";
import { classService, heatmapService } from "../../services/api.js";
import RemediationPackModal from "./RemediationPackModal.jsx";
import { formatDateVN } from "../../lib/formatVi.js";

const LEVEL_META = {
  green: { label: "Thành thạo", cell: "knowledge-heatmap__cell admin-bg-surface admin-accent-surface", dot: "knowledge-heatmap__dot admin-bg-surface admin-accent-surface" },
  yellow: { label: "Cần lưu ý", cell: "knowledge-heatmap__cell--2 admin-bg-surface admin-accent-surface", dot: "knowledge-heatmap__dot--2 admin-bg-surface admin-accent-surface" },
  red: { label: "Điểm mù", cell: "knowledge-heatmap__cell--3 admin-bg-surface admin-accent-surface", dot: "knowledge-heatmap__dot--3 admin-bg-surface admin-accent-surface" },
  insufficient: { label: "Chưa đủ dữ liệu", cell: "knowledge-heatmap__cell--4 admin-bg-surface", dot: "knowledge-heatmap__dot--4 admin-bg-surface" },
  none: { label: "Chưa làm", cell: "knowledge-heatmap__cell--5", dot: "knowledge-heatmap__dot--5 admin-bg-surface" },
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
    <div className="knowledge-heatmap__layout admin-flex-row">
      <header className="knowledge-heatmap__header admin-flex-row">
        <h1 className="knowledge-heatmap__title admin-flex-row">
          <span className="knowledge-heatmap__badge admin-white-text admin-bg-surface admin-accent-surface">
            <Flame className="knowledge-heatmap__flame" />
          </span>
          Bản đồ nhiệt điểm mù
        </h1>
        <label className="knowledge-heatmap__label admin-flex-row">
          Lớp:
          <Select variant="plain" eventChange
            className="knowledge-heatmap__select admin-bg-surface"
            value={classId}
            onChange={(e) => changeClass(e.target.value)}
            disabled={!classes?.length}
          >
            {(classes || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </label>
      </header>

      {classes !== null && classes.length === 0 && (
        <p className="knowledge-heatmap__badge--2 admin-bg-surface">
          Bạn chưa được phân phụ trách lớp nào nên chưa có dữ liệu để hiển thị.
        </p>
      )}

      {loading && <Loader />}

      {!loading && error && (
        <p className="knowledge-heatmap__badge--3 admin-bg-surface admin-accent-surface">{error}</p>
      )}

      {!loading && !error && data && !data.hasData && (
        <p className="knowledge-heatmap__badge--2 admin-bg-surface">
          Chưa có dữ liệu — học sinh cần làm bài tập được giao hoặc chơi game trước thì bản đồ nhiệt mới có số liệu.
        </p>
      )}

      {!loading && !error && data && data.hasData && (
        <>
          {/* ── Thẻ cảnh báo tổng hợp ─────────────────────────────── */}
          {data.alerts.length > 0 && (
            <section className="knowledge-heatmap__section admin-flex-row" aria-label="Cảnh báo điểm mù">
              {data.alerts.map((a) => (
                <div
                  key={a.topicKey}
                  className={`knowledge-heatmap__layout--2 admin-flex-row ${
                    a.type === "red"
                      ? "knowledge-heatmap__panel admin-bg-surface admin-accent-surface"
                      : "knowledge-heatmap__panel--2 admin-bg-surface admin-accent-surface"
                  }`}
                >
                  <AlertTriangle className="knowledge-heatmap__alert-triangle" />
                  <p className="knowledge-heatmap__text">{a.text}</p>
                </div>
              ))}
            </section>
          )}

          {/* ── Chú giải mức màu ──────────────────────────────────── */}
          <div className="knowledge-heatmap__layout--3 admin-flex-row">
            {["green", "yellow", "red", "insufficient", "none"].map((lv) => (
              <span key={lv} className="knowledge-heatmap__text--2">
                <span className={`knowledge-heatmap__text--3 ${LEVEL_META[lv].dot}`} />
                {LEVEL_META[lv].label}
              </span>
            ))}
            <span className="knowledge-heatmap__text--2">
              <Info className="knowledge-heatmap__info" />
              Số trong ô = tỷ lệ trả lời đúng. Ô có dưới 3 câu đã làm được tính là chưa đủ dữ liệu.
            </span>
          </div>

          {/* ── Thanh chọn học sinh + tạo gói ôn tập (Đợt 2) ─────── */}
          {selectedIds.size > 0 && (
            <div className="knowledge-heatmap__layout--4 admin-flex-row admin-bg-surface">
              <span className="knowledge-heatmap__text--4">Đã chọn {selectedIds.size} học sinh:</span>
              <span className="knowledge-heatmap__text--5">
                {data.students.filter((s) => selectedIds.has(s.id)).map((s) => s.name).join(", ")}
              </span>
              <label className="knowledge-heatmap__label--2 admin-flex-row">
                Chủ đề ôn tập:
                <Select variant="plain" eventChange
                  className="knowledge-heatmap__select--2 admin-bg-surface"
                  value={packTopicKey}
                  onChange={(e) => setPackTopicKey(e.target.value)}
                  aria-label="Chủ đề của gói ôn tập"
                >
                  <option value="">— Chọn chủ đề —</option>
                  {data.topics.map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </Select>
              </label>
              <Button
                type="button"
                className="knowledge-heatmap__button admin-white-text admin-bg-surface admin-accent-surface"
                onClick={() => setPackOpen(true)}
                disabled={!packTopicKey}
                title={packTopicKey ? "Tạo bài ôn tập đích danh cho nhóm học sinh đã chọn" : "Hãy chọn chủ đề ôn tập trước"}
              >
                <PackagePlus className="knowledge-heatmap__package-plus" />
                Tạo gói ôn tập 1 chạm
              </Button>
              <Button
                type="button"
                className="knowledge-heatmap__button--2"
                onClick={() => { setSelectedIds(new Set()); setPackTopicKey(""); }}
              >
                Bỏ chọn tất cả
              </Button>
            </div>
          )}

          {/* ── Kết quả gói vừa tạo (link mở bài cho giáo viên) ────── */}
          {lastPack && (
            <div className="knowledge-heatmap__layout--5 admin-flex-row admin-bg-surface admin-accent-surface">
              <CheckCircle2 className="knowledge-heatmap__check-circle2" />
              <span>
                Đã giao bài ôn tập cho <strong>{lastPack.studentCount} học sinh</strong> ({lastPack.questionCount} câu),
                nhắc ôn lại vào ngày{" "}
                {(lastPack.remindDates || []).map((iso) => formatDateVN(iso)).join(" và ")}.
              </span>
              <a
                className="knowledge-heatmap__link"
                href={`#/assignment/${lastPack.code}`}
                target="_blank"
                rel="noreferrer"
              >
                Mở bài (mã {lastPack.code})
              </a>
              <Button type="button" className="knowledge-heatmap__button--3" onClick={() => setLastPack(null)}>
                Đóng
              </Button>
            </div>
          )}

          {/* ── Ma trận nhiệt ─────────────────────────────────────── */}
          <div className="knowledge-heatmap__panel--3 admin-bg-surface">
            <table className="knowledge-heatmap__table">
              <thead>
                <tr>
                  <th className="knowledge-heatmap__header-cell admin-bg-surface">
                    Học sinh
                  </th>
                  {data.topics.map((t) => (
                    <th key={t.key} className="knowledge-heatmap__header-cell--2">
                      {t.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id} className="knowledge-heatmap__table-row">
                    <th className="knowledge-heatmap__header-cell--3 admin-bg-surface">
                      <label className="knowledge-heatmap__label--3 admin-flex-row">
                        <Input variant="plain" eventChange
                          type="checkbox"
                          className="knowledge-heatmap__field"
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
                        <td key={t.key} className="knowledge-heatmap__cell--6">
                          <Button
                            type="button"
                            className={`knowledge-heatmap__button--4 ${meta.cell}`}
                            onClick={() => setDetail({ student: s, topic: t, cell })}
                            title={`${s.name} — ${t.label}: ${meta.label}`}
                          >
                            {cell.level === "none" ? "—" : `${cell.accuracy}%`}
                          </Button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="knowledge-heatmap__text--6">
            Thời gian phản hồi trung bình chỉ tính từ các lượt làm có ghi thời gian từng câu (bài nộp và các ván
            game gần đây); ô hiện "—" nghĩa là chưa có dữ liệu thời gian cho ô đó.
          </p>

          {/* ── Chi tiết ô / chủ đề ───────────────────────────────── */}
          {detail && (
            <section className="knowledge-heatmap__section--2 admin-flex-row admin-bg-surface" aria-label="Chi tiết ô">
              <div className="knowledge-heatmap__layout--6 admin-flex-row">
                <h2 className="knowledge-heatmap__section-title">
                  {detail.student.name} — {detail.topic.label}
                </h2>
                <span className={`knowledge-heatmap__text--7 admin-pill ${LEVEL_META[detail.cell.level].cell}`}>
                  {LEVEL_META[detail.cell.level].label}
                </span>
                <Button type="button" className="knowledge-heatmap__button--5" onClick={() => setDetail(null)}>
                  Đóng
                </Button>
              </div>
              <dl className="knowledge-heatmap__grid">
                <div><dt className="knowledge-heatmap__text--5">Số câu đã làm</dt><dd className="knowledge-heatmap__text--8">{detail.cell.answered}</dd></div>
                <div><dt className="knowledge-heatmap__text--5">Trả lời đúng</dt><dd className="knowledge-heatmap__text--8">{detail.cell.correct} ({detail.cell.accuracy}%)</dd></div>
                <div><dt className="knowledge-heatmap__text--5">Số lượt làm</dt><dd className="knowledge-heatmap__text--8">{detail.cell.sessions}</dd></div>
                <div><dt className="knowledge-heatmap__text--5">Thời gian TB / câu</dt><dd className="knowledge-heatmap__text--8">{fmtSec(detail.cell.avgResponseSec)}</dd></div>
              </dl>

              <div className="knowledge-heatmap__layout--7 admin-flex-row">
                <Button
                  type="button"
                  className="knowledge-heatmap__button--6 admin-bg-surface admin-accent-surface"
                  onClick={() => selectByTopicLevel(detail.topic.key, ["red"])}
                >
                  Chọn học sinh vùng đỏ của chủ đề này
                </Button>
                <Button
                  type="button"
                  className="knowledge-heatmap__button--7 admin-bg-surface admin-accent-surface"
                  onClick={() => selectByTopicLevel(detail.topic.key, ["yellow"])}
                >
                  Chọn học sinh vùng vàng của chủ đề này
                </Button>
              </div>

              <div>
                <h3 className="knowledge-heatmap__subsection-title">Câu hỏi thuộc chủ đề này (cả lớp)</h3>
                {topicQuestions.length === 0 ? (
                  <p className="knowledge-heatmap__text--9">
                    Chưa có thống kê theo từng câu cho chủ đề này — thống kê từng câu có từ bài tập được giao
                    và các ván game gần đây; các ván game cũ chỉ lưu số tổng hợp theo ván.
                  </p>
                ) : (
                  <div className="knowledge-heatmap__block">
                    <table className="knowledge-heatmap__table--2">
                      <thead>
                        <tr className="knowledge-heatmap__table-row--2">
                          <th className="knowledge-heatmap__header-cell--4">Câu hỏi</th>
                          <th className="knowledge-heatmap__header-cell--4">Số lượt trả lời</th>
                          <th className="knowledge-heatmap__header-cell--4">Tỷ lệ làm sai</th>
                          <th className="knowledge-heatmap__header-cell--5">Thời gian TB</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topicQuestions.map((q) => (
                          <tr key={q.questionId} className="knowledge-heatmap__table-row--3">
                            <td className="knowledge-heatmap__cell--7">{q.content || "(không còn nội dung câu hỏi)"}</td>
                            <td className="knowledge-heatmap__cell--7">{q.attempts}</td>
                            <td className="knowledge-heatmap__cell--7">{q.wrongRate}% ({q.wrongCount} câu sai)</td>
                            <td className="knowledge-heatmap__cell--8">{fmtSec(q.avgTimeSec)}</td>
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
