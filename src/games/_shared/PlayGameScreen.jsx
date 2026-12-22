import { useEffect, useRef, useState } from 'react'
import { useTemplate } from '../../lib/hooks.js'
import { TemplateThumb } from '../../components/ui'
import AiExplainTrigger from '../../components/ai/AiExplainTrigger.jsx'
import { AnswerExplain } from './shared.jsx'
import { uid, gameService } from '../../services/api.js'

export default function PlayGameScreen({ game, questions, onFinish }) {
  const [idx, setIdx] = useState(0);
  const q = questions[idx];
  const [timeLeft, setTimeLeft] = useState(q?.timeLimit || 30);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [resultState, setResultState] = useState(null); // correct | wrong | timeout
  const [aiOpen, setAiOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const startRef = useRef(Date.now());
  const playIdRef = useRef(null);
  const answersRef = useRef([]);
  const answeringRef = useRef(false);
  const scoreRef = useRef(0);
  const correctCountRef = useRef(0);
  // Được giữ lại khi panel AI mở để câu hỏi không bị cuộn qua trước khi học sinh đọc xong.
  const advanceTimerRef = useRef(null);
  const advanceRef = useRef(null);
  const tpl = useTemplate(game);
  const gameId = game?._id?.toString() || game?.id || null;

  if (playIdRef.current === null) playIdRef.current = uid('play');

  useEffect(() => { setTimeLeft(q?.timeLimit || 30); setSelected(null); setRevealed(false); setAnswering(false); setResultState(null); answeringRef.current = false; setAiOpen(false); setCorrectAnswer(null); }, [idx]);

  useEffect(() => {
    if (revealed || answering || aiOpen) return;
    if (timeLeft <= 0) { handleAnswer(null); return; }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, revealed, answering, aiOpen]);

  useEffect(() => () => clearTimeout(advanceTimerRef.current), []);

  function runAdvance() {
    const go = advanceRef.current;
    advanceRef.current = null;
    go?.();
  }

  function scheduleAdvance(delayMs) {
    clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = setTimeout(() => {
      advanceTimerRef.current = null;
      runAdvance();
    }, delayMs);
  }

  async function handleAnswer(optionId) {
    if (!q || revealed || answeringRef.current) return;
    // Khóa đồng bộ ngay trong cùng tick: bấm nhanh hai đáp án, hoặc bấm rồi
    // đồng hồ hết giờ trong lúc chờ API, chỉ lượt đầu tiên được ghi điểm.
    answeringRef.current = true;
    setAnswering(true);
    setSelected(optionId);

    const timedOut = optionId == null;
    let isCorrect = !timedOut && q.correctAnswer != null && optionId === q.correctAnswer;
    // Chỉ tô đáp án đúng khi đã biết chắc: dữ liệu local của staff, hoặc chính
    // đáp án học sinh chọn được server xác nhận đúng. Endpoint không còn trả
    // correctAnswer nên sai/hết giờ không lộ đáp án qua API.
    let revealedCorrect = q.correctAnswer ?? null;
    if (!timedOut && q.correctAnswer == null) {
      try {
        const res = await gameService.answer(q.id, optionId);
        isCorrect = !!res?.correct;
        if (isCorrect) revealedCorrect = optionId;
      } catch { /* mạng lỗi/khách chưa đăng nhập: server chấm lại khi nộp */ }
    }

    if (!answersRef.current.some(a => String(a.questionId) === String(q.id))) {
      answersRef.current.push({
        questionId: q.id,
        value: optionId,
        timeSpent: Math.max(0, (q.timeLimit || 0) - timeLeft),
      });
    }
    setCorrectAnswer(revealedCorrect);
    setResultState(timedOut ? 'timeout' : isCorrect ? 'correct' : 'wrong');
    setRevealed(true);
    setAnswering(false);

    const gained = isCorrect ? q.points + Math.round((timeLeft / q.timeLimit) * 40) : 0;
    if (isCorrect) {
      scoreRef.current += gained;
      correctCountRef.current += 1;
      setScore(scoreRef.current);
      setCorrectCount(correctCountRef.current);
    }
    const finalScore = scoreRef.current;
    const finalCorrect = correctCountRef.current;

    advanceRef.current = () => {
      if (idx + 1 < questions.length) { setIdx(i => i + 1); }
      else {
        const timeUsed = Math.round((Date.now() - startRef.current) / 1000);
        onFinish({
          score: finalScore,
          correct: finalCorrect,
          totalQuestions: questions.length,
          timeUsed,
          answers: answersRef.current,
          playId: playIdRef.current,
          questionIds: questions.map(x => x?.id).filter(Boolean),
        });
      }
    };
    scheduleAdvance(1300);
  }

  // Học sinh mở panel AI → tạm dừng chuyển câu; đóng panel → chuyển tiếp ngay.
  function handleAiOpenChange(next) {
    setAiOpen(next);
    if (next) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    } else if (advanceRef.current) {
      scheduleAdvance(0);
    }
  }

  if (!q) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-16 text-center">
        <p className="font-display text-xl text-ink mb-2">{game?.name || "Trò chơi"}</p>
        <p className="text-sm text-[#8A7C63]">Game này chưa có câu hỏi nào. Bé quay lại sau nhé!</p>
      </div>
    );
  }
  const pct = (timeLeft / q.timeLimit) * 100;
  const progressColor = pct > 50 ? "#1B998B" : pct > 20 ? "#F4B942" : "#E4572E";

  return (
    <div className="flex-1 flex flex-col px-5 md:px-8 py-6 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between mb-6">
        <span className="font-mono text-xs text-[#8A7C63]">{game?.name ? `${game.name} · ` : ""}Câu {idx + 1}/{questions.length}</span>
        <span className="flex items-center gap-2">
          <TemplateThumb thumbnail={tpl?.thumbnail} name={tpl?.name} ring={tpl ? tpl.ring : "#F4B942"} size={30} />
          <span className="font-display text-ink">{score} điểm</span>
        </span>
      </div>

      <div className="w-full h-2 bg-ink/10 rounded-full mb-2 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-1000 ease-linear" style={{ width: `${pct}%`, background: progressColor }}></div>
      </div>
      <div className="text-right text-xs font-mono text-[#8A7C63] mb-6">⏱ {timeLeft}s</div>

      <div key={q.id} className="note-card p-6 sm:p-8 flex-1 flex flex-col anim-pop">
        <h2 className="font-display text-xl sm:text-2xl text-ink mb-8 text-center">{q.content}</h2>
        <div className="grid gap-3 mt-auto">
          {q.options.map((o, i) => {
            let stateCls = "border-ink/12 hover:border-ticket/50";
            if (revealed) {
              if (o.id === correctAnswer) stateCls = "border-teal bg-teal/10";
              else if (o.id === selected) stateCls = "border-ticket bg-ticket/10";
              else stateCls = "border-ink/10 opacity-50";
            } else if (o.id === selected) stateCls = "border-ticket bg-ticket/10";
            return (
              <button key={o.id} disabled={revealed || answering} onClick={() => handleAnswer(o.id)}
                className={`text-left px-5 py-4 rounded-2xl border-2 transition font-body text-base flex items-center gap-3 ${stateCls}`}>
                <span className="w-7 h-7 rounded-full border-2 border-current flex items-center justify-center text-xs font-mono flex-shrink-0">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{o.content}</span>
                {revealed && o.id === correctAnswer && <span>✅</span>}
                {revealed && o.id === selected && correctAnswer != null && o.id !== correctAnswer && <span>❌</span>}
              </button>
            );
          })}
        </div>
        {revealed && (
          <>
          <p className={`text-center mt-5 font-display text-lg ${resultState === 'correct' ? "text-teal" : "text-ticket"}`}>
            {resultState === 'correct' ? "Chính xác! 🎉" : resultState === 'timeout' ? "Hết giờ! ⏰" : "Chưa đúng rồi 😅"}
          </p>
          <AnswerExplain q={q} />
          <div className="mt-4 flex justify-center">
            <AiExplainTrigger
              open={aiOpen}
              onOpenChange={handleAiOpenChange}
              gameId={gameId}
              questionId={q.id}
              answer={selected}
              questionText={q.content}
            />
          </div>
          </>
        )}
      </div>
    </div>
  );
}