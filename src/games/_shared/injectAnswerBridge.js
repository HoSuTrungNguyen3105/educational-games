/**
 * injectAnswerBridge.js — script nhỏ tiêm vào HTML game trước khi nạp vào iframe.
 *
 * Mục đích: để game HTML gửi câu trả lời về React frame, để React chuyển lên
 * server chấm điểm. Nhờ vậy điểm số không phải do client tự khai.
 *
 * Script này là ADDITIVE: game cũ không dùng hàm nào thì hành vi y như cũ.
 *
 * Dùng trong game HTML:
 *   <script>
 *     EG_ANSWER.answer(questionId, value, timeSpent);  // 1 câu
 *     EG_ANSWER.answerAll([{ questionId, value, timeSpent }]);
 *     EG_ANSWER.getAnswers();                         // [{ questionId, value, timeSpent }]
 *     EG_ANSWER.clear();
 *     EG_ANSWER.markReady();                           // báo đã sẵn sàng nhận init
 *   </script>
 */

export const ANSWER_BRIDGE_VERSION = "1.3.0";

export const ANSWER_BRIDGE_SCRIPT = `
<!-- EG_ANSWER_BRIDGE_START -->
<script>
(function() {
  if (window.EG_ANSWER && window.EG_ANSWER.version === "${ANSWER_BRIDGE_VERSION}") return;

  var _answers = {};   // questionId -> { questionId, value, timeSpent }
  var _sentReady = false;
  var _finished = false;

  function _post(type, data) {
    try { window.parent.postMessage({ type: type, data: data || {} }, "*"); } catch (e) {}
  }

  window.EG_ANSWER = {
    version: "${ANSWER_BRIDGE_VERSION}",

    /** Ghi 1 câu trả lời (ghi đè nếu câu đó đã trả lời). */
    answer: function(questionId, value, timeSpent) {
      if (questionId == null) return;
      _answers[String(questionId)] = {
        questionId: String(questionId),
        value: value == null ? null : value,
        timeSpent: typeof timeSpent === "number" ? timeSpent : undefined
      };
      // Kèm cả value để frame cha theo dõi được tiến độ làm bài (trước đây chỉ
      // có questionId nên host không biết học sinh chọn gì cho tới lúc nộp).
      _post("answer-recorded", { questionId: String(questionId), value: _answers[String(questionId)].value, timeSpent: _answers[String(questionId)].timeSpent });
    },

    /** Ghi nhiều câu một lượt. */
    answerAll: function(list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        if (!a) continue;
        this.answer(a.questionId, a.value, a.timeSpent);
      }
    },

    /** Đáp án dạng mảng để gửi lên server. */
    getAnswers: function() {
      return Object.keys(_answers).map(function(k) { return _answers[k]; });
    },

    clear: function() { _answers = {}; },

    /** Báo frame cha đã sẵn sàng (frame cha sẽ gửi init với questions). */
    markReady: function() {
      if (_sentReady) return;
      _sentReady = true;
      _post("ready");
    },

    /**
     * Gửi kết quả ván chơi. Danh sách answers mặc định lấy từ getAnswers().
     * Frame cha sẽ chấm lại ở server.
     */
    finish: function(payload) {
      if (_finished) return;
      _finished = true;
      var p = payload || {};
      var answers = Array.isArray(p.answers) ? p.answers : this.getAnswers();
      _post("game-over", {
        score: Math.max(0, Math.floor(Number(p.score) || 0)),
        correct: Math.max(0, Math.floor(Number(p.correct) || 0)),
        totalQuestions: Math.max(0, Math.floor(Number(p.totalQuestions) || 0)),
        timeUsed: Math.max(0, Math.floor(Number(p.timeUsed) || 0)),
        answers: answers
      });
    },

    /** Tiến độ giữa ván chuẩn: EG_ANSWER.progress(answered, total, correct). */
    progress: function(answered, total, correct) {
      _post("game-progress", {
        answered: Math.max(0, Math.floor(Number(answered) || 0)),
        totalQuestions: Math.max(0, Math.floor(Number(total) || 0)),
        correct: Math.max(0, Math.floor(Number(correct) || 0))
      });
    }
  };

  window.EG_GAME = window.EG_ANSWER;

  // Câu hỏi admin cấu hình theo API (init.questions từ /api/questions/game/:id).
  // correctAnswer bị server strip cho học sinh nên chấm qua frame cha
  // (check-answer -> POST /api/games/answer), không lộ đáp án trước khi trả lời.
  var _apiQuestions = [];
  var _checkSeq = 0;
  var _checkWaiters = {};
  window.addEventListener("message", function(e) {
    var d = e && e.data;
    if (!d) return;
    if (d.type === "init" && d.data && Array.isArray(d.data.questions)) {
      _apiQuestions = d.data.questions.filter(function(q) {
        return q && (q.content || q.question) && Array.isArray(q.options) && q.options.length >= 2;
      });
    } else if (d.type === "check-answer-result" && d.data && _checkWaiters[d.data.requestId]) {
      var w = _checkWaiters[d.data.requestId];
      delete _checkWaiters[d.data.requestId];
      w(d.data);
    }
  });
  window.EG_QUESTIONS = {
    list: function() { return _apiQuestions.slice(); },
    has: function() { return _apiQuestions.length > 0; },
    rounds: function(limit) {
      var list = _apiQuestions.slice(0, limit || _apiQuestions.length);
      return list.map(function(q) {
        var opts = q.options.map(function(o) {
          return typeof o === "string" ? { id: o, content: o } : { id: o.id, content: o.content || o.text || "" };
        });
        return {
          api: true, id: q.id, q: q.content || q.question, text: q.content || q.question,
          opts: opts.map(function(o) { return o.content; }),
          optionIds: opts.map(function(o) { return o.id; }),
          correct: -1, explain: q.explanation || q.explain || "",
          points: q.points || 100, timeLimit: q.timeLimit || 30
        };
      });
    },
    check: function(round, optionIdx) {
      return new Promise(function(resolve) {
        if (!round || !round.api) { resolve({ correct: optionIdx === (round && round.correct) }); return; }
        var value = round.optionIds[optionIdx];
        window.EG_ANSWER.answer(round.id, value);
        var requestId = "chk" + (++_checkSeq);
        _checkWaiters[requestId] = resolve;
        _post("check-answer", { requestId: requestId, questionId: round.id, value: value });
        setTimeout(function() {
          if (_checkWaiters[requestId]) { delete _checkWaiters[requestId]; resolve({ correct: false, error: true }); }
        }, 8000);
      });
    }
  };

  // Bridge tự báo ready khi DOM sẵn sàng — game không cần chỉnh gì.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() { window.EG_ANSWER.markReady(); });
  } else {
    window.EG_ANSWER.markReady();
  }
})();
</` + `script>
<!-- EG_ANSWER_BRIDGE_END -->
`;

