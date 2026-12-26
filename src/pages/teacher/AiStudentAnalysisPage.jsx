// pages/teacher/AiStudentAnalysisPage.jsx
//
// Trang phân tích kết quả học tập cho GIÁO VIÊN.
//
// Giáo viên tìm và chọn học sinh rồi xem báo cáo. Backend tự kiểm tra quyền: học sinh gửi
// studentId của người khác sẽ bị từ chối 403, không phải kiểm tra ở frontend.
//
// Mobile: tìm kiếm full-width, danh sách cuộn trong khung giới hạn chiều cao, nút bấm ≥ 44px.

import { useEffect, useState } from "react";
import { Bot, CheckCircle2, Gamepad2, Star, Users } from "lucide-react";
import AiChatWidget from "../../components/ai/AiChatWidget.jsx";
import AiLearningAnalysisPanel from "../../components/ai/AiLearningAnalysisPanel.jsx";
import { GhostButton, Loader, PrimaryButton, StatGrid } from "../../components/ui";
import { getClassOverview } from "../../services/aiApi.js";
import { userService } from "../../services/api.js";

export default function AiStudentAnalysisPage() {
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  // Tổng quan lớp — hiện khi CHƯA chọn học sinh. Số liệu hệ thống tính từ
  // lượt chơi thật qua GET /api/ai/class-overview (không phải AI diễn giải).
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getClassOverview()
      .then((d) => { if (!cancelled) setOverview(d); })
      .catch((e) => { if (!cancelled) setOverviewError(e?.message || "Không đọc được tổng quan lớp."); });
    return () => { cancelled = true; };
  }, []);

  async function search(e) {
    e?.preventDefault();
    const q = String(query || "").trim();
    if (q.length < 2) {
      setError("Nhập ít nhất 2 ký tự để tìm học sinh.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      setCandidates((await userService.search(q)) || []);
    } catch (e2) {
      setError(e2?.message || "Không tìm được danh sách học sinh.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edu-space-y-4 edu-sm-space-y-6 edu-pb-24">
      <div>
        <h1 className="edu-font-display edu-text-2xl edu-sm-text-3xl edu-text-ink edu-flex edu-items-center edu-gap-2">
          <Bot className="edu-w-6 edu-h-6 edu-text-teal" />
          Phân tích AI
        </h1>
        <p className="edu-text-sm edu-text-8a7c63 edu-mt-1-cc2c9a">
          Số liệu do hệ thống tính từ ván đã được máy chủ chấm, phần nhận xét do AI diễn giải.
        </p>
      </div>

      <div className="note-card edu-p-4 edu-sm-p-5 edu-lg-p-6">
        <form onSubmit={search} className="edu-flex edu-flex-col edu-sm-flex-row edu-sm-items-end edu-gap-3">
          <label className="edu-flex-1 edu-min-w-0-179d12 edu-block">
            <span className="edu-block edu-text-11px edu-font-mono edu-uppercase edu-text-8a7c63 edu-mb-1">
              Tìm học sinh
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tên hoặc tên đăng nhập…"
              enterKeyHint="search"
              className="edu-w-full note-card edu-px-4 edu-py-2-5 edu-text-base edu-sm-text-sm edu-border-ink-10 edu-focus-border-ticket"
            />
          </label>
          <div className="edu-flex edu-gap-3 edu-shrink-0">
            <PrimaryButton onClick={search} disabled={busy} className="edu-flex-1 edu-sm-flex-none">
              {busy ? "Đang tìm…" : "Tìm"}
            </PrimaryButton>
            {selected && (
              <GhostButton
                onClick={() => {
                  setSelected(null);
                  setCandidates(null);
                }}
                className="edu-flex-1 edu-sm-flex-none"
              >
                Bỏ chọn
              </GhostButton>
            )}
          </div>
        </form>

        {error && (
          <div className="edu-mt-3 edu-rounded-xl edu-bg-ticket-10 edu-border edu-border-ticket-20 edu-px-3 edu-py-2">
            <p className="edu-text-xs edu-text-ticket edu-break-words">{error}</p>
          </div>
        )}

        {candidates && candidates.length === 0 && (
          <p className="edu-mt-4 edu-text-sm edu-text-8a7c63">Không tìm thấy học sinh nào.</p>
        )}

        {candidates && candidates.length > 0 && (
          <ul className="edu-mt-4 edu-space-y-2 edu-max-h-64 edu-sm-max-h-72 edu-overflow-y-auto edu-overscroll-contain">
            {candidates.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => setSelected(u)}
                  className={`edu-w-full edu-text-left note-card edu-px-4 edu-py-3 edu-min-h-44px edu-transition edu-hover-border-gold-60 ${
                    selected?.id === u.id ? "edu-border-gold edu-ring-2 edu-ring-gold-25" : "edu-border-ink-10"
                  }`}
                >
                  <span className="edu-font-semibold edu-text-ink edu-text-sm edu-break-words">
                    {u.name || u.username}
                  </span>
                  <span className="edu-text-11px edu-text-8a7c63 edu-font-mono edu-ml-2 edu-break-all">
                    {u.username} · {u.role}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!selected && (
        <div className="note-card edu-p-4 edu-sm-p-5 edu-lg-p-6">
          <div className="edu-flex edu-items-center edu-justify-between edu-gap-2 edu-mb-4">
            <h2 className="edu-font-display edu-text-lg edu-sm-text-xl edu-text-ink">Tổng quan lớp</h2>
            <span className="edu-text-10px edu-font-mono edu-uppercase edu-text-teal edu-bg-teal-10 edu-border edu-border-teal-20 edu-rounded-full edu-px-2-5 edu-py-1 edu-shrink-0">
              Toàn hệ thống · toàn thời gian
            </span>
          </div>

          {overviewError && (
            <p className="edu-text-sm edu-text-8a7c63">Chưa đọc được tổng quan lớp: {overviewError}</p>
          )}
          {!overview && !overviewError && (
            <div className="edu-flex edu-justify-center edu-py-6">
              <Loader label="Đang tổng hợp số liệu lớp..." />
            </div>
          )}
          {overview && overview.totalPlays === 0 && (
            <p className="edu-text-sm edu-text-8a7c63">
              Chưa có ván đã chấm nào được ghi nhận — khi học sinh hoàn thành ván được máy chủ chấm, tổng quan sẽ hiện ở đây.
            </p>
          )}
          {overview && overview.totalPlays > 0 && (
            <>
              <StatGrid
                stats={[
                  { icon: <Users />, value: `${overview.studentsWithData}/${overview.totalStudents}`, label: "học sinh có ván đã chấm / tổng học sinh" },
                  { icon: <Gamepad2 />, value: overview.totalPlays, label: "ván đã chấm" },
                  { icon: <CheckCircle2 />, value: `${overview.accuracy}%`, label: "tỷ lệ câu đúng chung" },
                  { icon: <Star />, value: Math.round(overview.averageScore), label: "điểm TB mỗi ván đã chấm" },
                ]}
              />

              {overview.weakTopics?.length > 0 && (
                <div className="edu-mt-5">
                  <h3 className="edu-font-display edu-text-base edu-text-ink edu-mb-3">Chủ đề yếu chung của lớp</h3>
                  <ul className="edu-space-y-3">
                    {overview.weakTopics.map((t, i) => (
                      <li key={`${t.label}-${i}`} className="edu-min-w-0-179d12">
                        <div className="edu-flex edu-items-end edu-justify-between edu-gap-3 edu-mb-1">
                          <div className="edu-min-w-0-179d12">
                            <p className="edu-text-sm edu-font-semibold edu-text-ink edu-truncate">{t.label}</p>
                            <p className="edu-text-11px edu-text-8a7c63 edu-font-mono edu-truncate">
                              {t.subject || "—"} · {t.plays} ván đã chấm · đúng {t.correctAnswers}/{t.questionsOffered} câu
                            </p>
                          </div>
                          <span className="edu-shrink-0 edu-text-11px edu-font-mono edu-text-8a7c63">{t.accuracy}%</span>
                        </div>
                        <div className="edu-h-2 edu-bg-ink-5 edu-rounded-full edu-overflow-hidden">
                          <div
                            className={`edu-h-full edu-rounded-full edu-transition-all edu-duration-700 ${
                              t.accuracy >= 80 ? "edu-bg-teal" : t.accuracy >= 60 ? "edu-bg-gold" : "edu-bg-ticket"
                            }`}
                            style={{ width: `${Math.max(2, Math.min(100, t.accuracy))}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="edu-text-11px edu-text-8a7c63 edu-mt-3">
                    Chỉ gồm chủ đề có từ 5 câu hỏi trở lên, tính từ ván đã chấm toàn thời gian của toàn hệ thống. Tỷ lệ câu đúng chung khác TB độ chính xác từng ván ở Tổng quan. Chọn một học sinh ở trên để xem phân tích chi tiết.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {selected && (
        <AiLearningAnalysisPanel
          studentId={selected.id}
          studentLabel={selected.name || selected.username}
        />
      )}

      <AiChatWidget title="Trợ lý AI — hỗ trợ soạn câu hỏi" />
    </div>
  );
}