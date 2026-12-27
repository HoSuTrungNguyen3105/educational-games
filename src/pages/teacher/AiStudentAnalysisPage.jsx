// pages/teacher/AiStudentAnalysisPage.jsx
//
// Trang phân tích kết quả học tập cho GIÁO VIÊN.
//
// Giáo viên tìm và chọn học sinh rồi xem báo cáo. Backend tự kiểm tra quyền: học sinh gửi
// studentId của người khác sẽ bị từ chối 403, không phải kiểm tra ở frontend.
//
// Mobile: tìm kiếm full-width, danh sách cuộn trong khung giới hạn chiều cao, nút bấm ≥ 44px.

import { enumLabel, ROLE_LABEL } from "../../lib/formatVi.js";
import { useEffect, useState } from "react";
import { Bot, CheckCircle2, Gamepad2, Star, Users } from "lucide-react";
import AiChatWidget from "../../components/ai/AiChatWidget.jsx";
import AiLearningAnalysisPanel from "../../components/ai/AiLearningAnalysisPanel.jsx";
import { Loader, StatGrid, Button, Input } from "../../components/ui";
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
    <div className="ai-student-analysis__block">
      <div>
        <h1 className="ai-student-analysis__title admin-flex-row">
          <Bot className="ai-student-analysis__bot" />
          Phân tích AI
        </h1>
        <p className="ai-student-analysis__text admin-muted-text">
          Số liệu do hệ thống tính từ ván đã được máy chủ chấm, phần nhận xét do AI diễn giải.
        </p>
      </div>

      <div className="ai-student-analysis__block--2 note-card">
        <form onSubmit={search} className="ai-student-analysis__form admin-flex-row">
          <label className="ai-student-analysis__label admin-flex-grow admin-min-width-zero">
            <span className="ai-student-analysis__text--2 admin-muted-text">
              Tìm học sinh
            </span>
            <Input variant="plain" eventChange
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tên hoặc tên đăng nhập…"
              enterKeyHint="search"
              className="ai-student-analysis__field note-card"
            />
          </label>
          <div className="ai-student-analysis__layout admin-flex-row">
            <Button variant="primary" onClick={search} disabled={busy} className="ai-student-analysis__primary-button admin-flex-grow">
              {busy ? "Đang tìm…" : "Tìm"}
            </Button>
            {selected && (
              <Button variant="ghost"
                onClick={() => {
                  setSelected(null);
                  setCandidates(null);
                }}
                className="ai-student-analysis__ghost-button admin-flex-grow"
              >
                Bỏ chọn
              </Button>
            )}
          </div>
        </form>

        {error && (
          <div className="ai-student-analysis__panel admin-border-ticket admin-bg-surface admin-accent-surface">
            <p className="ai-student-analysis__text--3">{error}</p>
          </div>
        )}

        {candidates && candidates.length === 0 && (
          <p className="ai-student-analysis__text--4 admin-muted-text">Không tìm thấy học sinh nào.</p>
        )}

        {candidates && candidates.length > 0 && (
          <ul className="ai-student-analysis__list">
            {candidates.map((u) => (
              <li key={u.id}>
                <Button
                  type="button"
                  onClick={() => setSelected(u)}
                  className={`ai-student-analysis__button note-card ${
                    selected?.id === u.id ? "ai-student-analysis__button--2" : "ai-student-analysis__button--3"
                  }`}
                >
                  <span className="ai-student-analysis__text--5">
                    {u.name || u.username}
                  </span>
                  <span className="ai-student-analysis__text--6 admin-muted-text">
                    {u.username} · {enumLabel(ROLE_LABEL, u.role)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!selected && (
        <div className="ai-student-analysis__block--2 note-card">
          <div className="ai-student-analysis__layout--2 admin-flex-row">
            <h2 className="ai-student-analysis__section-title">Tổng quan lớp</h2>
            <span className="ai-student-analysis__badge admin-bg-surface admin-accent-surface admin-pill">
              Toàn hệ thống · toàn thời gian
            </span>
          </div>

          {overviewError && (
            <p className="ai-student-analysis__text--7 admin-muted-text">Chưa đọc được tổng quan lớp: {overviewError}</p>
          )}
          {!overview && !overviewError && (
            <div className="ai-student-analysis__layout--3 admin-flex-row">
              <Loader label="Đang tổng hợp số liệu lớp..." />
            </div>
          )}
          {overview && overview.totalPlays === 0 && (
            <p className="ai-student-analysis__text--7 admin-muted-text">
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
                <div className="ai-student-analysis__block--3">
                  <h3 className="ai-student-analysis__subsection-title">Chủ đề yếu chung của lớp</h3>
                  <ul className="ai-student-analysis__list--2">
                    {overview.weakTopics.map((t, i) => (
                      <li key={`${t.label}-${i}`} className="ai-student-analysis__list-item admin-min-width-zero">
                        <div className="ai-student-analysis__layout--4 admin-flex-row">
                          <div className="ai-student-analysis__block--4 admin-min-width-zero">
                            <p className="ai-student-analysis__text--8">{t.label}</p>
                            <p className="ai-student-analysis__text--9 admin-muted-text">
                              {t.subject || "—"} · {t.plays} ván đã chấm · đúng {t.correctAnswers}/{t.questionsOffered} câu
                            </p>
                          </div>
                          <span className="ai-student-analysis__text--10 admin-muted-text">{t.accuracy}%</span>
                        </div>
                        <div className="ai-student-analysis__panel--2 admin-bg-surface admin-accent-surface admin-pill">
                          <div
                            className={`ai-student-analysis__panel--3 admin-pill ${
                              t.accuracy >= 80 ? "ai-student-analysis__panel--4 admin-bg-surface admin-accent-surface" : t.accuracy >= 60 ? "ai-student-analysis__panel--5 admin-bg-surface admin-accent-surface" : "ai-student-analysis__panel--6 admin-bg-surface admin-accent-surface"
                            }`}
                            style={{ width: `${Math.max(2, Math.min(100, t.accuracy))}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="ai-student-analysis__text--11 admin-muted-text">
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