const BRIDGE_START = "<!-- EG_ANSWER_BRIDGE_START -->";
const BRIDGE_END = "<!-- EG_ANSWER_BRIDGE_END -->";

/**
 * Tiêm bridge vào HTML game. Nếu HTML đã có bridge thì thay bằng bản mới,
 * nếu chưa có thì chèn trước </body> (hoặc cuối file).
 */
export function injectAnswerBridge(html) {
  if (!html || typeof html !== "string") return html;

  const startIdx = html.indexOf(BRIDGE_START);
  const endIdx = html.indexOf(BRIDGE_END);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return html.slice(0, startIdx) + ANSWER_BRIDGE_SCRIPT.trim() + html.slice(endIdx + BRIDGE_END.length);
  }

  const bodyClose = html.lastIndexOf("</body>");
  if (bodyClose !== -1) {
    return html.slice(0, bodyClose) + "\n" + ANSWER_BRIDGE_SCRIPT.trim() + "\n" + html.slice(bodyClose);
  }
  return html + "\n" + ANSWER_BRIDGE_SCRIPT.trim();
}

/** Gỡ bridge ra khỏi HTML (dùng khi render ra file để soạn thảo). */
export function stripAnswerBridge(html) {
  if (!html || typeof html !== "string") return html;
  const startIdx = html.indexOf(BRIDGE_START);
  const endIdx = html.indexOf(BRIDGE_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return html;
  return html.slice(0, startIdx) + html.slice(endIdx + BRIDGE_END.length);
}