import { IconBack, IconCheckCircle, IconUser } from '../../components/ui/index.js';
import { useState, useEffect, useCallback, useRef } from 'react';
import { assignmentService, gamePlayService } from '../../services/api.js';
import { loadMergedQuestionPool } from '../../lib/questionPool.js';
import { useUserAuthStore } from '../../stores/userAuth.store.js';
import { navigate } from '../../lib/router.js';
import { QuestionItem, AnswerArea } from '../../components/quiz/QuestionCard.jsx';
import ExamPlayer from '../../games/examination/ExamPlayer.jsx';
import { getExamTemplate } from '../../games/examination/templates.js';
import { Clock, TriangleAlert, CircleX, ChevronLeft, ChevronRight, Send, ArrowRight } from 'lucide-react';
import StudentPageHeader from "../../components/student/StudentPageHeader.jsx";
import { formatDateTimeVN } from "../../lib/formatVi.js";

const TIMER_WARN = 60;
const GUEST_STORAGE_KEY = 'edu_assignment_guest';

function saveGuestName(name, assignmentId) {
  localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify({ name, assignmentId }));
}
function clearGuestName() {
  localStorage.removeItem(GUEST_STORAGE_KEY);
}

function Header({ title, timeLeft, isExam, onBack, answeredCount, totalQuestions, hideProgress }) {
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  return (
    <div className="bg-white border-b border-gray-200 px-4 sm:px-6 pt-5 shrink-0 shadow-sm">
      <StudentPageHeader
        title={title}
        subtitle={!hideProgress ? `${answeredCount}/${totalQuestions} câu đã trả lời` : undefined}
        onBack={onBack}
        className="mb-3"
        actions={isExam && timeLeft !== null ? (
          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-sm font-bold ${timeLeft <= TIMER_WARN ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-700'}`}>
            <Clock className="w-4 h-4" />
            {timeLeft === 0 ? "Quá giờ" : formatTime(timeLeft)}
          </span>
        ) : null}
      />
    </div>
  );
}

function QuestionNavigator({ questions, answers, currentIdx, onSelect }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Câu hỏi</p>
      <div className="grid grid-cols-4 gap-2">
        {questions.map((q, idx) => {
          const answered = answers[q.id] != null && answers[q.id] !== '';
          const isCurrent = idx === currentIdx;
          return (
            <button key={q.id} onClick={() => onSelect(idx)}
              className={`aspect-square rounded-xl text-sm font-bold transition-all duration-150 ${
                isCurrent ? 'bg-amber-500 text-white shadow-md ring-2 ring-amber-300 scale-105' :
                answered ? 'bg-green-50 text-green-700 border-2 border-green-200 hover:bg-green-100' :
                'bg-gray-50 text-gray-400 border-2 border-gray-100 hover:border-gray-300 hover:text-gray-600'
              }`}>
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ResultView({ result, onBack, onRedo, canRedo, attemptInfo }) {
  const allSubs = result.submissions || [];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = allSubs[selectedIdx] || { submission: result.submission, detail: result.detail };
  const sub = current.submission;
  const detail = current.detail || [];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="max-w-lg w-full space-y-4">
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto">
            <IconCheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="font-display text-2xl font-bold text-gray-800">Nộp bài thành công!</h2>
          <div className="space-y-2">
            <p className="text-5xl font-display font-bold text-amber-500">{sub.score ?? 0}%</p>
            <p className="text-sm text-gray-500">
              {sub.correctCount}/{sub.totalQuestions} câu đúng
            </p>
            {attemptInfo && (
              <p className="text-xs text-gray-400">
                Lần {sub.attemptNumber || selectedIdx + 1}/{attemptInfo.maxAttempts === 0 ? '∞' : attemptInfo.maxAttempts}
              </p>
            )}
          </div>
        </div>

        {allSubs.length > 1 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Lịch sử ({allSubs.length} lần)</p>
            <div className="flex flex-wrap gap-2">
              {allSubs.map((item, idx) => {
                const s = item.submission;
                const isActive = idx === selectedIdx;
                return (
                  <button key={s.id} onClick={() => setSelectedIdx(idx)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                      isActive ? 'bg-amber-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}>
                    Lần {s.attemptNumber || idx + 1}: {s.score ?? 0}%
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {detail.length > 0 && (
          <div className="space-y-3">
            {detail.map((d, idx) => (
              <div key={d.questionId || idx}
                className={`p-4 rounded-2xl border-2 ${d.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                <p className="text-sm font-medium text-gray-800 mb-2">
                  <span className="font-bold">{idx + 1}.</span> {d.question}
                </p>
                <div className="text-sm space-y-1">
                  <p className={d.isCorrect ? 'text-green-600' : 'text-red-600'}>
                    Đáp án của bạn: <span className="font-semibold">{d.userAnswer || '(chưa trả lời)'}</span>
                    {d.isCorrect ? <IconCheckCircle className="inline w-4 h-4 ml-1" /> : <CircleX className="inline w-4 h-4 ml-1" />}
                  </p>
                  {!d.isCorrect && d.correctAnswer && (
                    <p className="text-green-600">
                      Đáp án đúng: <span className="font-semibold">{d.correctAnswer}</span>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          {canRedo && (
            <button onClick={onRedo}
              className="flex-1 py-3.5 bg-gray-100 text-gray-700 rounded-2xl font-semibold hover:bg-gray-200 transition">
              Làm lại
            </button>
          )}
          <button onClick={onBack}
            className={`${canRedo ? 'flex-1' : 'w-full'} py-3.5 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition shadow-md`}>
            Về trang chủ
          </button>
        </div>
      </div>
    </div>
  );
}

function GuestNameForm({ assignmentTitle, onSubmit, loading, timedExam }) {
  const [name, setName] = useState('');
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="w-full max-w-sm">
        <button
          onClick={() => navigate('/')}
          className="group text-sm text-gray-500 hover:text-gray-700 transition inline-flex items-center gap-2 mb-6"
        >
          <IconBack className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
          Về trang chủ
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
            <IconUser className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="font-display text-2xl font-bold text-gray-800">Nhập tên để bắt đầu</h1>
          {assignmentTitle && (
            <p className="text-sm text-gray-500 mt-2">{assignmentTitle}</p>
          )}
        </div>

        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-6 space-y-4">
          <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSubmit(name.trim()); }} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Tên của bạn</label>
              <input value={name} onChange={e => setName(e.target.value)}
                className="w-full text-center text-lg font-medium px-4 py-4 rounded-2xl border-2 border-gray-200 bg-gray-50 text-gray-800 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
                placeholder="Nguyễn Văn A" autoFocus />
            </div>

            <button type="submit" disabled={loading || !name.trim()}
              className="w-full py-4 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-md">
              <Send className="w-5 h-5" />
              {/* Bài thi tính giờ còn một màn hình giới thiệu nữa mới thật sự bắt đầu */}
              {loading ? 'Đang tải...' : timedExam ? 'Tiếp tục' : 'Bắt đầu làm bài'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * Màn hình giới thiệu của BÀI THI TÍNH GIỜ — cổng trước khi bắt đầu.
 * Trước khi học sinh bấm nút ở màn này: chưa gọi API start, chưa có đồng hồ
 * đếm ngược, chưa mount ExamPlayer. peek (chỉ đọc) cho biết đây là lần làm
 * mới hay đang làm dở để đổi nhãn nút + hiện thời gian còn lại.
 */
function ExamIntro({ assignment, questionCount, peek, starting, onStart }) {
  const isResume = peek?.status === 'IN_PROGRESS';
  const remaining = peek?.remainingTime;
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate('/')}
          className="group text-sm text-gray-500 hover:text-gray-700 transition inline-flex items-center gap-2 mb-6"
        >
          <IconBack className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
          Về trang chủ
        </button>

        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
              <Clock className="w-8 h-8 text-amber-500" />
            </div>
            <h1 className="font-display text-2xl font-bold text-gray-800">{assignment.title}</h1>
            {assignment.description && (
              <p className="text-sm text-gray-500">{assignment.description}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50 rounded-2xl p-4 text-center">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Thời lượng</p>
              <p className="text-lg font-bold text-gray-800">{assignment.examDuration} phút</p>
            </div>
            <div className="bg-amber-50 rounded-2xl p-4 text-center">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Số câu hỏi</p>
              <p className="text-lg font-bold text-gray-800">{questionCount} câu</p>
            </div>
          </div>

          {isResume && (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-2xl px-4 py-3 text-sm font-medium">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Bạn đang làm dở bài này — thời gian còn lại: <span className="font-bold font-mono">{formatTime(remaining ?? 0)}</span></span>
            </div>
          )}

          <ul className="text-sm text-gray-600 space-y-2.5">
            <li className="flex gap-2.5">
              <Clock className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
              Đồng hồ chỉ bắt đầu chạy khi bạn bấm nút bên dưới — hãy đọc kỹ đề trước khi bắt đầu.
            </li>
            <li className="flex gap-2.5">
              <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
              Hết giờ, hệ thống sẽ tự động nộp bài với những câu đã trả lời.
            </li>
            <li className="flex gap-2.5">
              <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
              Không tắt trang hay rời khỏi trang trong lúc làm bài.
            </li>
          </ul>

          <button onClick={onStart} disabled={starting}
            className="w-full py-4 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-md">
            <Send className="w-5 h-5" />
            {starting ? 'Đang tải...' : isResume ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AssignmentTake({ code: codeOrId }) {
  const user = useUserAuthStore(s => s.user);
  const [assignment, setAssignment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [submission, setSubmission] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const timerRef = useRef(null);
  const [resolved, setResolved] = useState(false);
  const [guestName, setGuestName] = useState(null);
  const isGuest = !user && guestName;
  // Cổng bắt đầu cho bài thi tính giờ: `started` chỉ thành true sau khi học
  // sinh bấm nút ở màn hình giới thiệu (hoặc peek báo đã nộp → vào thẳng kết
  // quả). peek: undefined = chưa peek, null = chưa từng bắt đầu.
  const [started, setStarted] = useState(false);
  const [peek, setPeek] = useState(undefined);
  const [preview, setPreview] = useState(null);
  const isAdmin = user?.role === 'admin';
  const [peeking, setPeeking] = useState(false);
  const startingRef = useRef(false);
  const assignmentRef = useRef(null);
  const answersRef = useRef({});
  const submissionRef = useRef(null);
  const guestNameRef = useRef(null);
  const submittedRef = useRef(false);
  const submittingRef = useRef(false);
  const submittedToServerRef = useRef(false);
  const doSubmitNowRef = useRef(null);
  const isTimedExam = !!(assignment?.isExam && assignment?.examDuration);

  assignmentRef.current = assignment;
  guestNameRef.current = guestName;

  useEffect(() => {
    if (!codeOrId) return;
    if (isAdmin) { loadAdminPreview(); return () => { if (timerRef.current) clearInterval(timerRef.current); }; }
    resolveAssignment();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [codeOrId, isAdmin]);

  // Admin mở link bài giao: xem nội dung + đáp án ở chế độ chỉ đọc,
  // không gọi start/submit (backend cũng chặn admin ở hai đường đó).
  async function loadAdminPreview() {
    setLoading(true);
    setError('');
    try {
      const data = await assignmentService.preview(codeOrId);
      if (!data?.assignment) { setError('Không tìm thấy bài tập'); return; }
      setPreview(data);
      setAssignment(data.assignment);
      setResolved(true);
    } catch (err) { setError(err.message || 'Không tìm thấy bài tập'); }
    finally { setLoading(false); }
  }

  async function resolveAssignment() {
    setLoading(true);
    setError('');
    try {
      const a = await assignmentService.resolve(codeOrId);
      if (!a || !a.id) { setError('Không tìm thấy bài tập'); setLoading(false); return; }
      setAssignment(a);
      setResolved(true);
    } catch (err) { setError(err.message || 'Không tìm thấy bài tập'); }
    setLoading(false);
  }

  // Mẫu đề thi (templateId) do giáo viên chọn lúc giao bài, nằm trong bundle nên
  // không cần gọi API. Không có templateId → form trắc nghiệm React bên dưới.
  const templateId = assignment?.templateId || null;
  const template = getExamTemplate(templateId);
  const examMode = !!template && questions.length > 0;

  // Interval hết giờ tạo ở render trước, nên cần ref để biết hiện là chế độ nào.
  const examModeRef = useRef(false);
  examModeRef.current = examMode;
  const examRef = useRef(null);
  const examSubmittingRef = useRef(false);

  useEffect(() => {
    if (resolved && user && assignment && !isAdmin) { clearGuestName(); gateOrInit(assignment.id, null); }
  }, [resolved, user, assignment]);

  useEffect(() => {
    if (resolved && !user && guestName && assignment) { gateOrInit(assignment.id, guestName); }
  }, [resolved, guestName, assignment]);

  /**
   * Điểm vào duy nhất sau khi resolve xong:
   * - Bài tập thường (không tính giờ): khởi tạo ngay như trước, không thêm click.
   * - Bài thi tính giờ: CHỈ peek (endpoint đọc, không tạo submission) rồi dừng
   *   ở màn hình giới thiệu — API start + đồng hồ đếm ngược chỉ chạy khi học
   *   sinh bấm Bắt đầu/Tiếp tục (handleStartExam). Đang làm dở (IN_PROGRESS)
   *   cũng dừng ở intro với nút Tiếp tục. Riêng bài đã nộp (SUBMITTED) thì nạp
   *   thẳng kết quả như cũ — KHÔNG gọi start, vì start khi còn lượt sẽ âm thầm
   *   tạo lượt làm mới và đồng hồ lại chạy trước khi học sinh sẵn sàng.
   */
  async function gateOrInit(assignmentId, name) {
    if (!(assignment.isExam && assignment.examDuration)) { initAssignment(assignmentId); return; }
    setPeeking(true);
    try {
      const p = await assignmentService.getMySubmission(assignmentId, { guestName: name }).catch(() => null);
      if (p?.status === 'SUBMITTED') {
        const existing = await assignmentService.getResult(assignmentId, { guestName: name, showCorrectAnswer: true }).catch(() => null);
        if (existing) { setResult(existing); submittedRef.current = true; setSubmitted(true); setStarted(true); return; }
        // Không nạp được kết quả (hiếm) → rơi xuống intro để học sinh chủ động.
      }
      setPeek(p || null);
    } finally { setPeeking(false); }
  }

  function handleStartExam() {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarted(true);
    initAssignment(assignment.id);
  }

  async function handleGuestSubmit(name) {
    setGuestName(name);
    saveGuestName(name, assignment?.id);
  }

  async function initAssignment(assignmentId) {
    setLoading(true);
    setError('');
    try {
      const sub = await assignmentService.start(assignmentId, { guestName: guestNameRef.current });
      submissionRef.current = sub;
      submittedToServerRef.current = sub?.status === 'SUBMITTED';
      setSubmission(sub);

      if (sub?.status === 'SUBMITTED') {
        const existing = await assignmentService.getResult(assignmentId, { guestName: guestNameRef.current, showCorrectAnswer: true }).catch(() => null);
        if (existing) { setResult(existing); submittedRef.current = true; setSubmitted(true); return; }
      }

      const qIds = assignment.questionIds || [];
      if (qIds.length) {
        try {
          // Bài mới chọn câu hỏi từ Ngân hàng câu hỏi, bài cũ từ pool game —
          // helper gộp cả hai nguồn (và lược đáp án đúng của câu bank, việc
          // chấm điểm do server làm).
          const allQ = await loadMergedQuestionPool({ ids: qIds, stripBankAnswers: true });
          setQuestions(allQ.filter(q => q && q.id && qIds.includes(q.id)));
        } catch { /* ignore */ }
      }

      if (assignment.isExam && assignment.examDuration && sub) {
        const remaining = sub.remainingTime ?? Math.max(0, assignment.examDuration * 60 - Math.floor((Date.now() - new Date(sub.startedAt).getTime()) / 1000));
        setTimeLeft(remaining);
        // Hết giờ: chế độ đề thi nộp qua iframe, ngược lại nộp form như cũ.
        const timeoutSubmit = () => {
          if (examModeRef.current) examRef.current?.forceSubmit();
          else doSubmitNowRef.current?.();
        };
        // remaining === 0 ở đây nghĩa là submission IN_PROGRESS của lần trước đã
        // quá giờ (mở lại sau khi bỏ dở), KHÔNG phải hết giờ trong lúc làm bài.
        // Bản cũ gọi timeoutSubmit() rồi return: examRef.current còn null nên không
        // nộp được gì, và return bỏ qua setLoading(false) → trang quay "Đang tải
        // bài tập..." mãi, không vào được đề. Server cố tình không chặn nộp quá giờ
        // (ghi overtimeSec) nên ở đây cho học sinh làm tiếp và nộp bình thường.
        if (remaining <= 0) return;
        if (timerRef.current) clearInterval(timerRef.current);
        const intervalId = setInterval(() => {
          setTimeLeft(prev => {
            const next = prev - 1;
            if (next <= 0) { clearInterval(intervalId); timeoutSubmit(); return 0; }
            return next;
          });
        }, 1000);
        timerRef.current = intervalId;
      }
    } catch (err) { setError(err.message); }
    // setLoading trong finally: các nhánh return ở trên (đã nộp / quá giờ) cũng
    // phải tắt được loading, nếu không trang kẹt ở "Đang tải bài tập...".
    finally { setLoading(false); }
  }

  const doSubmitNow = useCallback(async () => {
    if (submittedRef.current || submittingRef.current) return false;
    const currentAssignment = assignmentRef.current;
    const submissionId = submissionRef.current?.id;
    if (!currentAssignment?.id || !submissionId) {
      setSubmitError('Chưa tìm thấy lượt làm bài để nộp. Bé bấm “Thử nộp lại” sau vài giây nhé.');
      return false;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    setConfirmSubmit(false);
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      if (!submittedToServerRef.current) {
        const answerList = Object.entries(answersRef.current).map(([questionId, value]) => ({ questionId, value }));
        await assignmentService.submit(currentAssignment.id, submissionId, answerList, { guestName: guestNameRef.current });
        submittedToServerRef.current = true;
      }
      const full = await assignmentService.getResult(currentAssignment.id, { guestName: guestNameRef.current, showCorrectAnswer: true });
      setResult(full);
      submittedRef.current = true;
      setSubmitted(true);
      return true;
    } catch (err) {
      setSubmitted(false);
      setSubmitError(submittedToServerRef.current
        ? 'Bài đã nộp nhưng chưa tải được kết quả. Bé bấm “Thử nộp lại” để tải kết quả nhé.'
        : (err?.message || 'Chưa nộp được bài do lỗi mạng. Đáp án vẫn còn, bé bấm “Thử nộp lại” nhé.'));
      return false;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);
  doSubmitNowRef.current = doSubmitNow;

  function setAnswer(questionId, value) {
    answersRef.current = { ...answersRef.current, [questionId]: value };
    setAnswers(answersRef.current);
  }

  /**
   * ExamPlayer thu thập xong đáp án trong iframe → nộp lên server chấm.
   * Trả về {score, max} để iframe chạy animation theo điểm thật; bảng kết quả
   * React chỉ hiện sau khi iframe báo `exam-done` (handleExamDone).
   */
  const handleExamFinish = useCallback(async ({ answers, playId, timeUsed }) => {
    if (examSubmittingRef.current || submitted) throw new Error('Bài đã được nộp');
    examSubmittingRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const submissionId = submissionRef.current?.id;
      if (!submissionId) throw new Error('Không tìm thấy submission');

      const graded = await assignmentService.submit(assignmentRef.current.id, submissionId, answers, { guestName: guestNameRef.current });

      // Ghi result + cấp XP (chỉ khi đã đăng nhập; khách thì bỏ qua).
      if (user) {
        try {
          await gamePlayService.recordAssignment({
            submissionId,
            playId,
            gameScore: graded?.score,
            timeUsed: timeUsed || undefined,
          });
        } catch (e) {
          console.error('[AssignmentTake] Ghi result thất bại:', e);
        }
      }

      const full = await assignmentService.getResult(assignmentRef.current.id, { guestName: guestNameRef.current, showCorrectAnswer: true });
      setResult(full);
      return { score: graded?.correctCount ?? 0, max: graded?.totalQuestions ?? answers.length };
    } finally {
      examSubmittingRef.current = false;
    }
  }, [submitted, user]);

  const handleExamDone = useCallback(() => { submittedRef.current = true; setSubmitted(true); }, []);

  const answeredCount = Object.values(answers).filter(v => v != null && v !== '').length;

  if (loading && !resolved) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-amber-300 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Đang tải...</p>
      </div>
    </div>
  );

  if (error && !assignment) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
          <TriangleAlert className="w-8 h-8 text-red-500" />
        </div>
        <p className="font-medium text-red-500">{error}</p>
        <button onClick={() => navigate('/')} className="px-6 py-3 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition shadow-md">Về trang chủ</button>
      </div>
    </div>
  );

  if (isAdmin && preview) {
    const a = preview.assignment;
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4 sm:p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-5 sm:p-6 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-xs font-bold">Admin · Chỉ xem — không nộp bài được</span>
            <h1 className="text-2xl font-extrabold text-gray-800">{a.title || 'Bài tập'}</h1>
            {a.description && <p className="text-sm text-gray-600">{a.description}</p>}
            <p className="text-sm text-gray-500">
              {a.subject ? `Môn: ${a.subject} · ` : ''}{preview.questions.length} câu hỏi
              {a.isExam ? ` · Bài thi${a.examDuration ? ` ${a.examDuration} phút` : ''}` : ''}
              {a.deadline ? ` · Hạn nộp: ${formatDateTimeVN(a.deadline)}` : ''}
              {a.status && a.status !== 'ACTIVE' ? ` · Trạng thái: ${a.status}` : ''}
            </p>
          </div>
          {preview.questions.map((q, idx) => (
            <div key={q.id || idx} className="bg-white rounded-3xl shadow-sm border border-gray-200 p-5 sm:p-6 space-y-3">
              <p className="font-bold text-gray-800">Câu {idx + 1}. {q.content}</p>
              {q.options?.length > 0 && (
                <ul className="space-y-2">
                  {q.options.map((opt, oi) => {
                    const isCorrect = q.correctAnswer != null && String(opt) === String(q.correctAnswer);
                    return (
                      <li key={oi} className={`px-4 py-2.5 rounded-2xl border text-sm ${isCorrect ? 'bg-green-50 border-green-300 text-green-800 font-semibold' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
                        {String.fromCharCode(65 + oi)}. {opt}{isCorrect ? ' ✓ Đáp án đúng' : ''}
                      </li>
                    );
                  })}
                </ul>
              )}
              {(!q.options?.length && q.correctAnswer != null) && (
                <p className="text-sm text-green-700 font-semibold">Đáp án đúng: {String(q.correctAnswer)}</p>
              )}
              {q.explanation && <p className="text-sm text-gray-500">Giải thích: {q.explanation}</p>}
            </div>
          ))}
          {preview.questions.length === 0 && (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 text-center text-gray-500">Bài này chưa có câu hỏi nào.</div>
          )}
          <button onClick={() => navigate('/dashboard')} className="px-6 py-3 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition shadow-md">Về Dashboard</button>
        </div>
      </div>
    );
  }

  if (resolved && !user && !guestName && assignment) {
    return <GuestNameForm assignmentTitle={assignment.title} onSubmit={handleGuestSubmit} loading={loading} timedExam={isTimedExam} />;
  }

  // Bài thi tính giờ mà học sinh chưa bấm Bắt đầu → màn hình giới thiệu.
  // Tới đây thì: chưa gọi API start, chưa tạo interval đếm ngược, chưa mount
  // ExamPlayer — đồng hồ chỉ chạy sau sự kiện bấm nút (handleStartExam).
  if (isTimedExam && !started) {
    if (peeking || peek === undefined) return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-300 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Đang tải bài tập...</p>
        </div>
      </div>
    );
    return (
      <ExamIntro
        assignment={assignment}
        questionCount={(assignment.questionIds || []).length}
        peek={peek}
        starting={loading}
        onStart={handleStartExam}
      />
    );
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-amber-300 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Đang tải bài tập...</p>
      </div>
    </div>
  );

  if (error && !submission) return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
          <TriangleAlert className="w-8 h-8 text-red-500" />
        </div>
        <p className="font-medium text-red-500">{error}</p>
        <button onClick={() => navigate('/')} className="px-6 py-3 bg-amber-500 text-white rounded-2xl font-semibold hover:bg-amber-600 transition shadow-md">Về trang chủ</button>
      </div>
    </div>
  );

  if (submitted && result) {
    const maxAttempts = result.maxAttempts ?? assignment?.maxAttempts ?? 1;
    const submittedCount = result.submittedCount ?? 0;
    const canRedo = maxAttempts === 0 || submittedCount < maxAttempts;
    return (
      <ResultView
        result={result}
        onBack={() => { clearGuestName(); navigate('/'); }}
        onRedo={() => {
          submittedRef.current = false;
          submittedToServerRef.current = false;
          submissionRef.current = null;
          answersRef.current = {};
          setSubmitted(false);
          setSubmitError('');
          setResult(null);
          setSubmission(null);
          setAnswers({});
          setCurrentIdx(0);
          initAssignment(assignment.id);
        }}
        canRedo={canRedo}
        attemptInfo={{ attemptNumber: result.submission?.attemptNumber || 1, maxAttempts }}
      />
    );
  }

  const currentQuestion = questions[currentIdx];

  // ── Chế độ ĐỀ THI THEO MẪU: chạy HTML trong iframe, server chấm đáp án ──
  // iframe tự điều khiển câu hỏi/animation; app giữ header và nộp bài.
  if (examMode) {
    return (
      /* Chiều cao phải XÁC ĐỊNH (height, không phải min-height): #root chỉ có
         min-height:100vh nên cột flex bên dưới không tính được 100% cho iframe,
         iframe bị bóp về chiều cao mặc định → mất phần dưới của đề thi.
         h-screen là bản dự phòng cho trình duyệt chưa hỗ trợ dvh. */
      <div
        className="h-screen flex flex-col overflow-hidden bg-paper"
        style={{ height: "100dvh" }}
      >
        <Header
          title={assignment?.title}
          timeLeft={timeLeft}
          isExam={assignment?.isExam}
          onBack={() => navigate('/')}
          hideProgress
        />
        <div className="flex-1 flex flex-col min-h-0">
          <ExamPlayer
            key={`${templateId}-${submission?.id || ''}`}
            ref={examRef}
            templateId={templateId}
            questions={questions}
            playerName={user?.name || guestName || 'Học sinh'}
            title={assignment?.title}
            onFinish={handleExamFinish}
            onExamDone={handleExamDone}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50/50 via-orange-50/30 to-yellow-50/50">
      <Header
        title={assignment?.title}
        timeLeft={timeLeft}
        isExam={assignment?.isExam}
        onBack={() => navigate('/')}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
      />

      <div className="flex-1 flex overflow-hidden w-full w-full">
        {/* Desktop sidebar */}
        <div className="hidden lg:block w-64 shrink-0 p-4">
          <div className="sticky top-4 space-y-4">
            <QuestionNavigator questions={questions} answers={answers} currentIdx={currentIdx} onSelect={setCurrentIdx} />
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Tiến độ</p>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }} />
              </div>
              <p className="text-sm font-semibold text-gray-700">{answeredCount}/{questions.length} câu</p>
              {isGuest && <p className="text-xs text-amber-500 mt-2">{guestName}</p>}
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          <div className="flex-1 p-4 lg:p-8">
            {submitError && (
              <div className="max-w-2xl mx-auto mb-4 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                <span className="flex-1">{submitError}</span>
                <button onClick={() => doSubmitNow()} disabled={submitting}
                  className="shrink-0 rounded-xl bg-red-500 px-4 py-2 font-semibold text-white hover:bg-red-600 disabled:opacity-50">
                  {submitting ? 'Đang nộp...' : 'Thử nộp lại'}
                </button>
              </div>
            )}
            {currentQuestion ? (
              <div className="max-w-2xl mx-auto">
                <QuestionItem question={currentQuestion} index={currentIdx} total={questions.length} />
                <AnswerArea question={currentQuestion} value={answers[currentQuestion.id]} onChange={v => setAnswer(currentQuestion.id, v)} />
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">Chưa có câu hỏi</div>
            )}
          </div>

          {/* Mobile question strip */}
          <div className="lg:hidden px-4 pb-3">
            <div className="flex items-center gap-2 overflow-x-auto py-2 scrollbar-hide">
              {questions.map((q, idx) => {
                const answered = answers[q.id] != null && answers[q.id] !== '';
                return (
                  <button key={q.id} onClick={() => setCurrentIdx(idx)}
                    className={`w-11 h-11 rounded-xl text-sm font-bold shrink-0 transition-all duration-150 ${
                      idx === currentIdx ? 'bg-amber-500 text-white shadow-md ring-2 ring-amber-300 scale-105' :
                      answered ? 'bg-green-100 text-green-700 border-2 border-green-200' :
                      'bg-gray-100 text-gray-400 border-2 border-gray-200 hover:border-gray-300'
                    }`}>
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-white border-t border-gray-200 px-4 lg:px-6 py-3 shrink-0 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))} disabled={currentIdx === 0}
              className="p-2.5 rounded-xl bg-gray-100 text-gray-500 hover:bg-gray-200 transition disabled:opacity-30 disabled:hover:bg-gray-100">
              <IconBack className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-gray-500 min-w-[60px] text-center">{currentIdx + 1} / {questions.length}</span>
            <button onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))} disabled={currentIdx === questions.length - 1}
              className="p-2.5 rounded-xl bg-gray-100 text-gray-500 hover:bg-gray-200 transition disabled:opacity-30 disabled:hover:bg-gray-100">
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {confirmSubmit ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-500">Xác nhận nộp?</span>
                <button onClick={() => doSubmitNow()} disabled={submitting}
                className="px-6 py-2.5 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition shadow-sm disabled:opacity-50">
                {submitting ? 'Đang nộp...' : 'Nộp bài'}
              </button>
              <button onClick={() => setConfirmSubmit(false)}
                className="px-4 py-2.5 bg-gray-100 text-gray-600 rounded-xl font-medium hover:bg-gray-200 transition">
                Hủy
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmSubmit(true)} disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-amber-500 text-white rounded-xl font-semibold hover:bg-amber-600 transition shadow-md disabled:opacity-50">
              <Send className="w-4 h-4" />
              {submitting ? 'Đang nộp...' : `Nộp bài (${answeredCount}/${questions.length})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
