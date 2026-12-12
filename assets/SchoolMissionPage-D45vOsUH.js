import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{H as r,T as i,h as a,u as o}from"./api-B-lfM0Fp.js";import{t as s}from"./userAuth.store-Dxh_zKQ3.js";import{Ur as c,c as l,i as u,n as d,r as f,u as p}from"./index-BEFJwxSq.js";var m=`/**\r
 * Cấu hình Trường Vui Vẻ — thời khóa biểu, bài thi, giờ học thực.\r
 *\r
 * day: 1=Thứ 2 … 7=Chủ nhật (theo getDay() JS: CN=0 → đổi thành 7)\r
 * start/end: "HH:MM" theo đồng hồ máy (thời gian thực)\r
 * subject: math | eng | van | sci\r
 * type: "lesson" (học bài) | "exam" (làm bài thi)\r
 * examId: khớp id trong khối exams của School_mission.html (khi type=exam)\r
 *\r
 * demoMode: bật để thử nhanh — lịch hôm nay được dời sát giờ hiện tại.\r
 * simulateTime: null | "HH:MM" — giả lập giờ (null = dùng giờ máy thật).\r
 */\r
export const SCHOOL_MISSION_CONFIG = {\r
  /** Dùng đồng hồ máy thật */\r
  useRealTime: true,\r
\r
  /**\r
   * Giả lập giờ để test (ví dụ "08:00"). Để null khi chơi thật.\r
   * Có thể đổi trong game qua localStorage key "tvv_sim_time".\r
   */\r
  simulateTime: null,\r
\r
  /**\r
   * demoMode = true: tự tạo lịch thử trong vài phút tới\r
   * (không dùng timetable cố định bên dưới).\r
   * Trong game: nút "Bật DEMO thử lịch" hoặc localStorage tvv_demo=1.\r
   * Để test nhanh ngoài giờ học, tạm bật true rồi tắt lại.\r
   */\r
  demoMode: false,\r
\r
  /** Cho phép vào lớp sớm hơn giờ bắt đầu (phút) */\r
  earlyMinutes: 5,\r
\r
  /** Cho phép vào muộn sau giờ bắt đầu trong khoảng này (phút) */\r
  graceMinutes: 10,\r
\r
  /** Báo trước khi tiết bắt đầu (phút) */\r
  notifyBeforeMinutes: 2,\r
\r
  /** Tự mở lớp + bắt đầu học/thi khi tới giờ */\r
  autoEnterClass: true,\r
\r
  /** Ngoài giờ học vẫn được luyện tự do trong lớp */\r
  allowFreePractice: true,\r
\r
  /** Ngoài khung giờ tiết hiện tại: chặn "Học bài" / "Bài thi theo TKB" nếu false */\r
  requireOnTimeForLesson: true,\r
\r
  schoolName: "Trường Vui Vẻ",\r
\r
  /** Thời khóa biểu tuần (Thứ 2–6) */\r
  timetable: [\r
    // ── Thứ 2 ──\r
    { day: 1, start: "07:30", end: "08:15", subject: "math", type: "lesson", title: "Toán" },\r
    { day: 1, start: "08:20", end: "09:05", subject: "van", type: "lesson", title: "Ngữ văn" },\r
    { day: 1, start: "09:15", end: "10:00", subject: "eng", type: "lesson", title: "Tiếng Anh" },\r
    { day: 1, start: "10:10", end: "10:55", subject: "math", type: "exam", examId: "thi_toan_1", title: "Kiểm tra Toán" },\r
\r
    // ── Thứ 3 ──\r
    { day: 2, start: "07:30", end: "08:15", subject: "eng", type: "lesson", title: "Tiếng Anh" },\r
    { day: 2, start: "08:20", end: "09:05", subject: "math", type: "lesson", title: "Toán" },\r
    { day: 2, start: "09:15", end: "10:00", subject: "van", type: "lesson", title: "Ngữ văn" },\r
    { day: 2, start: "10:10", end: "10:55", subject: "eng", type: "exam", examId: "thi_anh_1", title: "Bài thi Tiếng Anh" },\r
\r
    // ── Thứ 4 ──\r
    { day: 3, start: "07:30", end: "08:15", subject: "van", type: "lesson", title: "Ngữ văn" },\r
    { day: 3, start: "08:20", end: "09:05", subject: "eng", type: "lesson", title: "Tiếng Anh" },\r
    { day: 3, start: "09:15", end: "10:00", subject: "math", type: "lesson", title: "Toán" },\r
    { day: 3, start: "10:10", end: "10:55", subject: "van", type: "exam", examId: "thi_van_1", title: "Bài thi Ngữ văn" },\r
\r
    // ── Thứ 5 ──\r
    { day: 4, start: "07:30", end: "08:15", subject: "math", type: "lesson", title: "Toán" },\r
    { day: 4, start: "08:20", end: "09:05", subject: "eng", type: "lesson", title: "Tiếng Anh" },\r
    { day: 4, start: "09:15", end: "10:00", subject: "van", type: "lesson", title: "Ngữ văn" },\r
    { day: 4, start: "10:10", end: "10:55", subject: "sci", type: "lesson", title: "Khoa học" },\r
\r
    // ── Thứ 6 ──\r
    { day: 5, start: "07:30", end: "08:15", subject: "eng", type: "lesson", title: "Tiếng Anh" },\r
    { day: 5, start: "08:20", end: "09:05", subject: "van", type: "lesson", title: "Ngữ văn" },\r
    { day: 5, start: "09:15", end: "10:00", subject: "math", type: "lesson", title: "Toán" },\r
    { day: 5, start: "10:10", end: "10:55", subject: "math", type: "exam", examId: "thi_toan_2", title: "Kiểm tra Toán giữa tuần" },\r
  ],\r
};\r
`,h=`// ===== DỮ LIỆU CÂU HỎI & BÀI THI — CHỈ CẦN SỬA FILE NÀY =====
// mode: "math" (toán ngẫu nhiên) | "vocab" (cặp từ [tiếng Anh, nghĩa]) | "quiz" (câu hỏi tự soạn)
// answer = số thứ tự đáp án đúng trong options (bắt đầu từ 0). explain là tùy chọn.
// exams[]: subject là math/eng/sci/van, passPercent, time (giây/câu, 0 = không giới hạn), reward.
const QUESTION_DATA = {
 "settings": {
  "questionsPerLesson": 3,
  "coinsPerCorrect": 8,
  "xpPerCorrect": 6,
  "energyPerLesson": 10,
  "energyPerExam": 15
 },
 "subjects": {
  "math": { "title": "🧮 Giờ Toán", "mode": "math" },
  "eng": {
   "title": "🔤 Tiếng Anh",
   "mode": "vocab",
   "vocab": [["apple","quả táo"],["book","quyển sách"],["teacher","giáo viên"],["school","trường học"],["friend","bạn bè"],["water","nước"],["cat","con mèo"],["happy","vui vẻ"],["red","màu đỏ"],["door","cửa ra vào"],["window","cửa sổ"],["pencil","bút chì"],["bird","con chim"],["sun","mặt trời"]]
  },
  "sci": {
   "title": "🧪 Khoa học vui",
   "mode": "quiz",
   "questions": [
    {"q":"Hành tinh nào gần Mặt Trời nhất?","options":["Sao Thủy","Sao Kim","Trái Đất","Sao Hỏa"],"answer":0},
    {"q":"Nước sôi ở bao nhiêu độ C?","options":["50","100","150","80"],"answer":1,"explain":"Ở điều kiện bình thường, nước sôi ở 100°C."},
    {"q":"Cây hấp thụ khí gì để quang hợp?","options":["Oxy","Nitơ","CO2","Heli"],"answer":2},
    {"q":"Con vật nào là động vật có vú?","options":["Cá heo","Cá mập","Cá sấu","Cá vàng"],"answer":0},
    {"q":"Trái Đất quay quanh gì?","options":["Mặt Trăng","Mặt Trời","Sao Hỏa","Sao Thổ"],"answer":1},
    {"q":"Nam châm hút kim loại nào?","options":["Nhôm","Đồng","Sắt","Vàng"],"answer":2},
    {"q":"Mặt Trời mọc ở hướng nào?","options":["Tây","Bắc","Nam","Đông"],"answer":3},
    {"q":"Nước đá là nước ở thể nào?","options":["Lỏng","Rắn","Khí","Plasma"],"answer":1}
   ]
  },
  "van": {
   "title": "📖 Ngữ văn",
   "mode": "quiz",
   "questions": [
    {"q":"Từ trái nghĩa với \\"cao\\" là gì?","options":["thấp","to","xa","dài"],"answer":0},
    {"q":"Từ nào là danh từ?","options":["chạy","bàn","đẹp","nhanh"],"answer":1},
    {"q":"Từ đồng nghĩa với \\"chăm chỉ\\"?","options":["lười biếng","cần cù","vội vàng","buồn bã"],"answer":1},
    {"q":"Thủ đô của Việt Nam là?","options":["Huế","Đà Nẵng","Hà Nội","Cần Thơ"],"answer":2},
    {"q":"Từ trái nghĩa với \\"vui\\" là?","options":["buồn","mừng","cười","nhảy"],"answer":0},
    {"q":"Từ nào là động từ?","options":["xanh","nhảy","nhỏ","tròn"],"answer":1}
   ]
  }
 },
 "exams": [
  {
   "id": "thi_toan_1", "subject": "math", "title": "Kiểm tra Toán 15 phút",
   "passPercent": 60, "time": 25,
   "reward": {"coins": 60, "gems": 2, "xp": 40},
   "questions": [
    {"q":"12 + 15 = ?","options":["25","27","29","26"],"answer":1},
    {"q":"9 × 6 = ?","options":["54","56","45","63"],"answer":0},
    {"q":"100 - 37 = ?","options":["73","63","67","53"],"answer":1},
    {"q":"8 × 7 = ?","options":["54","56","64","49"],"answer":1},
    {"q":"Số nào lớn nhất?","options":["305","350","530","503"],"answer":2},
    {"q":"48 ÷ 6 = ?","options":["6","7","8","9"],"answer":2},
    {"q":"1/2 của 20 là?","options":["5","10","15","8"],"answer":1},
    {"q":"25 + 25 + 25 = ?","options":["50","75","100","60"],"answer":1}
   ]
  },
  {
   "id": "thi_toan_2", "subject": "math", "title": "Kiểm tra Toán giữa tuần",
   "passPercent": 70, "time": 30,
   "reward": {"coins": 80, "gems": 3, "xp": 55},
   "questions": [
    {"q":"15 × 4 = ?","options":["45","60","55","64"],"answer":1},
    {"q":"90 - 28 = ?","options":["72","62","68","52"],"answer":1},
    {"q":"Số liền sau 199 là?","options":["198","200","190","201"],"answer":1},
    {"q":"7 × 8 = ?","options":["54","56","64","49"],"answer":1},
    {"q":"Một hình vuông có mấy cạnh?","options":["3","4","5","6"],"answer":1},
    {"q":"36 ÷ 4 = ?","options":["8","9","6","7"],"answer":1},
    {"q":"12 + 8 × 2 = ?","options":["40","28","32","20"],"answer":1,"explain":"Nhân trước: 8×2=16, rồi 12+16=28."}
   ]
  },
  {
   "id": "thi_anh_1", "subject": "eng", "title": "Bài thi Tiếng Anh",
   "passPercent": 60, "time": 25,
   "reward": {"coins": 60, "gems": 2, "xp": 40},
   "questions": [
    {"q":"\\"book\\" nghĩa là gì?","options":["quyển sách","cái bàn","con mèo","cửa sổ"],"answer":0},
    {"q":"\\"window\\" nghĩa là gì?","options":["cửa ra vào","cửa sổ","bút chì","trường học"],"answer":1},
    {"q":"\\"happy\\" nghĩa là gì?","options":["buồn","giận","vui vẻ","mệt"],"answer":2},
    {"q":"\\"teacher\\" nghĩa là gì?","options":["học sinh","bạn bè","bác sĩ","giáo viên"],"answer":3},
    {"q":"She ___ a student.","options":["is","are","am","be"],"answer":0,"explain":"Với she/he/it ta dùng \\"is\\"."},
    {"q":"\\"school\\" nghĩa là?","options":["bệnh viện","trường học","chợ","công viên"],"answer":1},
    {"q":"I ___ an apple.","options":["eat","eats","eating","ate"],"answer":0},
    {"q":"\\"friend\\" nghĩa là?","options":["bạn bè","gia đình","thầy giáo","hàng xóm"],"answer":0}
   ]
  },
  {
   "id": "thi_van_1", "subject": "van", "title": "Bài thi Ngữ văn",
   "passPercent": 60, "time": 25,
   "reward": {"coins": 70, "gems": 3, "xp": 50},
   "questions": [
    {"q":"Từ trái nghĩa với \\"sáng\\" là?","options":["tối","trắng","xa","nhẹ"],"answer":0},
    {"q":"Câu \\"Mẹ nấu cơm.\\" có động từ nào?","options":["Mẹ","nấu","cơm","không có"],"answer":1},
    {"q":"Từ nào là tính từ?","options":["đẹp","ăn","bàn","chạy"],"answer":0},
    {"q":"Cuối câu hỏi ta dùng dấu gì?","options":["Dấu chấm","Dấu phẩy","Dấu chấm hỏi","Dấu chấm than"],"answer":2},
    {"q":"Từ đồng nghĩa với \\"to lớn\\"?","options":["nhỏ bé","khổng lồ","thấp","gầy"],"answer":1},
    {"q":"Từ trái nghĩa với \\"nhanh\\"?","options":["chậm","mau","vội","gấp"],"answer":0},
    {"q":"Câu nào là câu kể?","options":["Em đi học.","Em đi học à?","Đi học đi!","Ôi đẹp quá!"],"answer":0},
    {"q":"Từ nào là danh từ?","options":["học","nhanh","trường","vui"],"answer":2}
   ]
  },
  {
   "id": "thi_khtn_1", "subject": "sci", "title": "Bài thi Khoa học",
   "passPercent": 60, "time": 25,
   "reward": {"coins": 70, "gems": 3, "xp": 50},
   "questions": [
    {"q":"Con người cần khí gì để thở?","options":["Oxy","CO2","Nitơ","Heli"],"answer":0},
    {"q":"Mặt Trăng là gì của Trái Đất?","options":["Hành tinh","Vệ tinh","Ngôi sao","Sao chổi"],"answer":1},
    {"q":"Bộ phận nào của cây hút nước?","options":["Lá","Hoa","Rễ","Quả"],"answer":2},
    {"q":"Nước đóng băng ở bao nhiêu độ C?","options":["0","10","-10","100"],"answer":0},
    {"q":"Ánh sáng so với âm thanh thì?","options":["Chậm hơn","Nhanh hơn","Bằng nhau","Tùy ngày"],"answer":1}
   ]
  }
 ]
};
`,g=`// ===== THỜI KHÓA BIỂU & CẤU HÌNH GIỜ HỌC — sửa file này để đổi lịch =====
// day: 1=Thứ 2 ... 7=Chủ nhật | subject: math / eng / sci / van
// type: "lesson" (học bài) hoặc "exam" (thi, kèm examId lấy trong data/questions.js)
const TKB = [];
function addPeriod(days, start, end, subject, type, title, examId) {
  days.forEach(day => TKB.push(Object.assign({ day, start, end, subject, type, title }, examId ? { examId } : {})));
}
const WEEKDAYS = [1, 2, 3, 4, 5];
addPeriod(WEEKDAYS, "07:30", "08:15", "math", "lesson", "Toán");
addPeriod(WEEKDAYS, "08:20", "09:05", "van",  "lesson", "Ngữ văn");
addPeriod(WEEKDAYS, "09:25", "10:10", "eng",  "lesson", "Tiếng Anh");
addPeriod(WEEKDAYS, "10:15", "11:00", "sci",  "lesson", "Khoa học");
addPeriod([3], "14:00", "14:45", "math", "exam", "Thi Toán giữa tuần", "thi_toan_2");
addPeriod([5], "14:00", "14:45", "eng",  "exam", "Thi Tiếng Anh", "thi_anh_1");
addPeriod([5], "15:00", "15:45", "sci",  "exam", "Thi Khoa học", "thi_khtn_1");

window.__SCHOOL_CONFIG__ = {
  schoolName: "Trường Vui Vẻ",
  useRealTime: true,            // dùng giờ thật của máy
  simulateTime: null,           // thử nhanh: đặt "08:00" để giả lập giờ
  demoMode: false,              // true = tự tạo lịch demo bắt đầu sau ~1 phút
  earlyMinutes: 5,              // cho vào lớp sớm bao nhiêu phút
  graceMinutes: 10,             // cho vào muộn bao nhiêu phút sau khi hết tiết
  notifyBeforeMinutes: 2,       // báo trước giờ học
  autoEnterClass: false,        // đến giờ KHÔNG tự đưa bé vào lớp — mũi tên chỉ đường dẫn bé tự đi vào lớp
  allowFreePractice: true,      // true = ngoài giờ vẫn được luyện tập tự do
  requireOnTimeForLesson: true, // true + allowFreePractice=false => chỉ học đúng giờ
  timetable: TKB
};
`,_=`// ===== ACTIVITIES: bài học, bài thi, căng tin, cửa hàng, thể dục, thu hoa =====

function quiz(type, opts = {}) {
    const T = ST();
    if (!canStartLesson(type, opts)) return;
    
    if (S.en < T.energyPerLesson) {
        toast("⚡ Hết năng lượng! Ra Căng tin ăn nhé");
        return;
    }
    
    S.en -= T.energyPerLesson;
    let n = 0, ok = 0;
    const d = DATA.subjects[type], N = T.questionsPerLesson;

    function nx() {
        if (n >= N) {
            const c = ok * T.coinsPerCorrect, x = ok * T.xpPerCorrect;
            gain(c, x);
            const bonus = scoreBonus(ok, N, "lesson:" + type);
            modal(\`
                <h2>\${d.title}</h2>
                <div class="q">Đúng \${ok}/\${N} câu 🎯</div>
                <p>+\${c} 🪙 &nbsp; +\${x} XP</p>
                \${bonus ? \`<p style="color:#0a7d3c;font-weight:800">\${bonus}</p>\` : ""}
                <button class="btn" id="a1">Học tiếp</button> 
                <button class="btn" id="a2" style="background:#ddd;box-shadow:0 3px 0 #aaa">Xong</button>
            \`);
            $("a1").onclick = () => { close_(); quiz(type, { force: true }) };
            $("a2").onclick = close_;
            return;
        }

        const q = mk(type);
        modal(\`
            <h2>\${d.title} (\${n + 1}/\${N})</h2>
            <div class="q">\${q.q}</div>
            <div class="opts">
                \${q.o.map((o, i) => \`<button class="opt" data-i="\${i}">\${o}</button>\`).join("")}
            </div>
        \`);

        document.querySelectorAll(".opt").forEach(b => b.onclick = () => {
            const i = +b.dataset.i;
            document.querySelectorAll(".opt").forEach(x => x.onclick = null);
            
            if (i == q.a) {
                b.classList.add("ok");
                ok++;
                prog(type);
            } else {
                b.classList.add("no");
                document.querySelectorAll(".opt")[q.a].classList.add("ok");
            }
            
            if (q.x) {
                $("box").insertAdjacentHTML("beforeend", \`<p>💡 \${q.x}</p>\`);
            }
            
            n++;
            setTimeout(nx, q.x ? 2200 : 900);
        });
    }
    nx();
}

/* Thư viện tầng 2: đứng gần Thủ thư là mở truyện đọc (2 câu văn) */
function readBook() {
    const T = ST();
    if (S.en < T.energyPerLesson) {
        toast("⚡ Hết năng lượng! Xuống Căng tin ăn nhé");
        return;
    }

    S.en -= T.energyPerLesson;
    let n = 0, ok = 0;
    const N = 2;

    function nx() {
        if (n >= N) {
            const c = ok * 3, x = ok * 4;
            gain(c, x);
            prog("read");
            const bonus = scoreBonus(ok, N, "read");
            modal(\`
                <h2>📚 Đọc sách vui vẻ</h2>
                <div class="q">Đúng \${ok}/\${N} câu 🎯</div>
                <p>+\${c} 🪙 &nbsp; +\${x} XP — Đọc sách mỗi ngày nhé!</p>
                \${bonus ? \`<p style="color:#0a7d3c;font-weight:800">\${bonus}</p>\` : ""}
                <button class="btn" id="b3" style="background:#ddd;box-shadow:0 3px 0 #aaa">Đóng</button>
            \`);
            $("b3").onclick = close_;
            return;
        }

        const q = mk("van");
        modal(\`
            <h2>📖 Đọc hiểu (\${n + 1}/\${N})</h2>
            <div class="q">\${q.q}</div>
            <div class="opts">
                \${q.o.map((o, i) => \`<button class="opt" data-i="\${i}">\${o}</button>\`).join("")}
            </div>
        \`);

        document.querySelectorAll(".opt").forEach(b => b.onclick = () => {
            const i = +b.dataset.i;
            document.querySelectorAll(".opt").forEach(x => x.onclick = null);

            if (i == q.a) { b.classList.add("ok"); ok++; }
            else { b.classList.add("no"); document.querySelectorAll(".opt")[q.a].classList.add("ok"); }

            if (q.x) $("box").insertAdjacentHTML("beforeend", \`<p>💡 \${q.x}</p>\`);

            n++;
            setTimeout(nx, q.x ? 2200 : 900);
        });
    }
    nx();
}

/* Gửi kết quả bài thi lên trang cha (trang cha gọi API /users/me/exam-results) */
function reportExam(e, pc, pass, ok, qs, startedAt) {
    try {
        if (window.parent && window.parent !== window) {
            window.parent.postMessage({
                type: "school-exam-result",
                data: {
                    examId: e.id,
                    examTitle: e.title,
                    subject: e.subject,
                    score: pc,
                    passed: pass,
                    correct: ok,
                    total: qs.length,
                    durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
                    takenAt: new Date().toISOString(),
                },
            }, "*");
        }
    } catch (err) { /* iframe bị chặn — kết quả vẫn còn trong S.exam khi sync */ }
}

function runExam(e, opts = {}) {
    if (!canStartExam(e, opts)) return;
    const T = ST();

    if (S.en < T.energyPerExam) {
        toast("⚡ Cần " + T.energyPerExam + " năng lượng để thi!");
        return;
    }

    S.en -= T.energyPerExam;
    const qs = sh(e.questions).map(shq), pp = e.passPercent || 60;
    const startedAt = Date.now();
    let n = 0, ok = 0, tm;

    function end() {
        clearInterval(tm);
        const pc = Math.round(ok / qs.length * 100), pass = pc >= pp;
        const r = S.exam[e.id] || { best: 0, pass: false };
        let msg = "";

        if (pass && !r.pass) {
            const w = e.reward || {};
            S.gems += w.gems || 0;
            gain(w.coins || 0, w.xp || 0);
            msg = \`🎁 Thưởng lần đầu đạt: +\${w.coins || 0}🪙 +\${w.gems || 0}💎 +\${w.xp || 0}XP\`;
        }

        // Điểm cao (≥80%) → coin thật vào ví; cộng luôn tiến độ nhiệm vụ thi cử.
        const bonus = scoreBonus(ok, qs.length, "exam:" + e.id);
        if (pc >= 80) prog("exam");

        r.best = Math.max(r.best, pc);
        r.pass = r.pass || pass;
        S.exam[e.id] = r;
        save();
        reportExam(e, pc, pass, ok, qs, startedAt);

        modal(\`
            <h2>\${e.title}</h2>
            <div class="q">\${ok}/\${qs.length} câu • \${pc}% \${pass ? "🎉 ĐẠT" : "😢 Chưa đạt"}</div>
            <p>\${msg || (pass ? "" : "Cần đạt " + pp + "% — cố lên!")}</p>
            \${bonus ? \`<p style="color:#0a7d3c;font-weight:800">\${bonus}</p>\` : ""}
            <button class="btn" id="b3" style="background:#ddd;box-shadow:0 3px 0 #aaa">Đóng</button>
        \`);

        $("b3").onclick = close_;
    }

    function nx() {
        clearInterval(tm);
        if (n >= qs.length) {
            end();
            return;
        }

        const q = qs[n];
        let t = e.time || 0, lock = 0;

        modal(\`
            <h2>📝 \${e.title} (\${n + 1}/\${qs.length})</h2>
            \${t ? \`<div id="tm" style="font-weight:800">⏱ \${t}s</div>\` : ""}
            <div class="q">\${q.q}</div>
            <div class="opts">
                \${q.o.map((o, i) => \`<button class="opt" data-i="\${i}">\${o}</button>\`).join("")}
            </div>
        \`);

        const fin = (b) => {
            if (lock) return;
            lock = 1;
            clearInterval(tm);
            document.querySelectorAll(".opt")[q.a].classList.add("ok");
            
            if (b) {
                if (+b.dataset.i == q.a) ok++;
                else b.classList.add("no");
            }
            
            if (q.x) {
                $("box").insertAdjacentHTML("beforeend", \`<p>💡 \${q.x}</p>\`);
            }
            
            n++;
            setTimeout(nx, q.x ? 2000 : 800);
        };

        document.querySelectorAll(".opt").forEach(b => b.onclick = () => fin(b));

        if (t) {
            tm = setInterval(() => {
                t--;
                const el = $("tm");
                if (el) el.textContent = "⏱ " + t + "s";
                if (t <= 0) fin(null);
            }, 1000);
        }
    }
    nx();
}

/* ═══ NHÀ ĂN: món cho bé + thức ăn cho thú cưng ═══ */
const CANTEEN_FOODS = [
    { id: "banhmi", n: "Bánh mì", icon: "🥪", price: 10, en: 30, xp: 2, desc: "Nhanh gọn, đủ chất" },
    { id: "comhop", n: "Cơm hộp", icon: "🍱", price: 25, en: 100, xp: 6, desc: "No căng bụng luôn" },
    { id: "sua", n: "Sữa tươi", icon: "🥛", price: 15, en: 45, xp: 4, desc: "Cao lớn khỏe mạnh" },
    { id: "traicay", n: "Trái cây", icon: "🍎", price: 20, en: 60, xp: 8, desc: "Vitamin đầy đủ" },
    { id: "kem", n: "Kem mát lạnh", icon: "🍦", price: 12, en: 20, xp: 3, desc: "Món tráng miệng" }
];

function buyCanteenFood(id) {
    const f = CANTEEN_FOODS.find(x => x.id === id);
    if (!f) return;
    if (S.coins < f.price) {
        toast("🪙 Không đủ xu! Hãy học bài để kiếm thêm nhé!");
        return;
    }
    S.coins -= f.price;
    S.en = Math.min(100, S.en + f.en);
    gain(0, f.xp);
    save();
    toast(\`\${f.icon} Đã thưởng thức \${f.n}: +\${f.en}⚡ +\${f.xp}XP\`);
    canteen();
}

function buyPetFood(id) {
    const f = PET_FOODS[id];
    if (!f) return;
    if (S.coins < f.price) {
        toast(\`🪙 Cần \${f.price} coin để mua \${f.name} cho thú cưng!\`);
        return;
    }
    S.coins -= f.price;
    if (!S.pet || typeof S.pet !== "object") S.pet = defaultPetState();
    if (!S.pet.food) S.pet.food = { bone: 0, fish: 0, seed: 0, cake: 0 };
    S.pet.food[id] = (S.pet.food[id] || 0) + 1;
    save();
    toast(\`🛒 Đã mua \${f.icon} \${f.name} cho thú cưng! Vào 🐾 Vườn thú cưng để cho ăn nhé.\`);
    canteen();
}

function canteen() {
    const pet = S.pet || defaultPetState();
    const foodCards = CANTEEN_FOODS.map(f => \`
        <button class="canteen-card" onclick="buyCanteenFood('\${f.id}')">
            <span class="canteen-card-icon">\${f.icon}</span>
            <span class="canteen-card-body">
                <b>\${f.n}</b>
                <small>\${f.desc}</small>
                <em>+\${f.en}⚡ · +\${f.xp}XP</em>
            </span>
            <span class="canteen-price">\${f.price} 🪙</span>
        </button>\`).join("");

    const petCards = Object.entries(PET_FOODS).map(([id, f]) => {
        const count = (pet.food && pet.food[id]) || 0;
        return \`
        <button class="canteen-card pet" onclick="buyPetFood('\${id}')">
            <span class="canteen-card-icon">\${f.icon}</span>
            <span class="canteen-card-body">
                <b>\${f.name}</b>
                <small>\${f.desc} · +\${f.exp} EXP</small>
                <em>Đang có: \${count}</em>
            </span>
            <span class="canteen-price">\${f.price} 🪙</span>
        </button>\`;
    }).join("");

    modal(\`
        <div class="canteen-wrap">
            <div class="canteen-hero">
                <div class="canteen-hero-icon">🍔</div>
                <div style="flex:1;min-width:0">
                    <div class="canteen-title">NHÀ ĂN VUI VẺ</div>
                    <div class="canteen-sub">Ăn no để học giỏi · mua đồ ăn cho thú cưng</div>
                </div>
                <div class="canteen-wallet">🪙 \${S.coins.toLocaleString()}<br><small>⚡ \${Math.floor(S.en)}/100</small></div>
            </div>

            <div class="canteen-section-title">🍽️ Món cho bé</div>
            <div class="canteen-grid">\${foodCards}</div>

            <div class="canteen-section-title">🐾 Đồ ăn cho \${pet.name} <small style="font-weight:700;color:#8d6e63">(Lv \${pet.level})</small></div>
            <div class="canteen-grid">\${petCards}</div>

            <div class="canteen-note">💡 Mua thức ăn cho thú cưng rồi mở 🐾 Vườn thú cưng để cho bé ăn — bé sẽ lên cấp và mở thêm nhiều tính năng!</div>

            <div style="text-align:center;margin-top:12px">
                <button class="btn" id="b3" style="background:#cfd8dc;color:#37474f;box-shadow:0 3px 0 #90a4ae">Đóng</button>
            </div>
        </div>
    \`);

    $("b3").onclick = close_;
}

function shop() {
    const it = (a, t) => a.map(([v, c]) => {
        const own = S.own.includes(v), eq = (t == "h" ? S.hat : S.col) == v;
        return \`
            <span class="item \${own ? "own" : ""} \${eq ? "eq" : ""}" data-t="\${t}" data-v="\${v}" data-c="\${c}">
                \${t == "h" ? (v || "❌") : \`<span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:\${v};vertical-align:middle"></span>\`} 
                \${own ? "" : c + "🪙"}
            </span>
        \`;
    }).join("");

    modal(\`
        <h2>🛍️ Cửa hàng</h2>
        <p>🪙 \${S.coins}</p>
        <b>Phụ kiện</b><br>\${it(hatShop, "h")}<br>
        <b>Màu áo</b><br>\${it(colShop, "c")}<br>
        <button class="btn" id="b3">Đóng</button>
    \`);

    document.querySelectorAll(".item").forEach(e => e.onclick = () => {
        const v = e.dataset.v, c = +e.dataset.c;
        if (!S.own.includes(v)) {
            if (S.coins < c) {
                toast("Không đủ xu!");
                return;
            }
            S.coins -= c;
            S.own.push(v);
        }
        e.dataset.t == "h" ? S.hat = v : S.col = v;
        save();
        shop();
    });
    $("b3").onclick = close_;
}

function gym() {
    let t = 0, go_ = 0, tm;
    
    modal(\`
        <h2>🏃 Chạy bộ thể dục</h2>
        <p>Bấm thật nhanh trong 10 giây!</p>
        <div class="q" id="cnt">0</div>
        <button class="btn" id="run" style="font-size:24px;padding:18px 40px">CHẠY!</button>
    \`);

    $("run").onclick = () => {
        if (!go_) {
            go_ = 1;
            let l = 10;
            tm = setInterval(() => {
                l--;
                if (l <= 0) {
                    clearInterval(tm);
                    const c = Math.floor(t / 2), x = Math.floor(t / 3);
                    gain(c, x);
                    modal(\`
                        <h2>Hoàn thành! 🏅</h2>
                        <div class="q">\${t} bước</div>
                        <p>+\${c} 🪙 +\${x} XP</p>
                        <button class="btn" id="b3">Đóng</button>
                    \`);
                    $("b3").onclick = close_;
                }
            }, 1000);
        }
        t++;
        $("cnt").textContent = t;
    };
}

function garden() {
    if (flowers.length) {
        toast("Đang thu hoa rồi!");
        return;
    }
    if (S.en < 10) {
        toast("⚡ Hết năng lượng!");
        return;
    }
    
    S.en -= 10;
    const p = P[2];
    flowers = [];
    
    for (let i = 0; i < 8; i++) {
        flowers.push({
            x: p.x + 30 + Math.random() * (p.w - 60),
            y: p.y + 40 + Math.random() * (p.h - 70)
        });
    }
    ftime = 30;
    toast("🌸 Thu 8 bông hoa trong 30 giây!");
}`,v=`// ===== CHARACTERS: hàm vẽ cơ bản và vẽ nhân vật =====
function rr(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function rg(x,y,w,h,r,c){rr(x,y,w,h,r,c);const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,"rgba(255,255,255,.18)");l.addColorStop(1,"rgba(0,0,0,.2)");rr(x,y,w,h,r,l)}
function tx(s,x,y,sz,c,st){g.font=\`bold \${sz}px system-ui\`;g.textAlign="center";if(st){g.strokeStyle=st;g.lineWidth=3;g.strokeText(s,x,y)}g.fillStyle=c;g.fillText(s,x,y)}
function chr(x,y,c,hat,name,t,say,mv){const sw=Math.sin(t)*mv,bn=Math.abs(Math.sin(t))*3*mv;
 g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(x,y,17,6,0,0,7);g.fill();
 rg(x-9,y-12-Math.max(0,sw)*4,8,12,3,"#3b4a7a");rg(x+1,y-12-Math.max(0,-sw)*4,8,12,3,"#3b4a7a");
 rg(x-17,y-31-bn+sw*3,7,17,3,"#ffe0bd");rg(x+10,y-31-bn-sw*3,7,17,3,"#ffe0bd");
 rg(x-12,y-33-bn,24,26,9,c);g.fillStyle="rgba(255,255,255,.5)";g.fillRect(x-4,y-33-bn,8,5);
 g.fillStyle="#ffe0bd";g.strokeStyle="rgba(120,70,40,.5)";g.lineWidth=1.5;g.beginPath();g.arc(x,y-43-bn,16,0,7);g.fill();g.stroke();
 g.fillStyle="#4a3426";g.beginPath();g.arc(x,y-48-bn,16,Math.PI*1.02,Math.PI*1.98);g.lineTo(x+12,y-46-bn);g.quadraticCurveTo(x,y-54-bn,x-12,y-46-bn);g.fill();
 g.fillStyle="#222";g.beginPath();g.ellipse(x-6,y-42-bn,2.4,3.2,0,0,7);g.ellipse(x+6,y-42-bn,2.4,3.2,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(x-5.3,y-43.3-bn,1,0,7);g.arc(x+6.7,y-43.3-bn,1,0,7);g.fill();
 g.fillStyle="rgba(255,100,120,.45)";g.beginPath();g.arc(x-10,y-37-bn,3.2,0,7);g.arc(x+10,y-37-bn,3.2,0,7);g.fill();
 g.strokeStyle="#c0504d";g.lineWidth=1.6;g.beginPath();g.arc(x,y-38-bn,3.5,.2,Math.PI-.2);g.stroke();
 if(hat){g.font="24px serif";g.textAlign="center";g.fillText(hat,x,y-56-bn)}
 tx(name,x,y-74-bn,12,"#fff","rgba(0,0,0,.6)");
 if(say){g.font="bold 12px system-ui";const w=g.measureText(say).width+18;rr(x-w/2,y-104-bn,w,24,12,"#fff");g.fillStyle="#fff";g.beginPath();g.moveTo(x-5,y-81-bn);g.lineTo(x+5,y-81-bn);g.lineTo(x,y-75-bn);g.fill();tx(say,x,y-87-bn,12,"#223")}}
// ── Nhân vật chính dùng ảnh mascot chung: public/edu_character.png ──────────
// 2D vẽ thẳng ảnh (bóng đổ + nhún nhẹ khi bước); ảnh chưa tải xong thì tạm
// dùng nhân vật vector cũ để không bị trống. Đường dẫn tương đối vì trang
// SchoolMissionPage chèn <base href=BASE_URL> cho iframe srcdoc.
const PLAYER_AVATAR_SRC = "edu_character.png";
const playerAvatar = new Image();
let playerAvatarOK = false;
playerAvatar.onload = () => { playerAvatarOK = true; };
playerAvatar.onerror = () => { playerAvatarOK = false; };
playerAvatar.src = PLAYER_AVATAR_SRC;

function playerChr(x, y, name, t, mv) {
 const bn = Math.abs(Math.sin(t)) * 4 * mv;   // nhún lên xuống khi đi
 const sw = Math.sin(t) * mv;                 // lắc người rất nhẹ
 g.save();
 g.translate(x, y);
 g.rotate(sw * .03);
 g.fillStyle = "rgba(0,0,0,.25)";
 g.beginPath(); g.ellipse(0, 0, 19, 6.5, 0, 0, 7); g.fill();
 if (playerAvatarOK) {
  const H = 70, W = H * (playerAvatar.naturalWidth || 1) / (playerAvatar.naturalHeight || 1);
  g.drawImage(playerAvatar, -W / 2, -H + 2 - bn, W, H);
 } else {
  chr(0, 0, S.col, S.hat, "", t, null, mv);
 }
 g.restore();
 tx(name, x, y - 80 - bn, 12, "#fff", "rgba(0,0,0,.6)");
}

// ---- trang trí sân ----
`,y=`// ===== CONFIG: địa điểm sân trường, các lớp học, bàn ghế, NPC, cửa hàng, nhiệm vụ ngày =====
const P=[
{id:"shop",n:"🛍️ Cửa hàng",x:2600,y:220,w:320,h:260,c:"#f08fb0",r:"#c4437a",b:1},
{id:"can",n:"🍔 Nhà ăn",x:200,y:1240,w:420,h:330,c:"#f5d76e",r:"#d4a017",b:1},
{id:"garden",n:"🌸 Vườn trường",x:760,y:1240,w:520,h:400,c:"#9be07a",lv:1},
{id:"pet",n:"🐾 Vườn thú cưng",x:1820,y:1240,w:560,h:400,c:"#ffe082",lv:1},
{id:"gym",n:"🏃 Sân thể thao",x:2520,y:1240,w:480,h:400,c:"#a5d6a7",lv:2}];
const RM={math:{n:"Lớp Toán",f:"#eed9a8",b:"Hôm nay: Phép nhân ×",t:"Cô Hoa",c:"#ff6b9d",e:"🧮"},eng:{n:"Lớp Tiếng Anh",f:"#cfe6f7",b:"Good morning, class!",t:"Thầy Nam",c:"#4a90e2",e:"🔤"},sci:{n:"Phòng Khoa học",f:"#d6f0d9",b:"H₂O  •  CO₂  •  O₂",t:"Cô Lan",c:"#2fb583",e:"🧪"},van:{n:"Lớp Ngữ văn",f:"#f3d9e6",b:"Từ đồng nghĩa - trái nghĩa",t:"Thầy Minh",c:"#a55eea",e:"📖"},lib:{n:"Thư viện",f:"#f7ecd2",b:"📚 Đọc sách mỗi ngày!",t:"Chú Thủ thư",c:"#e67e22",e:"📚"},mus:{n:"Phòng Âm nhạc",f:"#fbe3f3",b:"♪ Do Re Mi Fa Sol ♪",t:"Cô Trâm",c:"#f368e0",e:"🎵"},art:{n:"Phòng Mỹ thuật",f:"#fdf0d5",b:"Vẽ ước mơ của bé ✏️",t:"Thầy Sơn",c:"#f39c12",e:"🎨"},tin:{n:"Phòng Tin học",f:"#e0f7fa",b:"Máy tính · Internet an toàn 🌐",t:"Thầy Kiên",c:"#00b8d4",e:"💻"},gv:{n:"Phòng Giáo viên",f:"#ede7f6",b:"Thông báo tuần mới 📋",t:"Cô Hiệu trưởng",c:"#7c4dff",e:"🧑‍🏫"}};
const KS=["math","eng","sci","van"],DX={math:400,eng:1150,sci:1900,van:2650,lib:1700};
const KS2=["lib"]; // các phòng ở tầng 2
const KSS=["mus","tin","art","gv"],DXS={mus:600,tin:1150,art:2250,gv:2800}; // các phòng ở mặt NAM sảnh tầng 1 (Âm nhạc, Mỹ thuật)
// 10 bàn học (2 hàng × 5 bàn) — cả 10 chỗ đều có bạn ngồi
const desks=[];for(let j=0;j<2;j++)for(let i=0;i<5;i++)desks.push([110+i*170,320+j*100]);
const cols=["#ff6b9d","#6bcbff","#b28dff","#7be0a0","#ffd23f","#ff8a5b","#4ecdc4","#e84393","#f368e0","#00d2d3","#ff9f43","#54a0ff","#10ac84","#a55eea"];
const nm=["Mít","Bơ","Na","Su","Kem","Bin","Mun","Tôm","Đậu","Cà","Ớt","Xoài","Bí","Mía"];
const hs=["🎓","🎀","🧢","🌸","","👑","","🎓","🎀","🧢","","🌸","👑",""];
const studs=desks.map((d,i)=>({x:d[0]+45,y:d[1]+14,c:cols[i%cols.length],n:nm[i],on:i!=2&&i!=5&&i!=8}));
// 14 bạn học sinh chạy khắp sân + hành lang (sân mới rộng 3200 x 2000)
const npcs=nm.map((n,i)=>({
 n,sc:i<8?"out":i<12?"hall":"out",
 b:i<8?[240,640,2960,1180]:[280,240,3120,520],
 x:300+Math.random()*((i>=8&&i<12)?2750:2600),y:i<8?680+Math.random()*480:260+Math.random()*220,
 tx:0,ty:0,c:cols[i],h:hs[i],say:0,t:Math.random()*5,mv:0
}));
const hatShop=[["",0],["🎓",30],["🎀",40],["🧢",30],["🌸",50],["👑",120]],colShop=[["#ff9f43",0],["#54a0ff",20],["#ee5a6f",20],["#10ac84",20],["#a55eea",20],["#2d3436",35]];
// Nhiệm vụ ngày: k=loại, t=tên, n=mục tiêu, c=xu, g=ngọc, p=ĐIỂM NHIỆM VỤ (⭐)
const QU=[{k:"math",t:"Đúng 5 bài Toán",n:5,c:40,g:1,p:10},{k:"eng",t:"Học 5 từ Tiếng Anh",n:5,c:40,g:1,p:10},{k:"sci",t:"Đúng 5 câu Khoa học",n:5,c:50,g:2,p:15},{k:"van",t:"Đúng 5 câu Ngữ văn",n:5,c:50,g:2,p:15},{k:"flower",t:"Thu hoạch 6 cây trồng",n:6,c:60,g:2,p:15},{k:"read",t:"Đọc 3 truyện Thư viện",n:3,c:40,g:1,p:10},{k:"exam",t:"Thi đạt ≥80%",n:1,c:60,g:2,p:20},{k:"chat",t:"Nói chuyện 3 bạn",n:3,c:30,g:1,p:5},{k:"pet",t:"Chăm sóc thú cưng 5 lần",n:5,c:50,g:2,p:15}];
`,ee=`// ===== CORE: canvas, hàm tiện ích $ và sh (xáo trộn), tự co giãn màn hình =====
const cv=document.getElementById("c"),g=cv.getContext("2d");
const $=id=>document.getElementById(id);
let W=0,H=0,dpr=1;
function rs(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr}
addEventListener("resize",rs);rs();
const sh=a=>a.map(x=>x).sort(()=>Math.random()-.5);
`,b=`// ===== DATA: nạp + kiểm tra dữ liệu câu hỏi/bài thi (mặc định từ data/questions.js, hoặc bản bạn sửa trong game) =====
let DATA=null;
const DEF_DATA=()=>JSON.parse(JSON.stringify(QUESTION_DATA)); // lấy từ data/questions.js
const ST=()=>Object.assign({questionsPerLesson:3,coinsPerCorrect:8,xpPerCorrect:6,energyPerLesson:10,energyPerExam:15},DATA.settings||{});
function vq(q,w){return(!q||typeof q.q!="string"||!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)?"Câu hỏi sai định dạng ở "+w+" (cần q, options[], answer là số thứ tự bắt đầu từ 0)":""}
function vd(d){if(!d||typeof d!="object"||!d.subjects)return "Thiếu mục subjects";
 for(const k of KS){const s=d.subjects[k];if(!s)return "Thiếu môn "+k;if(!["math","vocab","quiz"].includes(s.mode))return "Môn "+k+": mode phải là math, vocab hoặc quiz";
  if(s.mode=="vocab"&&!(s.vocab||[]).length)return "Môn "+k+" thiếu vocab";
  if(s.mode=="quiz"){if(!(s.questions||[]).length)return "Môn "+k+" thiếu questions";for(let i=0;i<s.questions.length;i++){const e=vq(s.questions[i],k+" #"+(i+1));if(e)return e}}}
 for(const e of d.exams||[]){if(!e.id||!KS.includes(e.subject)||!(e.questions||[]).length)return "Bài thi thiếu id / subject / questions";for(let i=0;i<e.questions.length;i++){const r=vq(e.questions[i],e.id+" #"+(i+1));if(r)return r}}
 return ""}
function loadData(){DATA=DEF_DATA();try{const c=localStorage.getItem("tvv_data");if(c){const x=JSON.parse(c);if(!vd(x))DATA=x}}catch(e){}}
`,x=`// ===== GARDEN: Vườn trường — đồng bộ toàn bộ logic từ GardenPage.jsx =====
// Bao gồm: Trồng cây, Tưới nước, Bón phân, Thu hoạch (cộng coin vào gq_coin_wallet_v1),
// Cửa hàng hạt giống, Kho đồ vật phẩm, và Giải toán nhận nước.

(function () {
  /* ============================================================
     CẤU HÌNH CÂY TRỒNG & VẬT PHẨM (Khớp 100% GardenPage.jsx)
  ============================================================ */
  const PLANT_CONFIG = {
    sunflower: {
      name: "Hoa hướng dương",
      kind: "bloom",
      stageCount: 3,
      growthTime: 5 * 60 * 1000, // 5 phút
      harvestCoin: 20,
      seedPrice: 5,
      rarity: "common",
      icon: "🌻",
      desc: "Hoa rực rỡ dưới nắng ấm",
      stages: ["🌱", "🌿", "🌻"]
    },
    apple: {
      name: "Cây táo",
      kind: "fruitTree",
      stageCount: 4,
      growthTime: 30 * 60 * 1000, // 30 phút
      harvestCoin: 50,
      seedPrice: 15,
      rarity: "common",
      icon: "🍎",
      desc: "Quả táo ngọt mọng nước",
      stages: ["🌱", "🌿", "🌳", "🍎"]
    },
    cherry: {
      name: "Cây anh đào",
      kind: "bloom",
      stageCount: 3,
      growthTime: 2 * 60 * 60 * 1000, // 2 giờ
      harvestCoin: 120,
      seedPrice: 40,
      rarity: "rare",
      icon: "🌸",
      desc: "Cánh hoa hồng phấn dịu dàng",
      stages: ["🌱", "🌿", "🌸"]
    },
    oak: {
      name: "Cây cổ thụ",
      kind: "fruitTree",
      stageCount: 3,
      growthTime: 12 * 60 * 60 * 1000, // 12 giờ
      harvestCoin: 500,
      seedPrice: 150,
      rarity: "epic",
      icon: "🌳",
      desc: "Cổ thụ che bóng mát sân trường",
      stages: ["🌱", "🌿", "🌳"]
    },
    magic: {
      name: "Cây thần kỳ",
      kind: "aura",
      stageCount: 4,
      growthTime: 24 * 60 * 60 * 1000, // 24 giờ
      harvestCoin: 1000,
      seedPrice: 400,
      rarity: "legendary",
      icon: "✨",
      desc: "Cây phép thuật phát sáng lung linh",
      stages: ["🌱", "🌿", "🔮", "✨"]
    }
  };

  const RARITY_BADGE = {
    common: { bg: "#EEF0EC", text: "#556050", label: "Thường" },
    rare: { bg: "#E4EEFA", text: "#2A6496", label: "Hiếm" },
    epic: { bg: "#F0E6FA", text: "#7A3DA8", label: "Sử thi" },
    legendary: { bg: "#FCEFD6", text: "#B87010", label: "Huyền thoại" }
  };

  const ITEM_CONFIG = {
    basic_fertilizer: { name: "Phân bón thường", type: "consumable", price: 20, boost: 15, desc: "Thúc cây lớn nhanh +15%", icon: "🌱" },
    premium_fertilizer: { name: "Phân bón cao cấp", type: "consumable", price: 55, boost: 40, desc: "Thúc cây lớn nhanh +40%", icon: "🌟" },
    miracle_fertilizer: { name: "Phân bón thần kỳ", type: "consumable", price: 150, boost: 100, desc: "Cây chín ngay lập tức!", icon: "✨" },
    golden_can: { name: "Bình tưới vàng", type: "upgrade", price: 300, boost: 20, desc: "Tưới nước tăng +20% vĩnh viễn", icon: "🪙" }
  };

  const MATH_QUESTIONS = [
    { q: "12 + 8 = ?", o: ["18", "20", "22", "19"], a: 1 },
    { q: "15 - 7 = ?", o: ["9", "8", "7", "6"], a: 1 },
    { q: "6 × 7 = ?", o: ["42", "48", "36", "44"], a: 0 },
    { q: "56 ÷ 8 = ?", o: ["6", "8", "7", "9"], a: 2 },
    { q: "25 + 37 = ?", o: ["60", "62", "58", "64"], a: 1 },
    { q: "81 ÷ 9 = ?", o: ["8", "9", "7", "10"], a: 1 },
    { q: "14 × 3 = ?", o: ["40", "42", "38", "44"], a: 1 },
    { q: "100 - 45 = ?", o: ["50", "55", "60", "45"], a: 1 },
    { q: "9 × 9 = ?", o: ["81", "72", "90", "89"], a: 0 },
    { q: "72 ÷ 6 = ?", o: ["11", "13", "12", "14"], a: 2 }
  ];

  const WATER_MAX = 50;
  const WATER_REGEN_MS = 5 * 60 * 1000;
  const TOTAL_SLOTS = 6;

  /* ============================================================
     LƯU TRỮ VÀ TÍNH TOÁN TIẾN ĐỘ THỜI GIAN THỰC
  ============================================================ */
  function loadGardenSlots() {
    try {
      const raw = localStorage.getItem("school_garden_slots_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === TOTAL_SLOTS) return parsed;
      }
    } catch (e) {}
    const init = [];
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      init.push({ index: i, plant: null });
    }
    return init;
  }

  function saveGardenSlots(slots) {
    try {
      localStorage.setItem("school_garden_slots_v1", JSON.stringify(slots));
    } catch (e) {}
  }

  function loadGardenInventory() {
    try {
      const raw = localStorage.getItem("school_garden_inv_v1");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { basic_fertilizer: 1, premium_fertilizer: 0, miracle_fertilizer: 0, golden_can: 0 };
  }

  function saveGardenInventory(inv) {
    try {
      localStorage.setItem("school_garden_inv_v1", JSON.stringify(inv));
    } catch (e) {}
  }

  function loadWaterDrops() {
    try {
      const r = localStorage.getItem("school_garden_water_v1");
      return r !== null ? Math.min(WATER_MAX, Math.max(0, Number(r) || 0)) : 10;
    } catch (e) {
      return 10;
    }
  }

  function saveWaterDrops(n) {
    try {
      localStorage.setItem("school_garden_water_v1", String(Math.min(WATER_MAX, Math.max(0, n))));
    } catch (e) {}
  }

  function checkWaterRegen() {
    try {
      const last = Number(localStorage.getItem("school_garden_last_water_regen")) || Date.now();
      const now = Date.now();
      const elapsed = now - last;
      if (elapsed >= WATER_REGEN_MS) {
        const added = Math.floor(elapsed / WATER_REGEN_MS);
        if (added > 0) {
          const current = loadWaterDrops();
          const next = Math.min(WATER_MAX, current + added);
          saveWaterDrops(next);
          localStorage.setItem("school_garden_last_water_regen", String(now - (elapsed % WATER_REGEN_MS)));
        }
      }
    } catch (e) {}
  }

  function formatTime(ms) {
    if (ms <= 0) return "Sẵn sàng!";
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const h = Math.floor(m / 60);
    if (h > 0) return \`\${h}h \${m % 60}m\`;
    return \`\${m}p \${s < 10 ? "0" : ""}\${s}s\`;
  }

  function getPlantStatus(slot) {
    if (!slot || !slot.plant) return { progress: 0, remainingMs: 0, isReady: false, stageIdx: 0, cfg: null };
    const cfg = PLANT_CONFIG[slot.plant.plantType];
    if (!cfg) return { progress: slot.plant.progress || 0, remainingMs: 0, isReady: true, stageIdx: 0, cfg: null };

    if (slot.plant.isReady || (slot.plant.progress || 0) >= 100) {
      return { progress: 100, remainingMs: 0, isReady: true, stageIdx: cfg.stageCount - 1, cfg };
    }

    const baseProgress = slot.plant.progress || 0;
    const elapsed = Date.now() - (slot.plant.updatedAt || slot.plant.plantedAt || Date.now());
    const growth = (elapsed / cfg.growthTime) * 100;
    const progress = Math.min(100, baseProgress + growth);
    const isReady = progress >= 100;
    const remainingMs = Math.max(0, cfg.growthTime * (1 - progress / 100));

    // Tính stage icon
    const stageIdx = Math.min(cfg.stageCount - 1, Math.floor((progress / 100) * cfg.stageCount));
    return { progress, remainingMs, isReady, stageIdx, cfg };
  }

  /* ============================================================
     STYLE CSS CHO VƯỜN TRƯỜNG
  ============================================================ */
  function injectGardenStyle() {
    if (document.getElementById("garden-custom-css")) return;
    const style = document.createElement("style");
    style.id = "garden-custom-css";
    style.textContent = \`
      .gdn-wrap {
        display: flex;
        flex-direction: column;
        gap: 12px;
        text-align: left;
        max-width: 580px;
        margin: 0 auto;
        color: #2c3e50;
      }
      .gdn-hud {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: linear-gradient(135deg, #e8f5e9, #c8e6c9);
        border: 2px solid #81c784;
        border-radius: 16px;
        padding: 8px 14px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.06);
      }
      .gdn-hud-stats {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .gdn-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: #fff;
        border: 1.5px solid #a5d6a7;
        padding: 4px 10px;
        border-radius: 12px;
        font-weight: 800;
        font-size: 13.5px;
        color: #2e7d32;
      }
      .gdn-btn-sm {
        background: #4caf50;
        color: #fff;
        border: none;
        border-radius: 10px;
        padding: 4px 8px;
        font-weight: 700;
        font-size: 11.5px;
        cursor: pointer;
        box-shadow: 0 2px 0 #2e7d32;
        transition: transform .1s;
      }
      .gdn-btn-sm:active {
        transform: translateY(2px);
        box-shadow: none;
      }
      .gdn-actions {
        display: flex;
        gap: 8px;
      }
      .gdn-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 10px;
      }
      .gdn-plot {
        background: #fffdf5;
        border: 2px solid #bcaaa4;
        border-radius: 16px;
        padding: 10px;
        text-align: center;
        position: relative;
        box-shadow: 0 4px 0 #a1887f;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        min-height: 140px;
        transition: transform .15s, border-color .15s;
      }
      .gdn-plot.empty {
        background: #fbf7ee;
        border-style: dashed;
        cursor: pointer;
      }
      .gdn-plot.empty:hover {
        background: #f1f8e9;
        border-color: #4caf50;
        transform: translateY(-2px);
      }
      .gdn-plot.ready {
        border-color: #ffd54f;
        background: linear-gradient(180deg, #fffde7, #fff9c4);
        box-shadow: 0 4px 0 #fbc02d, 0 0 14px rgba(255, 213, 79, 0.4);
        animation: gdnPulse 1.8s infinite;
      }
      @keyframes gdnPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.02); }
      }
      .gdn-plant-icon {
        font-size: 38px;
        line-height: 1;
        margin: 4px 0;
        user-select: none;
      }
      .gdn-plant-name {
        font-weight: 800;
        font-size: 13px;
        color: #37474f;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .gdn-pbar {
        height: 6px;
        background: #e0e0e0;
        border-radius: 4px;
        overflow: hidden;
        margin: 6px 0 4px;
      }
      .gdn-pbar-fill {
        height: 100%;
        background: linear-gradient(90deg, #81c784, #4caf50);
        transition: width .3s;
      }
      .gdn-pbar-ready {
        background: linear-gradient(90deg, #ffca28, #ffa000);
      }
      .gdn-time {
        font-size: 11px;
        font-weight: 700;
        color: #78909c;
      }
      .gdn-btn-row {
        display: flex;
        gap: 5px;
        margin-top: 6px;
      }
      .gdn-btn-action {
        flex: 1;
        border: none;
        border-radius: 10px;
        padding: 5px 4px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        transition: transform .1s;
      }
      .gdn-btn-water {
        background: #42a5f5;
        color: #fff;
        box-shadow: 0 2px 0 #1e88e5;
      }
      .gdn-btn-fert {
        background: #66bb6a;
        color: #fff;
        box-shadow: 0 2px 0 #43a047;
      }
      .gdn-btn-harvest {
        background: #ffa726;
        color: #fff;
        box-shadow: 0 2px 0 #fb8c00;
        width: 100%;
        font-size: 12.5px;
        padding: 7px;
      }
      .gdn-btn-remove {
        background: #ef5350;
        color: #fff;
        box-shadow: 0 2px 0 #e53935;
        width: 24px;
        padding: 0;
        flex: none;
      }
      .gdn-btn-action:active {
        transform: translateY(2px);
        box-shadow: none;
      }
      .gdn-modal-sub {
        background: #fff;
        border: 2px solid #81c784;
        border-radius: 18px;
        padding: 14px;
        margin-top: 8px;
      }
      .gdn-item-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: #f9fbe7;
        border: 1.5px solid #dce775;
        border-radius: 12px;
        padding: 8px 10px;
        margin-bottom: 8px;
        gap: 10px;
      }
      .gdn-tag {
        font-size: 10px;
        border-radius: 4px;
        padding: 1px 5px;
        font-weight: 700;
      }
    \`;
    document.head.appendChild(style);
  }

  /* ============================================================
     QUẢN LÝ TRẠNG THÁI GIAO DIỆN VƯỜN TRƯỜNG
  ============================================================ */
  let activeView = "main"; // "main" | "shop" | "inv" | "quiz"
  let gardenSlots = loadGardenSlots();
  let gardenInv = loadGardenInventory();
  let selectedSlotIndex = null;
  let gardenTimer = null;
  let currentQuiz = null;

  function refreshData() {
    checkWaterRegen();
    gardenSlots = loadGardenSlots();
    gardenInv = loadGardenInventory();
  }

  // Cập nhật hiển thị số coin trên giao diện nếu modal vườn đang mở
  window.updateGardenWalletHUD = function () {
    const el = document.getElementById("gdn-coin-val");
    if (el) el.textContent = S.coins.toLocaleString();
  };

  /* ============================================================
     HÀNH ĐỘNG: TRỒNG, TƯỚI, BÓN PHÂN, THU HOẠCH, NHỔ BỎ
  ============================================================ */
  function doPlantSeed(slotIdx, plantType) {
    const cfg = PLANT_CONFIG[plantType];
    if (!cfg) return;

    if (S.coins < cfg.seedPrice) {
      toast("🪙 Không đủ coin để mua hạt giống!");
      return;
    }

    // Trừ coin ví
    S.coins -= cfg.seedPrice;
    save(); // Lưu vào gq_coin_wallet_v1

    const now = Date.now();
    gardenSlots[slotIdx].plant = {
      plantType,
      progress: 0,
      plantedAt: now,
      updatedAt: now,
      isReady: false
    };
    saveGardenSlots(gardenSlots);

    toast(\`🌱 Đã gieo \${cfg.name}! (-\${cfg.seedPrice} 🪙)\`);
    activeView = "main";
    renderGardenModal();
  }

  function doWaterPlant(slotIdx) {
    const water = loadWaterDrops();
    if (water <= 0) {
      toast("💧 Hết nước! Hãy giải đố toán học để nhận nước nhé!");
      activeView = "quiz";
      renderGardenModal();
      return;
    }

    const slot = gardenSlots[slotIdx];
    if (!slot || !slot.plant) return;

    const st = getPlantStatus(slot);
    if (st.isReady) {
      toast("🎉 Cây đã chín! Hãy thu hoạch đi nào!");
      return;
    }

    // Tiêu 1 giọt nước
    saveWaterDrops(water - 1);

    // Tính lượng boost: nếu có bình tưới vàng => +20%, bình thường => +10%
    const boost = (gardenInv.golden_can || 0) > 0 ? 20 : 10;
    const nextProgress = Math.min(100, st.progress + boost);

    slot.plant.progress = nextProgress;
    slot.plant.updatedAt = Date.now();
    slot.plant.isReady = nextProgress >= 100;
    saveGardenSlots(gardenSlots);

    pop(\`+\${boost}% 💧\`);
    toast(\`💧 Đã tưới nước! (+\${boost}% lớn nhanh)\`);
    renderGardenModal();
  }

  function doFertilizerPlant(slotIdx, itemId) {
    const item = ITEM_CONFIG[itemId];
    if (!item) return;

    const count = gardenInv[itemId] || 0;
    if (count <= 0) {
      toast("🎒 Hết phân bón này rồi! Vào kho đồ mua thêm nhé!");
      return;
    }

    const slot = gardenSlots[slotIdx];
    if (!slot || !slot.plant) return;

    const st = getPlantStatus(slot);
    if (st.isReady) {
      toast("🎉 Cây đã chín rồi!");
      return;
    }

    gardenInv[itemId] = count - 1;
    saveGardenInventory(gardenInv);

    const boost = item.boost;
    const nextProgress = Math.min(100, st.progress + boost);
    slot.plant.progress = nextProgress;
    slot.plant.updatedAt = Date.now();
    slot.plant.isReady = nextProgress >= 100;
    saveGardenSlots(gardenSlots);

    pop(\`+\${boost}% 🌱\`);
    toast(\`✨ Bón \${item.name}! Cây tăng +\${boost}%!\`);
    renderGardenModal();
  }

  function doHarvestPlant(slotIdx) {
    const slot = gardenSlots[slotIdx];
    if (!slot || !slot.plant) return;

    const st = getPlantStatus(slot);
    if (!st.isReady) {
      toast("⏳ Cây chưa chín, hãy tưới nước thêm nhé!");
      return;
    }

    const reward = st.cfg ? st.cfg.harvestCoin : 20;

    // Cộng coin vào ví
    S.coins += reward;
    S.xp += 15;
    save(); // Lưu ngay vào gq_coin_wallet_v1

    // Làm sạch ô đất
    slot.plant = null;
    saveGardenSlots(gardenSlots);

    pop(\`+\${reward}🪙 +15XP\`);
    toast(\`🎉 Thu hoạch \${st.cfg.name}! Nhận +\${reward} 🪙 và +15 XP!\`);
    renderGardenModal();
  }

  function doRemovePlant(slotIdx) {
    if (!confirm("Bạn có chắc muốn nhổ bỏ cây này để lấy lại đất trồng không?")) return;
    const slot = gardenSlots[slotIdx];
    if (slot) {
      slot.plant = null;
      saveGardenSlots(gardenSlots);
      toast("Đã dọn sạch ô đất!");
      renderGardenModal();
    }
  }

  function doBuyItem(itemId) {
    const item = ITEM_CONFIG[itemId];
    if (!item) return;

    if (item.type === "upgrade" && (gardenInv[itemId] || 0) > 0) {
      toast("Bạn đã sở hữu nâng cấp này rồi!");
      return;
    }

    if (S.coins < item.price) {
      toast("🪙 Không đủ coin để mua vật phẩm này!");
      return;
    }

    S.coins -= item.price;
    save();

    gardenInv[itemId] = (gardenInv[itemId] || 0) + 1;
    saveGardenInventory(gardenInv);

    toast(\`✅ Đã mua \${item.name}! (-\${item.price} 🪙)\`);
    renderGardenModal();
  }

  function pickRandomQuiz() {
    currentQuiz = MATH_QUESTIONS[Math.floor(Math.random() * MATH_QUESTIONS.length)];
  }

  function answerQuiz(idx) {
    if (!currentQuiz) return;
    if (idx === currentQuiz.a) {
      const current = loadWaterDrops();
      saveWaterDrops(current + 1);
      pop("+1 💧");
      toast("✅ Chính xác! Bạn nhận được +1 giọt nước 💧!");
      pickRandomQuiz();
      renderGardenModal();
    } else {
      toast("❌ Chưa đúng rồi! Thử lại câu khác nhé!");
      pickRandomQuiz();
      renderGardenModal();
    }
  }

  /* ============================================================
     RENDER GIAO DIỆN MODAL VƯỜN TRƯỜNG
  ============================================================ */
  function renderGardenModal() {
    injectGardenStyle();
    refreshData();

    const water = loadWaterDrops();
    const plantedCount = gardenSlots.filter(s => s.plant).length;

    let html = \`
      <div class="gdn-wrap">
        <!-- HEADER HUD -->
        <div class="gdn-hud">
          <div class="gdn-hud-stats">
            <span style="font-size:22px;">🌸</span>
            <div>
              <div style="font-weight:900;font-size:16px;color:#1b5e20;">VƯỜN TRƯỜNG VUI VẺ</div>
              <div style="font-size:11.5px;color:#455a64;">Trồng cây, thu hoạch & nhận coin tài khoản!</div>
            </div>
          </div>
          <div class="gdn-actions">
            <button class="gdn-btn-sm" style="background:#f57c00;" onclick="window.petGarden()">🐾 Thú cưng</button>
            <button class="gdn-btn-sm" style="background:#546e7a;" onclick="window.closeGardenModal()">✕ Đóng</button>
          </div>
        </div>

        <!-- THANH CHỈ SỐ -->
        <div style="display:flex;justify-content:space-between;align-items:center;background:#fff;padding:8px 12px;border-radius:14px;border:1.5px solid #cfd8dc;">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <span class="gdn-badge">🪙 <b id="gdn-coin-val">\${S.coins.toLocaleString()}</b> Coin</span>
            <span class="gdn-badge">💧 <b>\${water}</b>/\${WATER_MAX}</span>
            <button class="gdn-btn-sm" style="background:#29b6f6;" onclick="window.setGardenView('quiz')">➕ Nhận nước</button>
            <span class="gdn-badge" style="color:#5d4037;">🌱 <b>\${plantedCount}</b>/\${TOTAL_SLOTS} ô</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="gdn-btn-sm" style="background:#8bc34a;" onclick="window.setGardenView('shop')">🌾 Mua hạt</button>
            <button class="gdn-btn-sm" style="background:#ab47bc;" onclick="window.setGardenView('inv')">🎒 Kho đồ</button>
          </div>
        </div>
    \`;

    // VIEW: CỬA HÀNG HẠT GIỐNG
    if (activeView === "shop") {
      html += \`
        <div class="gdn-modal-sub">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <b style="font-size:15px;color:#2e7d32;">🌾 CỬA HÀNG HẠT GIỐNG</b>
            <button class="gdn-btn-sm" style="background:#78909c;" onclick="window.setGardenView('main')">← Về vườn</button>
          </div>
          <p style="font-size:12px;color:#607d8b;margin:0 0 10px;">Chọn hạt giống để gieo vào \${selectedSlotIndex !== null ? \`ô đất số \${selectedSlotIndex + 1}\` : "ô đất trống"}:</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
      \`;

      Object.entries(PLANT_CONFIG).forEach(([type, c]) => {
        const canAfford = S.coins >= c.seedPrice;
        const badge = RARITY_BADGE[c.rarity] || RARITY_BADGE.common;
        html += \`
          <div class="gdn-item-card" style="opacity:\${canAfford ? '1' : '0.6'};">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:28px;">\${c.icon}</span>
              <div>
                <div style="font-weight:800;font-size:13.5px;">\${c.name} <span class="gdn-tag" style="background:\${badge.bg};color:\${badge.text}">\${badge.label}</span></div>
                <div style="font-size:11px;color:#546e7a;">⏰ \${formatTime(c.growthTime)} · Thu hoạch: <b>+\${c.harvestCoin} 🪙</b></div>
              </div>
            </div>
            <button class="gdn-btn-sm" style="background:\${canAfford ? '#43a047' : '#9e9e9e'};padding:6px 12px;font-size:12px;"
              \${canAfford ? \`onclick="window.plantSeedTarget('\${type}')"\` : 'disabled'}>
              🌾 \${c.seedPrice} 🪙
            </button>
          </div>
        \`;
      });

      html += \`</div></div>\`;
    }
    // VIEW: KHO ĐỒ / BÓN PHÂN
    else if (activeView === "inv") {
      html += \`
        <div class="gdn-modal-sub">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <b style="font-size:15px;color:#6a1b9a;">🎒 KHO ĐỒ & PHÂN BÓN</b>
            <button class="gdn-btn-sm" style="background:#78909c;" onclick="window.setGardenView('main')">← Về vườn</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
      \`;

      Object.entries(ITEM_CONFIG).forEach(([itemId, item]) => {
        const count = gardenInv[itemId] || 0;
        const isUpgrade = item.type === "upgrade";
        const canBuy = !isUpgrade && S.coins >= item.price;
        const canBuyUpgrade = isUpgrade && count === 0 && S.coins >= item.price;

        html += \`
          <div class="gdn-item-card">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:26px;">\${item.icon}</span>
              <div>
                <div style="font-weight:800;font-size:13.5px;">\${item.name} \${!isUpgrade ? \`<span style="color:#2e7d32;">(x\${count})</span>\` : ""}</div>
                <div style="font-size:11px;color:#546e7a;">\${item.desc}</div>
              </div>
            </div>
            <div>
              \${isUpgrade
                ? count > 0
                  ? \`<span class="gdn-tag" style="background:#c8e6c9;color:#2e7d32;font-size:12px;">Đã sở hữu ✅</span>\`
                  : \`<button class="gdn-btn-sm" style="background:#e91e63;" \${canBuyUpgrade ? \`onclick="window.buyGardenItem('\${itemId}')"\` : "disabled"}>Mua \${item.price} 🪙</button>\`
                : \`<button class="gdn-btn-sm" style="background:#8e24aa;" \${canBuy ? \`onclick="window.buyGardenItem('\${itemId}')"\` : "disabled"}>Mua \${item.price} 🪙</button>\`
              }
            </div>
          </div>
        \`;
      });

      html += \`</div></div>\`;
    }
    // VIEW: GIẢI TOÁN NHẬN NƯỚC (QUIZ)
    else if (activeView === "quiz") {
      if (!currentQuiz) pickRandomQuiz();
      html += \`
        <div class="gdn-modal-sub" style="text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <b style="font-size:15px;color:#0288d1;">💧 GIẢI TOÁN NHẬN NƯỚC TƯỚI CÂY</b>
            <button class="gdn-btn-sm" style="background:#78909c;" onclick="window.setGardenView('main')">← Về vườn</button>
          </div>
          <p style="font-size:12px;color:#546e7a;margin:0 0 10px;">Trả lời đúng nhận ngay +1 giọt nước 💧 tưới cây!</p>
          <div style="background:#e1f5fe;border:2px solid #81d4fa;border-radius:14px;padding:14px;margin-bottom:12px;">
            <span style="font-size:24px;font-weight:900;color:#01579b;">\${currentQuiz.q}</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      \`;

      currentQuiz.o.forEach((opt, idx) => {
        html += \`
          <button class="gdn-btn-sm" style="background:#0288d1;font-size:16px;padding:10px;border-radius:12px;" onclick="window.answerWaterQuiz(\${idx})">
            \${opt}
          </button>
        \`;
      });

      html += \`</div></div>\`;
    }
    // VIEW: LƯỚI Ô ĐẤT VƯỜN TRƯỜNG CHÍNH
    else {
      html += \`<div class="gdn-grid">\`;

      gardenSlots.forEach(slot => {
        const st = getPlantStatus(slot);

        if (!slot.plant) {
          // Ô ĐẤT TRỐNG
          html += \`
            <div class="gdn-plot empty" onclick="window.openSeedShopForPlot(\${slot.index})">
              <span style="font-size:11px;font-weight:700;color:#8d6e63;">Ô số \${slot.index + 1}</span>
              <div class="gdn-plant-icon" style="opacity:0.4;">🌱</div>
              <div style="font-size:12.5px;font-weight:800;color:#5d4037;">Đất trống</div>
              <button class="gdn-btn-sm" style="background:#689f38;margin-top:6px;">🌾 Gieo hạt</button>
            </div>
          \`;
        } else if (st.isReady) {
          // CÂY ĐÃ CHÍN SẴN SÀNG THU HOẠCH
          html += \`
            <div class="gdn-plot ready">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:10px;font-weight:800;color:#f57f17;">Ô \${slot.index + 1}</span>
                <span class="gdn-tag" style="background:#fff9c4;color:#f57f17;">Chín rộ! ✨</span>
              </div>
              <div class="gdn-plant-icon">\${st.cfg.icon}</div>
              <div class="gdn-plant-name">\${st.cfg.name}</div>
              <div class="gdn-pbar">
                <div class="gdn-pbar-fill gdn-pbar-ready" style="width:100%;"></div>
              </div>
              <button class="gdn-btn-action gdn-btn-harvest" onclick="window.harvestGardenPlot(\${slot.index})">
                🎉 Thu hoạch (+\${st.cfg.harvestCoin}🪙)
              </button>
            </div>
          \`;
        } else {
          // CÂY ĐANG LỚN
          const stageIcon = st.cfg.stages[st.stageIdx] || "🌿";
          const hasFert = (gardenInv.basic_fertilizer || 0) > 0 || (gardenInv.premium_fertilizer || 0) > 0 || (gardenInv.miracle_fertilizer || 0) > 0;

          html += \`
            <div class="gdn-plot">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:10px;font-weight:700;color:#78909c;">Ô \${slot.index + 1}</span>
                <button class="gdn-btn-action gdn-btn-remove" title="Nhổ bỏ" onclick="window.removeGardenPlot(\${slot.index})">🗑️</button>
              </div>
              <div class="gdn-plant-icon">\${stageIcon}</div>
              <div class="gdn-plant-name">\${st.cfg.name}</div>
              <div class="gdn-pbar">
                <div class="gdn-pbar-fill" style="width:\${Math.round(st.progress)}%;"></div>
              </div>
              <div class="gdn-time">⏳ \${formatTime(st.remainingMs)} (\${Math.round(st.progress)}%)</div>
              <div class="gdn-btn-row">
                <button class="gdn-btn-action gdn-btn-water" onclick="window.waterGardenPlot(\${slot.index})">
                  💧 Tưới
                </button>
                <button class="gdn-btn-action gdn-btn-fert" onclick="window.openFertilizerSelect(\${slot.index})">
                  \${hasFert ? "🌱 Bón" : "🛒 Mua"}
                </button>
              </div>
            </div>
          \`;
        }
      });

      html += \`</div>\`;
    }

    html += \`</div>\`;

    // Đưa vào #box và mở #modal
    modal(html);
  }

  /* ============================================================
     CỬA SỔ CHỌN PHÂN BÓN CHO Ô ĐẤT
  ============================================================ */
  function openFertilizerSelect(slotIdx) {
    const ferts = ["basic_fertilizer", "premium_fertilizer", "miracle_fertilizer"];
    const owned = ferts.filter(id => (gardenInv[id] || 0) > 0);

    if (owned.length === 0) {
      activeView = "inv";
      renderGardenModal();
      toast("🎒 Bạn chưa có phân bón! Hãy mua ở kho đồ nhé!");
      return;
    }

    let menu = \`
      <div style="text-align:center;padding:6px;">
        <h3 style="margin:0 0 10px;color:#2e7d32;">🌱 Chọn phân bón cho ô số \${slotIdx + 1}</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
    \`;

    owned.forEach(id => {
      const item = ITEM_CONFIG[id];
      const count = gardenInv[id] || 0;
      menu += \`
        <button class="gdn-btn-sm" style="background:#43a047;padding:10px;font-size:13px;display:flex;justify-content:space-between;align-items:center;"
          onclick="window.applyFertilizerToSlot(\${slotIdx}, '\${id}')">
          <span>\${item.icon} \${item.name} (\${item.desc})</span>
          <b>x\${count}</b>
        </button>
      \`;
    });

    menu += \`
        </div>
        <button class="gdn-btn-sm" style="background:#78909c;margin-top:12px;width:100%;" onclick="window.renderGardenModal()">← Quay lại</button>
      </div>
    \`;

    modal(menu);
  }

  /* ============================================================
     GẮN CÁC HÀM XỬ LÝ TOÀN CỤC CHO SỰ KIỆN HTML
  ============================================================ */
  window.setGardenView = function (v) {
    activeView = v;
    renderGardenModal();
  };

  window.openSeedShopForPlot = function (slotIdx) {
    selectedSlotIndex = slotIdx;
    activeView = "shop";
    renderGardenModal();
  };

  window.plantSeedTarget = function (plantType) {
    if (selectedSlotIndex === null) {
      const emptySlot = gardenSlots.find(s => !s.plant);
      if (emptySlot) selectedSlotIndex = emptySlot.index;
      else {
        toast("Vườn đã hết ô đất trống!");
        return;
      }
    }
    doPlantSeed(selectedSlotIndex, plantType);
  };

  window.waterGardenPlot = function (slotIdx) {
    doWaterPlant(slotIdx);
  };

  window.harvestGardenPlot = function (slotIdx) {
    doHarvestPlant(slotIdx);
  };

  window.removeGardenPlot = function (slotIdx) {
    doRemovePlant(slotIdx);
  };

  window.openFertilizerSelect = openFertilizerSelect;

  window.applyFertilizerToSlot = function (slotIdx, itemId) {
    doFertilizerPlant(slotIdx, itemId);
  };

  window.buyGardenItem = function (itemId) {
    doBuyItem(itemId);
  };

  window.answerWaterQuiz = function (idx) {
    answerQuiz(idx);
  };

  window.renderGardenModal = renderGardenModal;

  // Cho hệ thống Thú cưng 2.0 (nạp sau) dùng lại CSS + dừng timer của vườn
  window.__injectGardenStyle = injectGardenStyle;
  window.__gardenMathQuestions = MATH_QUESTIONS;
  window.__gardenStopTimer = function () {
    if (gardenTimer) {
      clearInterval(gardenTimer);
      gardenTimer = null;
    }
  };

  window.closeGardenModal = function () {
    if (gardenTimer) {
      clearInterval(gardenTimer);
      gardenTimer = null;
    }
    activeView = "main";
    selectedSlotIndex = null;
    close_();
  };

  /* ============================================================
     HÀM garden() CHÍNH: GHI ĐÈ HÀM garden() CỦA activities.js
     KHI BÉ BƯỚC VÀO KHU VỰC VƯỜN TRƯỜNG
  ============================================================ */
  window.garden = function () {
    // Mở vườn trường
    activeView = "main";
    selectedSlotIndex = null;
    renderGardenModal();

    // Chạy timer tự động cập nhật thời gian đếm ngược trực tiếp mỗi 1 giây
    if (gardenTimer) clearInterval(gardenTimer);
    gardenTimer = setInterval(() => {
      if (open_ && activeView === "main") {
        renderGardenModal();
      }
    }, 1000);
  };

  /* ============================================================
     HỆ THỐNG VƯỜN THÚ CƯNG (PET CARE & NURTURE)
     Đồng bộ trực tiếp với GardenPage.jsx, HomeScreen và PetPage.jsx
  ============================================================ */
  const PET_DEFAULT = {
    species: "dog",
    name: "Cún của tôi",
    color: "cream",
    level: 1,
    exp: 0,
    expNeeded: 200,
    mood: "happy",
    bonded: 10,
    totalCorrect: 0,
    totalWrong: 0
  };

  const PET_MOODS = {
    happy: { label: "Đang vui", emoji: "💛" },
    excited: { label: "Rất hào hứng", emoji: "🎉" },
    hungry: { label: "Đói rồi", emoji: "🍽️" },
    sleepy: { label: "Muốn ngủ", emoji: "😴" },
    sad: { label: "Buồn", emoji: "💙" }
  };

  const PET_TIPS = [
    "Cùng nhau khám phá thế giới tri thức nhé! 🐾",
    "Trả lời đúng đi, tôi hâm mộ bạn lắm! ✨",
    "Mỗi câu hỏi đúng là một bông hoa mới nở trong vườn~ 🌸",
    "Bạn học chăm chỉ quá đi, tớ rất vui! 🌟",
    "Nghỉ ngơi xíu cùng tớ rồi học tiếp nha! 🐾"
  ];

  function getPetStorageKey() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("edu_pet_v2.u")) return k;
    }
    return "edu_pet_v2";
  }

  function loadPetData() {
    try {
      const key = getPetStorageKey();
      const raw = localStorage.getItem(key) || localStorage.getItem("edu_pet_v2");
      if (raw) {
        const p = JSON.parse(raw);
        return Object.assign({}, PET_DEFAULT, p);
      }
    } catch (e) {}
    return Object.assign({}, PET_DEFAULT);
  }

  function savePetData(pet) {
    try {
      const key = getPetStorageKey();
      localStorage.setItem(key, JSON.stringify(pet));
      localStorage.setItem("edu_pet_v2", JSON.stringify(pet));
    } catch (e) {}
  }

  function checkPetLevelUp(pet) {
    let leveled = false;
    while (pet.exp >= (pet.expNeeded || 200) && pet.level < 99) {
      pet.exp -= pet.expNeeded;
      pet.level += 1;
      pet.expNeeded = Math.round(200 * Math.pow(1.18, pet.level - 1));
      pet.mood = "excited";
      leveled = true;
    }
    if (leveled) {
      const reward = pet.level * 30;
      S.coins += reward;
      save();
      pop(\`🎉 CẤP \${pet.level}! +\${reward}🪙\`);
      toast(\`🎉 \${pet.name} đã lên CẤP \${pet.level}! Thưởng +\${reward} 🪙 vào ví!\`);
    }
    return leveled;
  }

  function renderPetModal() {
    injectGardenStyle();
    const pet = loadPetData();
    const moodInfo = PET_MOODS[pet.mood] || PET_MOODS.happy;
    const petTip = PET_TIPS[Math.floor(Math.random() * PET_TIPS.length)];
    const expPercent = Math.min(100, Math.round(((pet.exp || 0) / (pet.expNeeded || 200)) * 100));

    const speciesEmoji = {
      dog: "🐶", cat: "🐱", bird: "🐦", fish: "🐟", monkey: "🐵"
    }[pet.species] || "🐶";

    let html = \`
      <div class="gdn-wrap">
        <!-- HEADER HUD -->
        <div class="gdn-hud" style="background:linear-gradient(135deg, #fff3e0, #ffe082);border-color:#ffb300;">
          <div class="gdn-hud-stats">
            <span style="font-size:24px;">🐾</span>
            <div>
              <div style="font-weight:900;font-size:16px;color:#e65100;">VƯỜN THÚ CƯNG CỦA BÉ</div>
              <div style="font-size:11.5px;color:#6d4c41;">Chăm sóc, vui chơi & cùng bạn thú cưng lớn lên!</div>
            </div>
          </div>
          <div class="gdn-actions">
            <button class="gdn-btn-sm" style="background:#43a047;" onclick="window.garden()">🌸 Vườn hoa</button>
            <button class="gdn-btn-sm" style="background:#546e7a;" onclick="close_()">✕ Đóng</button>
          </div>
        </div>

        <!-- THẺ THÔNG TIN THÚ CƯNG -->
        <div style="background:#fff;border:2px solid #ffcc80;border-radius:18px;padding:16px;box-shadow:0 6px 16px rgba(0,0,0,0.06);text-align:center;">
          <!-- HÌNH THÚ CƯNG & BONG BÓNG THOẠI -->
          <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:12px;">
            <div style="width:84px;height:84px;border-radius:50%;background:#fff8e1;border:3px solid #ffb300;display:flex;align-items:center;justify-content:center;font-size:46px;box-shadow:0 4px 10px rgba(255,179,0,0.25);animation:gdnPulse 2s infinite;">
              \${speciesEmoji}
            </div>
            <div style="background:#f5f5f5;border:1.5px solid #e0e0e0;border-radius:14px;padding:10px 14px;text-align:left;position:relative;max-width:240px;">
              <div style="font-size:10px;font-weight:800;color:#ff8f00;margin-bottom:2px;">💬 \${pet.name} nhắn nhủ:</div>
              <div style="font-size:12px;color:#37474f;line-height:1.35;font-weight:600;">"\${petTip}"</div>
            </div>
          </div>

          <!-- TÊN, CẤP, TÂM TÍNH -->
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:4px;">
            <span style="font-weight:900;font-size:18px;color:#bf360c;">\${pet.name}</span>
            <button class="gdn-btn-sm" style="background:#ffb74d;padding:2px 8px;font-size:11px;" onclick="window.renamePetPrompt()">✏️ Đổi tên</button>
            <span class="gdn-tag" style="background:#fff3e0;color:#e65100;border:1px solid #ffb74d;font-size:11px;">
              \${moodInfo.label} \${moodInfo.emoji}
            </span>
          </div>

          <div style="font-size:12px;color:#78909c;font-weight:700;margin-bottom:10px;">
            Cấp độ <b>\${pet.level}</b> · Thân thiết: <b>❤️ \${pet.bonded}%</b> · Ví: <b>🪙 \${S.coins.toLocaleString()}</b>
          </div>

          <!-- THANH KINH NGHIỆM EXP -->
          <div style="background:#f5f5f5;border-radius:12px;padding:8px 12px;border:1px solid #eee;margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#546e7a;margin-bottom:4px;">
              <span>Kinh nghiệm (EXP)</span>
              <span>\${pet.exp} / \${pet.expNeeded} EXP (\${expPercent}%)</span>
            </div>
            <div class="gdn-pbar" style="height:8px;margin:0;">
              <div class="gdn-pbar-fill" style="width:\${expPercent}%;background:linear-gradient(90deg, #ffb300, #ff8f00);"></div>
            </div>
          </div>

          <!-- 4 HÀNH ĐỘNG CHĂM SÓC -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button class="gdn-btn-action" style="background:#ff7043;color:#fff;padding:12px 10px;font-size:13px;border-radius:14px;box-shadow:0 3px 0 #d84315;"
              onclick="window.petActionFeed()">
              <div style="font-size:22px;margin-bottom:2px;">🍖</div>
              <b>Cho ăn ngon</b>
              <div style="font-size:10px;opacity:0.9;">-5 🪙 · +20 EXP</div>
            </button>

            <button class="gdn-btn-action" style="background:#42a5f5;color:#fff;padding:12px 10px;font-size:13px;border-radius:14px;box-shadow:0 3px 0 #1565c0;"
              onclick="window.petActionPlay()">
              <div style="font-size:22px;margin-bottom:2px;">🎾</div>
              <b>Chơi đùa</b>
              <div style="font-size:10px;opacity:0.9;">-10 ⚡ · +25 EXP · +5% ❤️</div>
            </button>

            <button class="gdn-btn-action" style="background:#26a69a;color:#fff;padding:12px 10px;font-size:13px;border-radius:14px;box-shadow:0 3px 0 #00695c;"
              onclick="window.petActionWash()">
              <div style="font-size:22px;margin-bottom:2px;">🛁</div>
              <b>Tắm rửa & Vuốt</b>
              <div style="font-size:10px;opacity:0.9;">Miễn phí · +15 EXP</div>
            </button>

            <button class="gdn-btn-action" style="background:#ab47bc;color:#fff;padding:12px 10px;font-size:13px;border-radius:14px;box-shadow:0 3px 0 #6a1b9a;"
              onclick="window.petActionRest()">
              <div style="font-size:22px;margin-bottom:2px;">💤</div>
              <b>Nghỉ ngơi</b>
              <div style="font-size:10px;opacity:0.9;">⚡ Hồi phục +25 năng lượng</div>
            </button>
          </div>
        </div>
      </div>
    \`;

    modal(html);
  }

  window.petActionFeed = function () {
    if (S.coins < 5) {
      toast("🪙 Cần ít nhất 5 coin để mua thức ăn cho bé!");
      return;
    }
    S.coins -= 5;
    save();

    const pet = loadPetData();
    pet.exp = (pet.exp || 0) + 20;
    pet.mood = "excited";
    pet.bonded = Math.min(100, (pet.bonded || 10) + 3);
    checkPetLevelUp(pet);
    savePetData(pet);

    pop("+20 EXP 🍖");
    toast(\`🍖 Đã cho \${pet.name} ăn ngon lành! (-5 🪙, +20 EXP)\`);
    renderPetModal();
  };

  window.petActionPlay = function () {
    if (S.en < 10) {
      toast("⚡ Bạn đã hết năng lượng! Hãy nghỉ ngơi hoặc ăn uống tại Căng tin!");
      return;
    }
    S.en -= 10;

    const pet = loadPetData();
    pet.exp = (pet.exp || 0) + 25;
    pet.bonded = Math.min(100, (pet.bonded || 10) + 5);
    pet.mood = "happy";
    checkPetLevelUp(pet);
    savePetData(pet);

    pop("+25 EXP 🎾");
    toast(\`🎾 Bạn đã cùng \${pet.name} chơi bóng thật vui vẻ! (+25 EXP, Thân thiết +5%)\`);
    renderPetModal();
  };

  window.petActionWash = function () {
    const pet = loadPetData();
    pet.exp = (pet.exp || 0) + 15;
    pet.mood = "excited";
    checkPetLevelUp(pet);
    savePetData(pet);

    pop("+15 EXP 🛁");
    toast(\`🛁 \${pet.name} đã được tắm rửa sạch sẽ, thơm tho! (+15 EXP)\`);
    renderPetModal();
  };

  window.petActionRest = function () {
    S.en = Math.min(100, S.en + 25);
    const pet = loadPetData();
    pet.mood = "happy";
    savePetData(pet);

    pop("+25 ⚡");
    toast(\`💤 Cả bạn và \${pet.name} đã ngủ một giấc thật ngon! (⚡ +25 Năng lượng)\`);
    renderPetModal();
  };

  window.renamePetPrompt = function () {
    const pet = loadPetData();
    const newName = prompt(\`Nhập tên mới cho \${pet.name}:\`, pet.name);
    if (newName && newName.trim() && newName.trim() !== pet.name) {
      pet.name = newName.trim();
      savePetData(pet);
      toast(\`Đã đổi tên thú cưng thành "\${pet.name}"!\`);
      renderPetModal();
    }
  };

  window.petGarden = function () {
    if (gardenTimer) {
      clearInterval(gardenTimer);
      gardenTimer = null;
    }
    renderPetModal();
  };

  console.log("✔ Đã nạp thành công hệ thống Vườn trường và Vườn thú cưng vào School Mission!");
})();

/* ============================================================
   THÚ CƯNG 2.0 — cấp độ, kỹ năng, phụ kiện, thành tựu
   Toàn bộ trạng thái nằm trong S.pet nên được lưu localStorage
   VÀ đồng bộ lên backend qua school-save (gameState.pet).
============================================================ */
(function () {
  const FOODS = PET_FOODS;
  const MOODS = {
    happy:   { label: "Đang vui",      emoji: "💛" },
    excited: { label: "Rất hào hứng",  emoji: "🎉" },
    hungry:  { label: "Đói bụng",      emoji: "🍽️" },
    sleepy:  { label: "Buồn ngủ",      emoji: "😴" },
    sad:     { label: "Hơi buồn",      emoji: "💙" }
  };
  const ACCESSORIES = {
    bow:     { name: "Nơ hồng",    icon: "🎀", price: 60,  bond: 5,  desc: "Dễ thương hết nấc" },
    glasses: { name: "Kính mát",   icon: "🕶️", price: 90,  bond: 6,  desc: "Ngầu đét" },
    scarf:   { name: "Khăn quàng", icon: "🧣", price: 80,  bond: 6,  desc: "Ấm áp mùa đông" },
    crown:   { name: "Vương miện", icon: "👑", price: 180, bond: 10, desc: "Thú cưng hoàng gia" }
  };
  const MILESTONES = [
    { lv: 1,  icon: "🍖", name: "Cho ăn" },
    { lv: 2,  icon: "🎾", name: "Chơi đùa" },
    { lv: 3,  icon: "🛁", name: "Tắm rửa" },
    { lv: 4,  icon: "📚", name: "Dạy học" },
    { lv: 5,  icon: "🎀", name: "Phụ kiện" },
    { lv: 7,  icon: "✨", name: "Tiến hóa" },
    { lv: 10, icon: "🌟", name: "Kỹ năng học tập" },
    { lv: 15, icon: "🏅", name: "Danh hiệu" },
    { lv: 20, icon: "👑", name: "Thần thú" }
  ];
  const ACHIEVEMENTS = [
    { id: "feed10", icon: "🍖", name: "Đầu bếp nhí",           desc: "Cho thú cưng ăn 10 lần",   reward: 60,  check: p => (p.totalFeeds || 0) >= 10 },
    { id: "play10", icon: "🎾", name: "Bạn chơi thân",         desc: "Chơi đùa 10 lần",          reward: 60,  check: p => (p.totalPlays || 0) >= 10 },
    { id: "wash10", icon: "🛁", name: "Thú cưng thơm tho",     desc: "Tắm rửa 10 lần",           reward: 50,  check: p => (p.totalWashes || 0) >= 10 },
    { id: "bond100",icon: "❤️", name: "Đôi bạn thân",          desc: "Thân thiết đạt 100%",      reward: 150, check: p => (p.bonded || 0) >= 100 },
    { id: "lv5",    icon: "🌟", name: "Lớn nhanh như thổi",    desc: "Thú cưng đạt cấp 5",       reward: 100, check: p => (p.level || 1) >= 5 },
    { id: "lv10",   icon: "🏆", name: "Người bạn tri kỷ",      desc: "Thú cưng đạt cấp 10",      reward: 200, check: p => (p.level || 1) >= 10 },
    { id: "lv20",   icon: "👑", name: "Thần thú huyền thoại",  desc: "Thú cưng đạt cấp 20",      reward: 500, check: p => (p.level || 1) >= 20 }
  ];

  let migrated = false;
  let currentTeach = null;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function speciesInfo(pet) { return PET_SPECIES[pet.species] || PET_SPECIES.dog; }
  function accessoryInfo(pet) { return pet.equipped ? ACCESSORIES[pet.equipped] : null; }

  function petStage(pet) {
    const lv = pet.level || 1;
    if (lv >= 20) return { name: "Thần thú",       icon: "👑", color: "#ffd54f" };
    if (lv >= 15) return { name: "Anh hùng",       icon: "🏅", color: "#ffb300" };
    if (lv >= 10) return { name: "Chiến binh",     icon: "🌟", color: "#7cb342" };
    if (lv >= 5)  return { name: "Bạn nhỏ",        icon: "🌿", color: "#4fc3f7" };
    return { name: "Bé cưng", icon: "🌱", color: "#aed581" };
  }

  function petTitle(pet) {
    const lv = pet.level || 1;
    if (lv >= 20) return "Thần thú huyền thoại";
    if (lv >= 15) return "Anh hùng sân trường";
    if (lv >= 10) return "Chiến binh tri thức";
    if (lv >= 5)  return "Người bạn nhỏ";
    return "Bé cưng tập sự";
  }

  function needExp(pet) {
    return Math.max(50, Number(pet.expNeeded) || Math.round(200 * Math.pow(1.18, (pet.level || 1) - 1)));
  }

  function updateMood(pet) {
    if ((pet.hunger ?? 80) < 30) pet.mood = "hungry";
    else if ((pet.energy ?? 80) < 25) pet.mood = "sleepy";
    else if ((pet.happy ?? 80) < 40) pet.mood = "sad";
    else if ((pet.happy ?? 80) > 85 && (pet.bonded || 0) > 60) pet.mood = "excited";
    else pet.mood = "happy";
  }

  function decayPet(pet) {
    const now = Date.now();
    const last = Number(pet.lastCareAt) || now;
    const steps = Math.min(48, Math.floor((now - last) / (10 * 60 * 1000)));
    if (steps > 0) {
      pet.hunger = clamp((pet.hunger ?? 80) - steps * 2, 5, 100);
      pet.happy  = clamp((pet.happy  ?? 80) - steps * 1.5, 5, 100);
      pet.clean  = clamp((pet.clean  ?? 80) - steps * 1.2, 5, 100);
      pet.energy = clamp((pet.energy ?? 80) - steps * 1.5, 5, 100);
      pet.lastCareAt = now;
    }
    updateMood(pet);
  }

  function ensurePet() {
    if (!S.pet || typeof S.pet !== "object") S.pet = defaultPetState();
    const base = defaultPetState();
    S.pet = Object.assign({}, base, S.pet);
    S.pet.food = Object.assign({}, base.food, S.pet.food || {});
    S.pet.claimed = Object.assign({}, S.pet.claimed || {});
    if (!Array.isArray(S.pet.ownedAccessories)) S.pet.ownedAccessories = [];
    if (typeof S.pet.equipped !== "string") S.pet.equipped = "";

    // Lần đầu mở: nhập tiến độ thú cưng cũ (localStorage edu_pet_v2)
    if (!migrated) {
      migrated = true;
      try {
        let raw = localStorage.getItem("edu_pet_v2");
        for (let i = 0; i < localStorage.length && !raw; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("edu_pet_v2.u")) raw = localStorage.getItem(k);
        }
        if (raw) {
          const old = JSON.parse(raw);
          const fresh = (S.pet.level || 1) <= 1 && (S.pet.exp || 0) === 0 && (S.pet.totalFeeds || 0) === 0;
          if (fresh && old && (Number(old.level) > 1 || Number(old.exp) > 0 || Number(old.bonded) > 10)) {
            ["species", "name", "color", "level", "exp", "expNeeded", "mood", "bonded", "totalCorrect", "totalWrong"].forEach(k => {
              if (old[k] != null) S.pet[k] = old[k];
            });
            S.pet.level = clamp(Number(S.pet.level) || 1, 1, 99);
            S.pet.expNeeded = Number(S.pet.expNeeded) || Math.round(200 * Math.pow(1.18, S.pet.level - 1));
          }
        }
      } catch (e) { /* localStorage bị chặn */ }
    }

    decayPet(S.pet);
    return S.pet;
  }

  function savePet(pet) {
    S.pet = pet;
    save(); // localStorage "tvv" + postMessage school-save → backend (gameState.pet)
    try { localStorage.setItem("edu_pet_v2", JSON.stringify(pet)); } catch (e) {}
    updateHud();
  }

  function updateHud() {
    const el = document.getElementById("petHud");
    if (!el) return;
    const pet = S.pet;
    if (!pet) { el.textContent = "🐾 Thú cưng"; return; }
    const sp = speciesInfo(pet);
    const txt = \`\${sp.icon} \${pet.name} · Lv \${pet.level}\`;
    if (el.textContent !== txt) el.textContent = txt;
  }
  window.updatePetHud = updateHud;

  function levelUp(pet) {
    let leveled = 0;
    while (pet.exp >= needExp(pet) && pet.level < 99) {
      pet.exp -= needExp(pet);
      pet.level += 1;
      pet.expNeeded = Math.round(200 * Math.pow(1.18, pet.level - 1));
      leveled++;
    }
    if (leveled) {
      pet.mood = "excited";
      const reward = pet.level * 30 + leveled * 10;
      S.coins += reward;
      if (pet.level % 5 === 0) S.gems += 1;
      const unlocked = MILESTONES.filter(m => m.lv === pet.level);
      pop(\`🎉 CẤP \${pet.level}! +\${reward}🪙\`);
      toast(\`🎉 \${pet.name} lên CẤP \${pet.level}! +\${reward}🪙\${pet.level % 5 === 0 ? " +1💎" : ""}\${unlocked.length ? " · Mở: " + unlocked.map(m => m.name).join(", ") : ""}\`);
    }
    return leveled;
  }

  function requireLevel(pet, lv, name) {
    if ((pet.level || 1) < lv) {
      toast(\`🔒 \${name} mở ở cấp \${lv} — \${pet.name} còn \${lv - (pet.level || 1)} cấp nữa!\`);
      return false;
    }
    return true;
  }

  /* Học bài / làm bài thi cũng cho thú cưng EXP (gọi từ ui.js gain()) */
  window.schoolPetGainExp = function (n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    if (!n) return;
    const pet = ensurePet();
    pet.exp += n;
    levelUp(pet);
    savePet(pet);
  };

  /* ── CSS riêng cho thú cưng ── */
  function injectPetStyle() {
    if (document.getElementById("pet-custom-css")) return;
    const style = document.createElement("style");
    style.id = "pet-custom-css";
    style.textContent = \`
      .pet-wrap { max-width: 620px; }
      .pet-hud { background: linear-gradient(135deg, #fff8e1, #ffe0b2) !important; border-color: #ffb74d !important; }
      .pet-title { font-weight: 900; font-size: 16px; color: #e65100; }
      .pet-sub { font-size: 11.5px; color: #6d4c41; }
      .pet-hero { display: flex; gap: 14px; align-items: center; background: linear-gradient(135deg, #fffdf7, #fff3e0); border: 2px solid #ffcc80; border-radius: 20px; padding: 14px; box-shadow: 0 6px 18px rgba(255,152,0,.12); }
      .pet-avatar { position: relative; width: 96px; height: 96px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #ffe0b2); border: 4px solid #ffb300; display: grid; place-items: center; font-size: 52px; flex: none; box-shadow: 0 6px 14px rgba(255,179,0,.35); animation: petFloat 2.6s ease-in-out infinite; }
      @keyframes petFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
      .pet-acc { position: absolute; right: -6px; bottom: -4px; font-size: 26px; filter: drop-shadow(0 2px 2px rgba(0,0,0,.2)); }
      .pet-hero-info { flex: 1; min-width: 0; }
      .pet-name-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .pet-name { font-weight: 900; font-size: 19px; color: #bf360c; }
      .pet-stage { font-size: 10.5px; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #e8f5e9; color: #2e7d32; border: 1px solid #a5d6a7; }
      .pet-meta { font-size: 11.5px; color: #78909c; font-weight: 700; margin: 3px 0 6px; }
      .pet-expbar { height: 10px; background: #f1e4d0; border-radius: 999px; overflow: hidden; box-shadow: inset 0 1px 2px rgba(0,0,0,.08); }
      .pet-expbar i { display: block; height: 100%; background: linear-gradient(90deg, #ffb300, #ff7043); border-radius: 999px; transition: width .4s; }
      .pet-exp-line { display: flex; justify-content: space-between; font-size: 10.5px; font-weight: 800; color: #8d6e63; margin-bottom: 3px; gap: 8px; }
      .pet-stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      .pet-stat { background: #fff; border: 1.5px solid #ffe0b2; border-radius: 14px; padding: 8px 10px; }
      .pet-stat-top { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #6d4c41; margin-bottom: 4px; }
      .pet-statbar { height: 7px; border-radius: 999px; background: #f5f5f5; overflow: hidden; }
      .pet-statbar i { display: block; height: 100%; border-radius: 999px; transition: width .3s; }
      .pet-section { background: #fff; border: 2px solid #ffe0b2; border-radius: 18px; padding: 12px; }
      .pet-section-title { font-weight: 900; font-size: 13px; color: #e65100; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pet-section-title small { font-size: 10.5px; font-weight: 700; color: #8d6e63; }
      .pet-food-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      .pet-food { display: flex; align-items: center; gap: 8px; border: 1.5px solid #ffcc80; background: #fffdf5; border-radius: 14px; padding: 8px; cursor: pointer; text-align: left; transition: transform .12s, box-shadow .12s; }
      .pet-food:hover { transform: translateY(-2px); box-shadow: 0 6px 12px rgba(255,152,0,.18); }
      .pet-food .ico { font-size: 24px; }
      .pet-food b { display: block; font-size: 12px; color: #4e342e; }
      .pet-food small { font-size: 10px; color: #8d6e63; font-weight: 700; }
      .pet-food .cnt { margin-left: auto; font-size: 11px; font-weight: 900; color: #e65100; background: #fff3e0; border-radius: 999px; padding: 2px 7px; white-space: nowrap; }
      .pet-action-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .pet-act { border: none; border-radius: 14px; padding: 10px; color: #fff; font-weight: 800; font-size: 12.5px; cursor: pointer; text-align: center; transition: transform .12s; }
      .pet-act:active { transform: translateY(2px); }
      .pet-act.locked { filter: grayscale(.5); opacity: .72; }
      .pet-act small { display: block; font-size: 10px; font-weight: 700; opacity: .9; margin-top: 2px; }
      .pet-acc-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      .pet-acc-item { display: flex; align-items: center; gap: 8px; border: 1.5px solid #e1bee7; background: #faf5ff; border-radius: 14px; padding: 8px; cursor: pointer; text-align: left; }
      .pet-acc-item.owned { background: #f1f8e9; border-color: #a5d6a7; }
      .pet-acc-item.equipped { outline: 2px solid #7cb342; }
      .pet-acc-item b { display: block; font-size: 12px; color: #4e342e; }
      .pet-acc-item small { display: block; font-size: 10px; color: #8d6e63; font-weight: 700; }
      .pet-ach { display: flex; align-items: center; gap: 8px; border-bottom: 1px dashed #ffe0b2; padding: 7px 0; }
      .pet-ach:last-child { border-bottom: none; }
      .pet-ach .ach-ico { font-size: 22px; }
      .pet-ach .ach-body { flex: 1; min-width: 0; text-align: left; }
      .pet-ach b { font-size: 12px; color: #4e342e; }
      .pet-ach small { display: block; font-size: 10.5px; color: #8d6e63; }
      .pet-chip-row { display: flex; flex-wrap: wrap; gap: 6px; }
      .pet-chip { font-size: 10.5px; font-weight: 800; padding: 4px 9px; border-radius: 999px; background: #f5f5f5; color: #9e9e9e; border: 1px solid #e0e0e0; }
      .pet-chip.on { background: #e8f5e9; color: #2e7d32; border-color: #a5d6a7; }
      .pet-note { font-size: 10.5px; color: #8d6e63; font-weight: 700; margin-top: 8px; line-height: 1.4; }
      .pet-sync { font-size: 10.5px; font-weight: 800; color: #1565c0; background: #e3f2fd; border: 1.5px solid #90caf9; border-radius: 12px; padding: 7px 10px; text-align: center; }
      .pet-quiz { background: #e3f2fd; border: 2px solid #90caf9; border-radius: 16px; padding: 16px; font-size: 22px; font-weight: 900; color: #0d47a1; text-align: center; margin: 8px 0 12px; }
      .pet-quiz-opts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .pet-quiz-opts button { border: none; border-radius: 12px; padding: 12px; background: #1e88e5; color: #fff; font-weight: 900; font-size: 16px; cursor: pointer; }
      .pet-quiz-opts button:active { transform: translateY(2px); }
      @media (max-width: 520px) {
        .pet-stats-grid, .pet-food-grid, .pet-acc-grid, .pet-action-grid, .pet-quiz-opts { grid-template-columns: 1fr 1fr; }
        .pet-hero { flex-direction: column; text-align: center; }
        .pet-name-row { justify-content: center; }
      }
    \`;
    document.head.appendChild(style);
  }

  function statBar(icon, label, val, color) {
    const v = clamp(Math.round(val), 0, 100);
    return \`<div class="pet-stat">
      <div class="pet-stat-top"><span>\${icon} \${label}</span><b>\${v}%</b></div>
      <div class="pet-statbar"><i style="width:\${v}%;background:\${color}"></i></div>
    </div>\`;
  }

  function renderPetModal() {
    if (window.__injectGardenStyle) window.__injectGardenStyle();
    injectPetStyle();

    const pet = ensurePet();
    const sp = speciesInfo(pet);
    const acc = accessoryInfo(pet);
    const stage = petStage(pet);
    const mood = MOODS[pet.mood] || MOODS.happy;
    const need = needExp(pet);
    const pct = Math.min(100, Math.round(((pet.exp || 0) / need) * 100));
    const level = pet.level || 1;

    const foods = Object.entries(FOODS).map(([id, f]) => {
      const count = (pet.food && pet.food[id]) || 0;
      return \`<button class="pet-food" onclick="window.petActionFeed('\${id}')" title="Cho ăn \${f.name}">
        <span class="ico">\${f.icon}</span>
        <span style="flex:1;min-width:0"><b>\${f.name}</b><small>+\${f.exp} EXP · +\${f.hunger} 🍖</small></span>
        <span class="cnt">\${count > 0 ? "x" + count : f.price + "🪙"}</span>
      </button>\`;
    }).join("");

    const accessories = Object.entries(ACCESSORIES).map(([id, a]) => {
      const owned = pet.ownedAccessories.includes(id);
      const equipped = pet.equipped === id;
      return \`<button class="pet-acc-item \${owned ? "owned" : ""} \${equipped ? "equipped" : ""}" onclick="window.petToggleAccessory('\${id}')">
        <span style="font-size:24px">\${a.icon}</span>
        <span style="flex:1;min-width:0"><b>\${a.name}</b><small>\${owned ? (equipped ? "Đang đeo · bấm để bỏ" : "Đã sở hữu · bấm để đeo") : a.price + " 🪙 · " + a.desc}</small></span>
        \${equipped ? "✅" : ""}
      </button>\`;
    }).join("");

    const achievements = ACHIEVEMENTS.map(a => {
      const done = a.check(pet);
      const claimed = !!pet.claimed[a.id];
      return \`<div class="pet-ach">
        <span class="ach-ico">\${a.icon}</span>
        <div class="ach-body"><b>\${a.name}</b><small>\${a.desc} · thưởng \${a.reward}🪙</small></div>
        \${claimed
          ? \`<span class="gdn-tag" style="background:#c8e6c9;color:#2e7d32">Đã nhận ✅</span>\`
          : done
            ? \`<button class="gdn-btn-sm" style="background:#43a047" onclick="window.petClaimAchievement('\${a.id}')">Nhận \${a.reward}🪙</button>\`
            : \`<span class="gdn-tag" style="background:#eceff1;color:#90a4ae">Chưa đạt</span>\`}
      </div>\`;
    }).join("");

    const milestones = MILESTONES.map(m => {
      const on = level >= m.lv;
      return \`<span class="pet-chip \${on ? "on" : ""}">\${on ? m.icon : "🔒"} \${m.name} · Lv \${m.lv}</span>\`;
    }).join("");

    const lockIcon = (lv) => level >= lv ? "" : "🔒 ";

    const html = \`
      <div class="gdn-wrap pet-wrap">
        <div class="gdn-hud pet-hud">
          <div class="gdn-hud-stats">
            <span style="font-size:26px;">🐾</span>
            <div>
              <div class="pet-title">VƯỜN THÚ CƯNG CỦA BÉ</div>
              <div class="pet-sub">Chăm sóc · dạy học · tiến hóa cùng bé</div>
            </div>
          </div>
          <div class="gdn-actions">
            <button class="gdn-btn-sm" style="background:#43a047;" onclick="window.garden()">🌸 Vườn hoa</button>
            <button class="gdn-btn-sm" style="background:#546e7a;" onclick="close_()">✕ Đóng</button>
          </div>
        </div>

        <div class="pet-hero">
          <div class="pet-avatar">\${sp.icon}\${acc ? \`<span class="pet-acc">\${acc.icon}</span>\` : ""}</div>
          <div class="pet-hero-info">
            <div class="pet-name-row">
              <span class="pet-name">\${pet.name}</span>
              <button class="gdn-btn-sm" style="background:#ffb74d;padding:2px 8px;font-size:11px;" onclick="window.renamePetPrompt()">✏️ Đổi tên</button>
              <span class="pet-stage">\${stage.icon} \${stage.name}</span>
            </div>
            <div class="pet-meta">Cấp <b>\${level}</b> · \${petTitle(pet)} · \${mood.label} \${mood.emoji} · ❤️ \${pet.bonded}%</div>
            <div class="pet-exp-line"><span>EXP \${pet.exp} / \${need}</span><span>\${Math.max(0, need - pet.exp)} EXP nữa lên cấp \${level + 1}</span></div>
            <div class="pet-expbar"><i style="width:\${pct}%"></i></div>
          </div>
        </div>

        <div class="pet-stats-grid">
          \${statBar("🍖", "Độ no", pet.hunger, "linear-gradient(90deg,#ff8a65,#ff5722)")}
          \${statBar("😊", "Vui vẻ", pet.happy, "linear-gradient(90deg,#ffd54f,#ffb300)")}
          \${statBar("🫧", "Sạch sẽ", pet.clean, "linear-gradient(90deg,#81d4fa,#0288d1)")}
          \${statBar("⚡", "Năng lượng", pet.energy, "linear-gradient(90deg,#aed581,#43a047)")}
        </div>

        <div class="pet-section">
          <div class="pet-section-title"><span>🍖 Cho ăn</span><small>Bấm món để cho ăn · hết thì mua ngay</small></div>
          <div class="pet-food-grid">\${foods}</div>
          <div class="pet-note">💡 Có thể mua thức ăn rẻ hơn ở 🍔 Nhà ăn. Học bài và làm bài thi cũng giúp \${pet.name} nhận EXP!</div>
        </div>

        <div class="pet-section">
          <div class="pet-section-title"><span>🎮 Chăm sóc &amp; dạy học</span><small>Mở thêm khi lên cấp</small></div>
          <div class="pet-action-grid">
            <button class="pet-act" style="background:#42a5f5;box-shadow:0 3px 0 #1565c0" onclick="window.petActionPlay()">🎾 Chơi đùa<small>-10⚡ · +25 EXP · +5% ❤️</small></button>
            <button class="pet-act \${level < 3 ? "locked" : ""}" style="background:#26a69a;box-shadow:0 3px 0 #00695c" onclick="window.petActionWash()">\${lockIcon(3)}🛁 Tắm rửa<small>+15 EXP · +30% 🫧</small></button>
            <button class="pet-act \${level < 4 ? "locked" : ""}" style="background:#7e57c2;box-shadow:0 3px 0 #4527a0" onclick="window.petActionTeach()">\${lockIcon(4)}📚 Dạy học<small>Trả lời đúng +40 EXP</small></button>
            <button class="pet-act" style="background:#ab47bc;box-shadow:0 3px 0 #6a1b9a" onclick="window.petActionRest()">💤 Nghỉ ngơi<small>+25⚡ cho bé · +30⚡ thú cưng</small></button>
          </div>
        </div>

        <div class="pet-section">
          <div class="pet-section-title"><span>🎀 Phụ kiện</span><small>\${level < 5 ? \`🔒 Mở ở cấp 5\` : "Bấm để mua / đeo"}</small></div>
          <div class="pet-acc-grid">\${accessories}</div>
        </div>

        <div class="pet-section">
          <div class="pet-section-title"><span>🏅 Thành tựu</span><small>Nhận thưởng coin</small></div>
          \${achievements}
        </div>

        <div class="pet-section">
          <div class="pet-section-title"><span>🔓 Mốc tính năng</span><small>Cấp \${level} / 20</small></div>
          <div class="pet-chip-row">\${milestones}</div>
        </div>

        <div class="pet-sync">☁️ Cấp \${level} · \${pet.exp} EXP của \${pet.name} được lưu vào tài khoản (backend) mỗi khi thay đổi.</div>
      </div>
    \`;

    modal(html);
  }

  /* ── Hành động chăm sóc ── */
  window.petActionFeed = function (foodId) {
    const pet = ensurePet();
    let id = foodId;
    if (!id) id = Object.keys(FOODS).find(k => (pet.food[k] || 0) > 0) || "bone";
    const f = FOODS[id];
    if (!f) return;

    const count = pet.food[id] || 0;
    if (count <= 0) {
      if (S.coins < f.price) {
        toast(\`🪙 Cần \${f.price} coin để mua \${f.name}!\`);
        return;
      }
      S.coins -= f.price;
      toast(\`🛒 Đã mua \${f.icon} \${f.name} (-\${f.price}🪙)\`);
    } else {
      pet.food[id] = count - 1;
    }

    pet.exp = (pet.exp || 0) + f.exp;
    pet.hunger = clamp((pet.hunger ?? 80) + f.hunger, 0, 100);
    pet.happy = clamp((pet.happy ?? 80) + 6, 0, 100);
    pet.energy = clamp((pet.energy ?? 80) + (f.energy || 0), 0, 100);
    pet.bonded = clamp((pet.bonded || 0) + f.bond, 0, 100);
    pet.totalFeeds = (pet.totalFeeds || 0) + 1;
    pet.lastCareAt = Date.now();
    pet.mood = "excited";

    levelUp(pet);
    savePet(pet);
    if (typeof prog === "function") prog("pet");
    pop(\`+\${f.exp} EXP \${f.icon}\`);
    toast(\`\${f.icon} \${pet.name} ăn \${f.name} ngon lành! +\${f.exp} EXP, +\${f.bond}% ❤️\`);
    renderPetModal();
  };

  window.petActionPlay = function () {
    const pet = ensurePet();
    if (!requireLevel(pet, 2, "Chơi đùa")) return;
    if (S.en < 10) {
      toast("⚡ Bạn đã hết năng lượng! Hãy nghỉ ngơi hoặc ăn uống tại Nhà ăn!");
      return;
    }
    S.en -= 10;
    const exp = 25 + Math.floor((pet.level || 1) * 1.5);
    pet.exp = (pet.exp || 0) + exp;
    pet.happy = clamp((pet.happy ?? 80) + 15, 0, 100);
    pet.energy = clamp((pet.energy ?? 80) - 10, 0, 100);
    pet.bonded = clamp((pet.bonded || 0) + 5, 0, 100);
    pet.totalPlays = (pet.totalPlays || 0) + 1;
    pet.lastCareAt = Date.now();
    pet.mood = "happy";
    levelUp(pet);
    savePet(pet);
    if (typeof prog === "function") prog("pet");
    pop(\`+\${exp} EXP 🎾\`);
    toast(\`🎾 Bạn cùng \${pet.name} chơi bóng thật vui! (+\${exp} EXP, +5% ❤️)\`);
    renderPetModal();
  };

  window.petActionWash = function () {
    const pet = ensurePet();
    if (!requireLevel(pet, 3, "Tắm rửa")) return;
    pet.exp = (pet.exp || 0) + 15;
    pet.clean = clamp((pet.clean ?? 80) + 35, 0, 100);
    pet.happy = clamp((pet.happy ?? 80) + 8, 0, 100);
    pet.totalWashes = (pet.totalWashes || 0) + 1;
    pet.lastCareAt = Date.now();
    pet.mood = "excited";
    levelUp(pet);
    savePet(pet);
    if (typeof prog === "function") prog("pet");
    pop("+15 EXP 🛁");
    toast(\`🛁 \${pet.name} đã được tắm rửa sạch sẽ, thơm tho! (+15 EXP)\`);
    renderPetModal();
  };

  window.petActionRest = function () {
    S.en = Math.min(100, S.en + 25);
    const pet = ensurePet();
    pet.exp = (pet.exp || 0) + 8;
    pet.energy = clamp((pet.energy ?? 80) + 30, 0, 100);
    pet.happy = clamp((pet.happy ?? 80) + 3, 0, 100);
    pet.lastCareAt = Date.now();
    levelUp(pet);
    savePet(pet);
    pop("+25 ⚡");
    toast(\`💤 Cả bạn và \${pet.name} đã nghỉ ngơi thật ngon! (+25⚡, +8 EXP)\`);
    renderPetModal();
  };

  window.petActionTeach = function () {
    const pet = ensurePet();
    if (!requireLevel(pet, 4, "Dạy học")) return;
    const bank = window.__gardenMathQuestions || [
      { q: "12 + 8 = ?", o: ["18", "20", "22", "19"], a: 1 },
      { q: "6 × 7 = ?", o: ["42", "48", "36", "44"], a: 0 },
      { q: "56 ÷ 8 = ?", o: ["6", "8", "7", "9"], a: 2 }
    ];
    const q = bank[Math.floor(Math.random() * bank.length)];
    currentTeach = q;
    modal(\`
      <div class="gdn-wrap pet-wrap">
        <div class="gdn-hud pet-hud">
          <div class="gdn-hud-stats">
            <span style="font-size:24px;">📚</span>
            <div><div class="pet-title">DẠY \${pet.name.toUpperCase()} HỌC</div><div class="pet-sub">Trả lời đúng để bé nhận +40 EXP</div></div>
          </div>
          <button class="gdn-btn-sm" style="background:#546e7a;" onclick="window.petGarden()">← Quay lại</button>
        </div>
        <div class="pet-quiz">\${q.q}</div>
        <div class="pet-quiz-opts">
          \${q.o.map((o, i) => \`<button onclick="window.petTeachAnswer(\${i})">\${o}</button>\`).join("")}
        </div>
      </div>
    \`);
  };

  window.petTeachAnswer = function (i) {
    const pet = ensurePet();
    const q = currentTeach;
    if (!q) return;
    if (i === q.a) {
      pet.exp = (pet.exp || 0) + 40;
      pet.bonded = clamp((pet.bonded || 0) + 4, 0, 100);
      pet.happy = clamp((pet.happy ?? 80) + 10, 0, 100);
      pet.mood = "excited";
      levelUp(pet);
      savePet(pet);
      pop("+40 EXP 📚");
      toast(\`📚 \${pet.name} hiểu bài rồi! +40 EXP, +4% ❤️\`);
    } else {
      pet.exp = (pet.exp || 0) + 10;
      savePet(pet);
      toast(\`💡 Chưa đúng, nhưng \${pet.name} vẫn học được +10 EXP!\`);
    }
    setTimeout(renderPetModal, 700);
  };

  window.petToggleAccessory = function (id) {
    const pet = ensurePet();
    if (!requireLevel(pet, 5, "Phụ kiện")) return;
    const a = ACCESSORIES[id];
    if (!a) return;

    if (pet.ownedAccessories.includes(id)) {
      pet.equipped = pet.equipped === id ? "" : id;
      savePet(pet);
      renderPetModal();
      return;
    }
    if (S.coins < a.price) {
      toast(\`🪙 Cần \${a.price} coin để mua \${a.name}!\`);
      return;
    }
    S.coins -= a.price;
    pet.ownedAccessories.push(id);
    pet.equipped = id;
    pet.bonded = clamp((pet.bonded || 0) + a.bond, 0, 100);
    savePet(pet);
    toast(\`🎀 Đã mua và đeo \${a.icon} \${a.name} cho \${pet.name}!\`);
    renderPetModal();
  };

  window.petClaimAchievement = function (id) {
    const pet = ensurePet();
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (!a || pet.claimed[id] || !a.check(pet)) return;
    pet.claimed[id] = true;
    S.coins += a.reward;
    savePet(pet);
    pop(\`+\${a.reward}🪙\`);
    toast(\`🏅 Thành tựu "\${a.name}"! +\${a.reward}🪙\`);
    renderPetModal();
  };

  window.renamePetPrompt = function () {
    const pet = ensurePet();
    const newName = prompt(\`Nhập tên mới cho \${pet.name}:\`, pet.name);
    if (newName && newName.trim() && newName.trim() !== pet.name) {
      pet.name = newName.trim().slice(0, 16);
      savePet(pet);
      toast(\`Đã đổi tên thú cưng thành "\${pet.name}"!\`);
      renderPetModal();
    }
  };

  window.petGarden = function () {
    if (window.__gardenStopTimer) window.__gardenStopTimer();
    renderPetModal();
  };

  updateHud();
})();
`,S=`// ===== INPUT: bàn phím WASD + joystick cảm ứng =====
const keys={};addEventListener("keydown",e=>{if(e.target.tagName=="TEXTAREA")return;keys[e.key.toLowerCase()]=1});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=0);
let jx=0,jy=0,jid=null;const joy=$("joy"),kn=$("knob");
function jm(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+60),dy=e.clientY-(r.top+60),d=Math.hypot(dx,dy)||1,m=Math.min(d,45);jx=dx/d*m/45;jy=dy/d*m/45;kn.style.transform=\`translate(\${jx*45}px,\${jy*45}px)\`}
joy.addEventListener("pointerdown",e=>{jid=e.pointerId;joy.setPointerCapture(jid);jm(e)});joy.addEventListener("pointermove",e=>{if(e.pointerId==jid)jm(e)});
const je=()=>{jid=null;jx=jy=0;kn.style.transform=""};joy.addEventListener("pointerup",je);joy.addEventListener("pointercancel",je);
`,C=`// ===== MAIN: khởi động và vòng lặp game =====
$("cfg").onclick=cfg;$("sched").onclick=showSchedule;loadData();
$("quit").onclick=function(){try{if(window.parent!==window)window.parent.postMessage({type:"quit"},"*");else history.back()}catch(e){}};
if($("btn-garden"))$("btn-garden").onclick=function(){if(window.garden)window.garden()};
if($("btn-pet"))$("btn-pet").onclick=function(){if(window.petGarden)window.petGarden()};
if($("btn-canteen"))$("btn-canteen").onclick=function(){if(typeof canteen==="function")canteen()};
if($("petHud"))$("petHud").onclick=function(){if(window.petGarden)window.petGarden()};
initSchoolSync();
// lớp 3D; thất bại (thiếu ba.js, máy chặn WebGL) thì chơi bằng vẽ 2D
try{W3=startW3()}catch(e){W3=null;console.warn("Không bật được 3D, chuyển sang vẽ 2D:",e)}
function loop(n){const dt=Math.min(.05,(n-last)/1000);last=n;upd(dt);draw(dt);requestAnimationFrame(loop)}
requestAnimationFrame(loop);setInterval(save,5000);setInterval(tickSchedule,1000);tickSchedule();
toast(CFG.demoMode?"🧪 DEMO TKB bật — tiết sắp bắt đầu!":"📅 Xem Thời khóa biểu · học đúng giờ thật nhé!");
`,w=`// ===== QUESTIONS: tạo câu hỏi từ dữ liệu (toán ngẫu nhiên / từ vựng / quiz) =====
function shq(q){const o=sh(q.options.map((t,i)=>[t,i==q.answer]));return{q:q.q,o:o.map(x=>String(x[0])),a:o.findIndex(x=>x[1]),x:q.explain||""}}
function mk(type){const s=DATA.subjects[type];
 if(s.mode=="math"){const m=3+S.lv*3,a=1+Math.floor(Math.random()*m),b=1+Math.floor(Math.random()*m),o=["+","-","×"][Math.floor(Math.random()*(S.lv>1?3:2))];
  let r=o=="+"?a+b:o=="-"?a-b:a*b;let st=new Set([r]);while(st.size<4)st.add(r+Math.floor(Math.random()*9)-4);
  const op=sh([...st]);return{q:\`\${a} \${o} \${b} = ?\`,o:op.map(String),a:op.indexOf(r),x:""}}
 if(s.mode=="vocab"){const V=s.vocab,w=V[Math.floor(Math.random()*V.length)];const ws=sh(V.filter(x=>x!=w)).slice(0,3).map(x=>x[1]);const op=sh([w[1],...ws]);return{q:\`"\${w[0]}" nghĩa là gì?\`,o:op,a:op.indexOf(w[1]),x:""}}
 return shq(s.questions[Math.floor(Math.random()*s.questions.length)])}
`,T=`// ===== RENDER: camera, sắp xếp lớp vẽ, hiệu ứng viền tối, chuyển cảnh =====
function draw(dt) {
    // Thế giới 3D (js/world3d.js) — nếu ba.js/WebGL không dùng được thì W3 = null
    // và phần dưới đây vẽ lại toàn bộ game bằng 2D như bản cũ.
    if (W3) { W3.frame(dt); W3.overlay(); return; }

    // 1. Cài đặt tỷ lệ và kích thước màn hình
    const z = Math.max(0.8, Math.min(1.4, H / 560));
    const [WW, WH] = D[sc]; // Lấy kích thước thế giới hiện tại (World Width, World Height)
    
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#1d2540"; // Màu nền tối
    g.fillRect(0, 0, W, H);

    // 2. Tính toán Camera (Giới hạn camera không vượt quá bản đồ)
    const vw = W / z, vh = H / z;
    const cl = (v, a, b) => Math.max(a, Math.min(b, v)); // Hàm kẹp giá trị
    
    const cx = vw >= WW ? -(vw - WW) / 2 : cl(me.x - vw / 2, 0, WW - vw);
    const cy = vh >= WH ? -(vh - WH) / 2 : cl(me.y - vh / 2, 0, WH - vh);

    // 3. Bắt đầu vẽ thế giới (Áp dụng Camera)
    g.save();
    g.scale(z, z);
    g.translate(-cx, -cy);

    // Vẽ cảnh nền (Ngoài trời, Hành lang, Nhà ăn hoặc Trong phòng)
    if (sc == "out") drawOut();
    else if (sc == "hall") drawHall(1);
    else if (sc == "hall2") drawHall(2);
    else if (sc == "can") drawCanteen();
    else drawRoom();

    // --- BẮT ĐẦU VẼ HOA (Tính năng hái hoa) ---
    if (typeof flowers !== 'undefined' && flowers.length > 0) {
        g.font = "24px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        flowers.forEach(f => {
            g.fillText("🌸", f.x, f.y);
        });
    }
    // --- KẾT THÚC VẼ HOA ---

    // 4. Vẽ NPC và Nhân vật (Sắp xếp theo trục Y để tạo chiều sâu)
    const L = npcs.filter(n => n.sc == sc).map(n => ({
        y: n.y,
        f: () => chr(
            n.x, n.y, n.c, n.h, n.n, tt * 8 + n.x,
            n.say > 0 ? ["Chào!", "Rất vui được gặp bạn!", "Học thôi nào!"][Math.floor(n.x) % 3] : null,
            n.mv
        )
    }));
    
    // Thêm nhân vật chính (Bạn) vào danh sách vẽ — dùng ảnh mascot chung
    // public/edu_character.png (js/characters.js → playerChr), tên lấy từ tài
    // khoản đang đăng nhập.
    L.push({
        y: me.y,
        f: () => playerChr(me.x, me.y, playerName, me.t, me.mv)
    });
    
    // Sắp xếp từ trên xuống dưới và vẽ
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());

    // 5. Vẽ hiệu ứng chữ bay (Text Effects)
    ft.forEach(f => {
        g.globalAlpha = Math.min(1, f.t);
        tx(f.s, f.x, f.y - (1.4 - f.t) * 40, 18, "#ffd23f", "rgba(0,0,0,.7)");
        g.globalAlpha = 1;
    });

    // 5b. Chỉ đường nhiệm vụ: vòng sáng lan tỏa + mũi tên nhún nhảy tại
    // điểm cần tới (cửa lớp / cổng trường / cầu thang...) khi nó trong khung.
    if (QG) {
        const bob = Math.sin(tt * 4) * 6;
        const pulse = ((tt % 1) + 1) % 1;
        g.save();
        g.globalAlpha = .55 * (1 - pulse);
        g.strokeStyle = "#ff9800"; g.lineWidth = 4;
        g.beginPath(); g.arc(QG.x, QG.y, 18 + pulse * 26, 0, 7); g.stroke();
        g.globalAlpha = 1;
        g.beginPath(); g.arc(QG.x, QG.y, 18, 0, 7); g.stroke();
        g.font = "900 30px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineWidth = 5; g.strokeStyle = "rgba(0,0,0,.45)";
        const ay = QG.y - 52 + bob;
        g.strokeText("▼", QG.x, ay); g.fillStyle = "#ffb300"; g.fillText("▼", QG.x, ay);
        g.restore();
        tx(QG.label, QG.x, QG.y - 88 + bob, 15, "#fff", "rgba(0,0,0,.65)");
    }

    g.restore(); // Kết thúc vẽ thế giới

    // 5c. Đích còn ngoài khung hình → mũi tên cam ở mép màn hình chỉ hướng.
    if (QG) {
        const sx = (QG.x - cx) * z, sy = (QG.y - cy) * z;
        if (sx < 30 || sx > W - 30 || sy < 30 || sy > H - 30) {
            const px = (me.x - cx) * z, py = (me.y - cy) * z;
            const ang = Math.atan2(sy - py, sx - px);
            const ex = Math.max(46, Math.min(W - 46, sx)), ey = Math.max(100, Math.min(H - 46, sy));
            g.save();
            g.translate(ex, ey); g.rotate(ang);
            g.fillStyle = "#ff9800";
            g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill();
            g.fillStyle = "#fff";
            g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.closePath(); g.fill();
            g.restore();
        }
    }

    // 6. Vẽ Giao diện (UI) đè lên trên thế giới
    // Đồng hồ đếm ngược tính năng hái hoa
    if (typeof ftime !== 'undefined' && ftime > 0) {
        const t = "⏱ " + Math.ceil(ftime) + "s  🌸 còn " + flowers.length;
        tx(t, W / 2, 90, 20, "#fff", "rgba(0,0,0,.6)");
    }

    // 7. Hiệu ứng viền tối (Vignette)
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,30,.32)");
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);

    // 8. Hiệu ứng chuyển cảnh (Fade)
    if (fade > 0) {
        g.fillStyle = \`rgba(0,0,0,\${fade})\`;
        g.fillRect(0, 0, W, H);
    }
}`,E=`// ===== SCENES: vẽ sân trường, tòa nhà, hành lang, lớp học =====

// 1. KHỞI TẠO CÁC MẢNG TRANG TRÍ (Cỏ, hoa dại, cây cối cho sân trường rộng 3200x2000)
const MAPW = 3200, MAPH = 2000;
const tufts = [], flw = [], trees = [];

// Tạo 760 bụi cỏ ngẫu nhiên
for (let i = 0; i < 760; i++) {
    tufts.push([Math.random() * MAPW, Math.random() * MAPH, Math.random()]);
}

// Tạo 340 bông hoa dại ngẫu nhiên
for (let i = 0; i < 340; i++) {
    flw.push([
        Math.random() * MAPW, 
        Math.random() * MAPH, 
        ["#fff", "#ffd23f", "#ff8fb1", "#b28dff", "#74b9ff"][i % 5]
    ]);
}

// Tạo 120 cây xanh bóng mát
for (let i = 0; i < 120; i++) {
    const x = Math.random() * MAPW, y = 60 + Math.random() * (MAPH - 60);
    if (
        !P.some(p => x > p.x - 90 && x < p.x + p.w + 90 && y > p.y - 90 && y < p.y + p.h + 110) &&
        !(y > 900 && y < 1120) &&            // đường ngang
        !(x > 1480 && x < 1720) &&           // đường dọc
        !(x > 1080 && x < 2120 && y < 490) &&// tòa nhà trường
        !(x > 280 && x < 760 && y > 400 && y < 720) && // hồ sen
        !(x > 2620 && x < 2940 && y > 600 && y < 920)  // đài phun nước
    ) {
        trees.push([x, y, 0.85 + Math.random() * 0.55]);
    }
}

// 2. CÁC HÀM VẼ CHI TIẾT
function tree(x, y, s) {
    // Vẽ bóng đổ
    g.fillStyle = "rgba(0,0,0,.18)";
    g.beginPath();
    g.ellipse(x + 8 * s, y + 16, 28 * s, 10 * s, 0, 0, 7);
    g.fill();
    
    // Vẽ thân cây
    rg(x - 5 * s, y - 12 * s, 10 * s, 28 * s, 3, "#8b5a2b");

    // Vẽ các tán lá (sử dụng gradient để tạo khối)
    [[0, -30, 26, "#2e9e4a"], [-14, -20, 18, "#38b155"], [14, -20, 18, "#38b155"], [-4, -40, 16, "#4cc866"]]
    .forEach(([a, b, r, c]) => {
        const q = g.createRadialGradient(x + a * s - 5, y + b * s - 5, 2, x + a * s, y + b * s, r * s);
        q.addColorStop(0, "#7ee08d");
        q.addColorStop(1, c);
        g.fillStyle = q;
        g.beginPath();
        g.arc(x + a * s, y + b * s, r * s, 0, 7);
        g.fill();
    });
}

function house(p) {
    const { x, y, w, h } = p;
    
    // Bóng đổ của nhà
    g.fillStyle = "rgba(0,0,0,.2)";
    g.beginPath();
    g.ellipse(x + w / 2 + 14, y + h - 2, w / 2 + 24, 15, 0, 0, 7);
    g.fill();

    // Thân nhà
    rg(x, y + 55, w, h - 65, 10, p.c);
    
    // Mái nhà
    g.fillStyle = p.r;
    g.beginPath();
    g.moveTo(x - 16, y + 66);
    g.lineTo(x + w / 2, y - 6);
    g.lineTo(x + w + 16, y + 66);
    g.closePath();
    g.fill();
    
    // Mái nhà (phần đổ bóng)
    g.fillStyle = "rgba(255,255,255,.18)";
    g.beginPath();
    g.moveTo(x - 16, y + 66);
    g.lineTo(x + w / 2, y - 6);
    g.lineTo(x + w / 2, y + 66);
    g.fill();

    // Cửa sổ (2 bên)
    for (let i = 0; i < 2; i++) {
        const wx = x + 22 + i * (w - 92);
        rr(wx - 4, y + 92, 66, 56, 8, "#fff");
        
        const q = g.createLinearGradient(0, y + 96, 0, y + 144);
        q.addColorStop(0, "#bfe9ff");
        q.addColorStop(1, "#6fb9ef");
        rr(wx, y + 96, 58, 48, 5, q);
        
        g.fillStyle = "#fff";
        g.fillRect(wx + 27, y + 96, 4, 48);
        g.fillRect(wx, y + 118, 58, 4);
    }

    // Cửa chính
    rr(x + w / 2 - 24, y + h - 80, 48, 70, 8, "#7a4a2a");
    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.arc(x + w / 2 + 14, y + h - 44, 3, 0, 7);
    g.fill();

    // Mái hiên
    for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#fff" : p.r;
        g.fillRect(x + w / 2 - 40 + i * 10, y + h - 92, 10, 14);
    }
}

function school() {
    const x = 1120, y = 120, w = 960, cx = x + w / 2;

    // Bóng đổ của tòa nhà
    g.fillStyle = "rgba(0,0,0,.22)";
    g.beginPath();
    g.ellipse(cx, y + 320, w * 0.55, 24, 0, 0, 7);
    g.fill();

    // Tòa nhà chính
    rg(x, y + 120, w, 235, 6, "#b5503f");
    g.fillStyle = "rgba(0,0,0,.09)";
    for (let i = 0; i < 24; i++) {
        g.fillRect(x, y + 126 + i * 10, w, 2);
    }

    // Viền mái
    rr(x - 10, y + 110, w + 20, 16, 4, "#f1e7d3");
    rr(x - 10, y + 232, w + 20, 10, 3, "#f1e7d3");

    // Cửa sổ các phòng (2 cánh, mỗi cánh 5 cửa)
    for (let s = 0; s < 2; s++) {
        for (let r = 0; r < 2; r++) {
            for (let i = 0; i < 5; i++) {
                const wx = s ? x + w - 356 + i * 64 : x + 36 + i * 64;
                const wy = y + 140 + r * 110;
                rr(wx - 3, wy - 3, 52, 66, 6, "#f1e7d3");

                const q = g.createLinearGradient(0, wy, 0, wy + 60);
                q.addColorStop(0, "#cfeeff");
                q.addColorStop(1, "#6fb0e6");
                rr(wx, wy, 46, 60, 4, q);

                g.fillStyle = "#f1e7d3";
                g.fillRect(wx + 21, wy, 4, 60);
                g.fillRect(wx, wy + 28, 46, 4);
            }
        }
    }

    // Tòa tháp giữa
    rg(cx - 100, y - 10, 200, 365, 8, "#c25b49");
    g.fillStyle = "rgba(0,0,0,.09)";
    for (let i = 0; i < 34; i++) {
        g.fillRect(cx - 100, y - 4 + i * 10, 200, 2);
    }

    // Mái tháp
    g.fillStyle = "#6b3a2a";
    g.beginPath();
    g.moveTo(cx - 116, y + 8);
    g.lineTo(cx, y - 72);
    g.lineTo(cx + 116, y + 8);
    g.fill();

    g.fillStyle = "rgba(255,255,255,.15)";
    g.beginPath();
    g.moveTo(cx - 116, y + 8);
    g.lineTo(cx, y - 72);
    g.lineTo(cx, y + 8);
    g.fill();

    // Đồng hồ
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(cx, y + 34, 24, 0, 7);
    g.fill();
    g.strokeStyle = "#6b3a2a";
    g.lineWidth = 4;
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, y + 34);
    g.lineTo(cx, y + 20);
    g.moveTo(cx, y + 34);
    g.lineTo(cx + 10, y + 38);
    g.stroke();

    // Biển hiệu
    rr(cx - 80, y + 76, 160, 30, 8, "#2c3e66");
    tx("TRƯỜNG VUI VẺ", cx, y + 97, 16, "#ffd23f");

    // Cửa ra vào
    rr(cx - 55, y + 150, 110, 60, 6, "#f1e7d3");
    rr(cx - 49, y + 156, 98, 48, 4, "#9fd8ff");
    rr(cx - 62, y + 262, 124, 93, 8, "#f1e7d3");
    rr(cx - 52, y + 270, 48, 85, 4, "#7a4a2a");
    rr(cx + 4, y + 270, 48, 85, 4, "#7a4a2a");

    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.arc(cx - 12, y + 318, 3, 0, 7);
    g.arc(cx + 12, y + 318, 3, 0, 7);
    g.fill();

    // Bậc thềm
    rr(cx - 70, y + 355, 140, 10, 3, "#cfcfd6");
    rr(cx - 80, y + 362, 160, 8, 3, "#bbb");

    // Cột cờ hai bên
    g.fillStyle = "#999";
    g.fillRect(x + 40, y + 20, 3, 100);
    rr(x + 43, y + 22, 34, 22, 3, "#e74c3c");
    g.fillRect(x + w - 43, y + 20, 3, 100);
    rr(x + w - 40, y + 22, 34, 22, 3, "#3b82c4");
}

// 3. HÀM VẼ CÁC CẢNH
function drawOut() {
    const w = MAPW, h = MAPH;

    // Nền cỏ tươi tắn với gradient cao cấp
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#9ee68a");
    bg.addColorStop(.55, "#7fd06a");
    bg.addColorStop(1, "#63b955");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Cỏ và hoa dại
    tufts.forEach(([x, y, r]) => {
        g.fillStyle = r > 0.5 ? "#5fb44e" : "#a8efa0";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - 3, y - 8);
        g.lineTo(x + 1, y - 4);
        g.lineTo(x + 4, y - 9);
        g.lineTo(x + 5, y);
        g.fill();
    });
    
    flw.forEach(([x, y, c]) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, 3.5, 0, 7);
        g.fill();
    });

    // Đường đi rộng rãi kết nối các khu vực
    g.fillStyle = "#b0b6c2";
    g.fillRect(0, 934, w, 152);
    g.fillRect(1514, 0, 152, h);
    
    g.fillStyle = "#dce0e6";
    g.fillRect(0, 940, w, 140);
    g.fillRect(1520, 0, 140, h);
    
    // Vạch kẻ sang đường cho người đi bộ
    g.fillStyle = "rgba(255,255,255,.9)";
    for (let x = 0; x < w; x += 90) g.fillRect(x, 1000, 46, 10);
    
    g.fillStyle = "#f5f5f5";
    g.fillRect(0, 936, w, 6);
    g.fillRect(0, 1078, w, 6);

    // Sân gạch lớn trước cổng trường
    g.fillStyle = "#d9c9a8";
    g.fillRect(1400, 430, 400, 120);
    g.strokeStyle = "rgba(255,255,255,.35)";
    g.lineWidth = 2;
    for (let x = 1400; x <= 1800; x += 50) {
        g.beginPath(); g.moveTo(x, 430); g.lineTo(x, 550); g.stroke();
    }
    for (let y = 430; y <= 550; y += 40) {
        g.beginPath(); g.moveTo(1400, y); g.lineTo(1800, y); g.stroke();
    }

    // Hồ sen sinh thái lớn
    const pondX = 520, pondY = 560;
    const pg = g.createRadialGradient(pondX, pondY, 15, pondX, pondY, 210);
    pg.addColorStop(0, "#a5e7ff");
    pg.addColorStop(1, "#42a5f5");
    
    g.fillStyle = "#e0d6b5";
    g.beginPath();
    g.ellipse(pondX, pondY, 190, 110, 0, 0, 7);
    g.fill();
    
    g.fillStyle = pg;
    g.beginPath();
    g.ellipse(pondX, pondY, 172, 95, 0, 0, 7);
    g.fill();
    
    g.strokeStyle = "rgba(255,255,255,.7)";
    g.lineWidth = 2.5;
    const rp = (tt * 20) % 40;
    g.beginPath();
    g.ellipse(pondX, pondY, 30 + rp, 15 + rp / 2, 0, 0, 7);
    g.stroke();
    
    g.font = "28px serif";
    g.fillText("🦆", pondX - 30 + Math.sin(tt) * 45, pondY + 5); // Vịt bơi
    g.fillText("🪷", pondX - 95, pondY - 25);
    g.fillText("🪷", pondX + 70, pondY + 20);
    g.fillText("🐸", pondX + 100, pondY - 40);

    // Cột cờ trung tâm sân trường cao lớn
    g.fillStyle = "#cfd8dc";
    g.beginPath();
    g.ellipse(1600, 800, 34, 13, 0, 0, 7);
    g.fill();
    g.fillStyle = "#90a4ae";
    g.fillRect(1598, 700, 4, 100);
    rr(1602, 704, 46, 28, 3, "#d32f2f");
    g.fillStyle = "#ffeb3b";
    g.font = "15px serif";
    g.fillText("⭐", 1618, 724);

    // Đài phun nước lớn góc phải sân trường
    {
        const fx = 2780, fy = 760;
        const fgrad = g.createRadialGradient(fx, fy, 10, fx, fy, 90);
        fgrad.addColorStop(0, "#81d4fa");
        fgrad.addColorStop(1, "#0288d1");
        
        g.fillStyle = "#cfd8dc";
        g.beginPath();
        g.ellipse(fx, fy, 94, 52, 0, 0, 7);
        g.fill();
        
        g.fillStyle = fgrad;
        g.beginPath();
        g.ellipse(fx, fy, 80, 42, 0, 0, 7);
        g.fill();
        
        g.fillStyle = "#fff";
        g.beginPath();
        g.ellipse(fx, fy, 18, 9, 0, 0, 7);
        g.fill();
        
        g.font = "28px serif";
        g.fillText("⛲", fx - 14, fy + 9);
    }

    // Ghế đá sân trường dưới bóng râm
    [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {
        rr(bx - 30, by, 60, 16, 5, "#b0bec5");
        rr(bx - 26, by + 14, 9, 7, 2, "#78909c");
        rr(bx + 17, by + 14, 9, 7, 2, "#78909c");
    });

    // Đèn sân trường
    [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {
        g.fillStyle = "#78909c";
        g.fillRect(lx - 2, ly - 46, 4, 46);
        g.fillStyle = "rgba(255,241,118,.9)";
        g.beginPath();
        g.arc(lx, ly - 50, 7, 0, 7);
        g.fill();
    });

    // Vẽ trường học
    school();

    // Vẽ các địa điểm (nhà, vườn, sân thể thao...)
    P.forEach(p => {
        const lock = p.lv && S.lv < p.lv;
        if (p.b) {
            house(p);
            g.font = "34px serif";
            if (p.id == "can") {
                g.fillText("🍔", p.x + p.w - 56, p.y + 84);
                g.fillText("🥤", p.x + p.w - 102, p.y + 124);
            } else if (p.id == "shop") {
                g.fillText("🛍️", p.x + p.w - 52, p.y + 86);
            }
        } else {
            rr(p.x, p.y, p.w, p.h, 22, lock ? "#8fa0a0" : p.c);
            rr(p.x + 6, p.y + 6, p.w - 12, p.h - 12, 18, lock ? "#9fb0b0" : "rgba(255,255,255,.18)");
            g.strokeStyle = "rgba(255,255,255,.7)";
            g.lineWidth = 4;
            g.setLineDash([14, 10]);
            g.strokeRect(p.x + 10, p.y + 10, p.w - 20, p.h - 20);
            g.setLineDash([]);
            
            g.font = "28px serif";
            // Trang trí vườn hoa
            if (p.id == "garden" && !lock) {
                for (let i = 0; i < 18; i++) {
                    g.fillText(["🌷", "🌼", "🌻", "🌱"][i % 4], p.x + 40 + (i * 61) % (p.w - 70), p.y + 70 + Math.floor(i / 5) * 82 + (i % 2) * 14);
                }
            }
            // Trang trí Vườn thú cưng — hiện đúng thú cưng bé đang nuôi
            if (p.id == "pet" && !lock) {
                const pet = S.pet || defaultPetState();
                const sp = PET_SPECIES[pet.species] || PET_SPECIES.dog;
                g.font = "58px serif";
                g.fillText(sp.icon, p.x + p.w / 2 - 28, p.y + 180);
                g.font = "34px serif";
                g.fillText("🦴", p.x + 70, p.y + 250);
                g.fillText("🎾", p.x + p.w - 90, p.y + 230);
                g.fillText("🐾", p.x + 110, p.y + 120);
                g.font = "bold 15px system-ui";
                g.fillStyle = "#7a4a00";
                g.textAlign = "center";
                g.fillText(\`\${pet.name} · Lv \${pet.level}\`, p.x + p.w / 2, p.y + 285);
            }
            // Trang trí sân thể thao
            if (p.id == "gym" && !lock) {
                g.font = "42px serif";
                g.fillText("⚽", p.x + 80, p.y + 150);
                g.fillText("🏀", p.x + 260, p.y + 120);
                g.fillText("🏃", p.x + 330, p.y + 250);
                g.fillText("🥇", p.x + 120, p.y + 280);
            }
        }

        // Bảng tên
        const lab = lock ? \`🔒 Mở ở cấp \${p.lv}\` : p.n;
        g.font = "bold 16px system-ui";
        g.textAlign = "center";
        const lw = g.measureText(lab).width + 22;
        rr(p.x + p.w / 2 - lw / 2, p.y - 34, lw, 28, 14, "rgba(255,255,255,.92)");
        tx(lab, p.x + p.w / 2, p.y - 14, 16, "#223");
    });

    // Vẽ cây cối
    trees.forEach(([x, y, s]) => tree(x, y, s));

    // Biển "VUI VẺ" ven đường
    {
        const bx = 2400;
        const by = 600 + Math.sin(tt) * 6;
        const q = g.createRadialGradient(bx - 15, by - 15, 5, bx, by, 60);
        q.addColorStop(0, "#ffe27a");
        q.addColorStop(1, "#f09a1d");
        
        g.fillStyle = q;
        g.beginPath();
        g.ellipse(bx, by + 330, 48, 58, 0, 0, 7);
        g.fill();
        
        g.fillStyle = "#3b82c4";
        g.fillRect(bx - 48, by + 316, 96, 18);
        tx("VUI VẺ", bx, by + 330, 11, "#fff");
        
        rr(bx - 14, by + 386, 28, 20, 4, "#8b5a2b");
        g.strokeStyle = "#8b5a2b";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(bx - 30, by + 378);
        g.lineTo(bx - 14, by + 388);
        g.moveTo(bx + 30, by + 378);
        g.lineTo(bx + 14, by + 388);
        g.stroke();
    }

    // VẼ HOA HÁI ĐƯỢC (Minigame)
    flowers.forEach(f => {
        g.font = "28px serif";
        // Hiệu ứng hoa lơ lửng
        g.fillText("🌸", f.x, f.y + Math.sin(tt * 4 + f.x) * 3); 
    });

    // Mây trôi
    for (let i = 0; i < 6; i++) {
        g.fillStyle = "rgba(0,0,0,.06)";
        g.beginPath();
        g.ellipse((tt * 14 + i * 560) % (w + 500) - 250, 180 + i * 290, 150, 60, 0, 0, 7);
        g.fill();
    }
}

function drawHall(f = 1) {
    const w = 3400;

    // Sàn nhà
    const fl = g.createLinearGradient(0, 170, 0, 1100);
    fl.addColorStop(0, "#ecdfc6");
    fl.addColorStop(1, "#d9c7a4");
    g.fillStyle = fl;
    g.fillRect(0, 170, w, 930);

    g.fillStyle = "rgba(0,0,0,.05)";
    for (let i = 0; i < 57; i++) {
        for (let j = 0; j < 16; j++) {
            if ((i + j) % 2) g.fillRect(i * 60, 170 + j * 60, 60, 60);
        }
    }

    // Trần nhà
    const wl = g.createLinearGradient(0, 0, 0, 170);
    wl.addColorStop(0, "#fff6e0");
    wl.addColorStop(1, "#f0e2c2");
    g.fillStyle = wl;
    g.fillRect(0, 0, w, 170);

    rr(0, 112, w, 58, 0, "#7fb2e5");
    g.fillStyle = "rgba(255,255,255,.3)";
    g.fillRect(0, 112, w, 5);
    g.fillStyle = "#8b6b4a";
    g.fillRect(0, 166, w, 8);

    // Tầng 2: cửa sổ lớn nhìn ra sân trường
    if (f == 2) {
        [250, 1200, 2200, 3100].forEach(wx => {
            rr(wx, 36, 130, 72, 8, "#fff");
            rr(wx + 8, 44, 114, 56, 5, "#9fd8ff");
            g.fillStyle = "#fff";
            g.fillRect(wx + 61, 44, 4, 56);
            g.fillRect(wx + 8, 69, 114, 4);
            g.font = "18px serif";
            g.fillText("☁️", wx + 28 + ((wx / 100 | 0) % 2) * 46, 66);
        });
    }

    // Các cửa lớp học
    (f == 1 ? KS : KS2).forEach((k, i) => {
        const dx = DX[k], r = RM[k];

        // Cửa
        for (let j = 0; j < 3; j++) {
            rg(dx + 110 + j * 30, 80, 26, 88, 4, ["#e17055", "#fdcb6e", "#74b9ff"][(i + j) % 3]);
        }

        // Bảng hiệu lớp
        rr(dx - 56, 34, 112, 136, 8, "#fff");
        rg(dx - 46, 44, 92, 126, 5, "#9a6236");
        rr(dx - 24, 58, 48, 40, 5, "#bfe6ff");

        g.fillStyle = "#ffd23f";
        g.beginPath();
        g.arc(dx + 32, 118, 4, 0, 7);
        g.fill();

        rr(dx - 66, 4, 132, 26, 8, "#2c3e66");
        tx(r.e + " " + r.n, dx, 23, 14, "#fff");
    });

    tx(f == 1 ? "Chào mừng đến Trường Vui Vẻ 🎒" : "Góc Thư Viện — Tầng 2 📚", 1700, 62, 22, f == 1 ? "#c0504d" : "#8e5a1e");

    // Chậu cây cảnh
    g.font = "40px serif";
    [250, 900, 1700, 2500, 3250].forEach(x => g.fillText("🪴", x, 170));

    // Cầu thang ở HAI đầu hành lang
    [95, 3165].forEach(sx0 => {
        g.fillStyle = "rgba(0,0,0,.1)";
        g.fillRect(sx0, 170, 140, 250);
        for (let i = 0; i < 6; i++) {
            rg(sx0 + 6 + i * 9, 176 + i * 26, 128 - i * 18, 24, 4, i % 2 ? "#b98a55" : "#a5763f");
        }
        tx(f == 1 ? "▲ Lên Tầng 2" : "▼ Xuống Tầng 1", sx0 + 70, 152, 12, "#fff");
    });

    // Cửa ra sân (chỉ tầng 1)
    if (f == 1) {
        rr(0, 200, 22, 190, 4, "#9fd8ff");
        g.fillStyle = "#fff8";
        g.fillRect(4, 200, 5, 190);
        tx("Ra sân", 50, 180, 12, "#223");
    }

    // Cửa các phòng phía NAM + cổng chính ở mép dưới sảnh (chỉ tầng 1)
    if (f == 1) {
        KSS.forEach((k) => {
            const dx = DXS[k], r = RM[k];
            rg(dx - 55, 992, 160, 108, 6, "#9a6236");
            rr(dx - 55, 992, 160, 30, 6, "#2c3e66");
            tx(r.e + " " + r.n, dx + 25, 1012, 13, "#fff");
        });
        rg(1560, 986, 280, 114, 6, "#7a4a2a");
        rr(1560, 986, 280, 30, 6, "#2c3e66");
        tx("🚪 Cổng chính", 1700, 1006, 13, "#fff");
    }

    // Ánh sáng chiếu vào
    for (let i = 0; i < 7; i++) {
        g.fillStyle = "rgba(255,240,170,.35)";
        g.beginPath();
        g.ellipse(150 + i * 500, 320, 90, 30, 0, 0, 7);
        g.fill();
    }
}

function drawRoom() {
    const r = RM[rk];
    g.fillStyle = r.f;
    g.fillRect(0, 0, 1000, 600);
    
    // Sàn nhà
    g.fillStyle = "rgba(0,0,0,.06)";
    for (let i = 0; i < 20; i++) {
        for (let j = 0; j < 12; j++) {
            if ((i + j) % 2) g.fillRect(i * 50, j * 50, 50, 50);
        }
    }

    // Tường
    const q = g.createLinearGradient(0, 0, 0, 140);
    q.addColorStop(0, "#fbf5e6");
    q.addColorStop(1, "#e4d8bf");
    g.fillStyle = q;
    g.fillRect(0, 0, 1000, 140);
    rr(0, 128, 1000, 14, 0, "#8b6b4a");

    // Bảng đen
    rr(236, 14, 528, 108, 10, "#7a5230");
    rr(248, 26, 504, 82, 6, "#2f5d4a");
    tx(r.b, 500, 78, 26, "#fff");
    rr(300, 112, 400, 8, 3, "#a97c50");

    // Đồng hồ treo tường
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(110, 64, 30, 0, 7);
    g.fill();
    g.strokeStyle = "#333";
    g.lineWidth = 4;
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(110, 64);
    g.lineTo(110, 46);
    g.moveTo(110, 64);
    g.lineTo(124, 70);
    g.stroke();

    // Cửa sổ
    rr(826, 20, 118, 92, 8, "#fff");
    rr(834, 28, 102, 76, 5, "#9fd8ff");
    g.fillStyle = "#fff";
    g.fillRect(883, 28, 4, 76);
    g.fillRect(834, 64, 102, 4);

    // Trang trí
    g.font = "46px serif";
    g.fillText(r.e, 50, 122);
    g.fillText(r.e, 950, 170);

    // Thảm
    const rug = g.createRadialGradient(500, 450, 20, 500, 450, 260);
    rug.addColorStop(0, "rgba(255,255,255,.35)");
    rug.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rug;
    g.fillRect(200, 300, 600, 300);

    // Bục giảng
    rr(420, 555, 160, 45, 8, "#7a4a2a");
    rr(432, 562, 60, 38, 4, "#9a6236");
    rr(508, 562, 60, 38, 4, "#9a6236");

    // Học sinh
    studs.forEach(s => {
        if (s.on) chr(s.x, s.y, s.c, "", s.n, tt * 2 + s.x, null, 0);
    });

    // Bàn ghế học sinh
    desks.forEach(d => {
        g.fillStyle = "rgba(0,0,0,.18)";
        g.beginPath();
        g.ellipse(d[0] + 48, d[1] + 54, 52, 8, 0, 0, 7);
        g.fill();
        
        rg(d[0], d[1] + 10, 90, 36, 6, "#c68b4e");
        rr(d[0] + 8, d[1] + 46, 6, 10, 2, "#7a5230");
        rr(d[0] + 76, d[1] + 46, 6, 10, 2, "#7a5230");
        rr(d[0] + 30, d[1] + 16, 28, 16, 3, "#fff");
    });

    // Kệ sách (trang trí Thư viện tầng 2)
    if (rk == "lib") {
        [70, 810].forEach(bx => {
            rr(bx, 150, 120, 140, 6, "#8b5a2b");
            for (let i = 0; i < 2; i++) {
                for (let j = 0; j < 6; j++) {
                    rr(bx + 10 + j * 17, 160 + i * 62, 13, 44, 2,
                        ["#e17055", "#fdcb6e", "#74b9ff", "#55b36a", "#e07aa8", "#8f7ae0"][(i + j) % 6]);
                }
                rr(bx + 6, 212 + i * 62, 108, 8, 2, "#6d4520");
            }
        });
    }

    // Táo để bàn
    rg(430, 236, 140, 32, 6, "#9c6b3f");
    g.font = "22px serif";
    g.fillText("🍎", 450, 262);

    // Giáo viên
    const near_ = Math.hypot(me.x - 500, me.y - 225) < 150;
    chr(500, 226, r.c, "🎓", r.t, tt * 2, near_ ? "Chào em!" : null, 0);
}

/* ══════ NHÀ ĂN (nội thất) ══════ */
function drawCanteen() {
    const w = 1400, h = 800;

    // Sàn gạch ấm áp
    const fl = g.createLinearGradient(0, 0, 0, h);
    fl.addColorStop(0, "#fdf3dc");
    fl.addColorStop(1, "#efd9b4");
    g.fillStyle = fl;
    g.fillRect(0, 0, w, h);

    for (let i = 0; i < 24; i++) {
        for (let j = 0; j < 14; j++) {
            if ((i + j) % 2) {
                g.fillStyle = "rgba(214,170,110,.16)";
                g.fillRect(i * 60, 190 + j * 45, 60, 45);
            }
        }
    }

    // Tường phía bắc
    const wl = g.createLinearGradient(0, 0, 0, 195);
    wl.addColorStop(0, "#fff6e0");
    wl.addColorStop(1, "#f2ddb8");
    g.fillStyle = wl;
    g.fillRect(0, 0, w, 195);
    g.fillStyle = "#8b6b4a";
    g.fillRect(0, 190, w, 8);

    // Cửa sổ lớn
    [80, 1160].forEach(wx => {
        rr(wx, 28, 160, 96, 10, "#fff");
        rr(wx + 8, 36, 144, 80, 6, "#9fd8ff");
        g.fillStyle = "#fff";
        g.fillRect(wx + 78, 36, 4, 80);
        g.fillRect(wx + 8, 74, 144, 4);
        g.font = "20px serif";
        g.fillText("☁️", wx + 34, 66);
    });

    // Biển hiệu
    rr(500, 16, 400, 58, 16, "#2c3e66");
    tx("🍔 NHÀ ĂN VUI VẺ 🍜", 700, 54, 25, "#ffd23f");

    // Quầy thức ăn
    rg(320, 210, 760, 92, 14, "#d98b4a");
    rr(330, 198, 740, 22, 10, "#fff4d6");
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(340, 210, 720, 8);
    g.font = "36px serif";
    g.textAlign = "center";
    ["🍱", "🍜", "🥪", "🍎", "🥛", "🍰"].forEach((e, i) => g.fillText(e, 400 + i * 120, 256));

    // Tủ kính + bảng menu
    rr(60, 220, 190, 150, 12, "#e3f2fd");
    g.fillStyle = "#90caf9";
    g.fillRect(70, 232, 170, 126);
    g.font = "34px serif";
    g.fillText("🥤", 120, 300);
    g.fillText("🧃", 190, 300);
    rr(1140, 214, 200, 160, 12, "#fffdf5");
    g.fillStyle = "#e65100";
    g.font = "bold 16px system-ui";
    g.fillText("THỰC ĐƠN", 1240, 242);
    g.fillStyle = "#5d4037";
    g.font = "bold 13px system-ui";
    ["🍜 Mì nóng", "🍱 Cơm hộp", "🥪 Bánh mì", "🥛 Sữa tươi"].forEach((t, i) => g.fillText(t, 1240, 270 + i * 24));

    // Đầu bếp
    g.font = "64px serif";
    g.fillText("👩‍🍳", 700, 178);
    const bubble = Math.sin(tt * 2) > .6;
    if (bubble) {
        rr(760, 108, 190, 46, 14, "#fff");
        tx("Mời bé dùng bữa! 😋", 855, 136, 13, "#c4502f");
    }

    // Bàn ăn + ghế
    const tables = [[360, 430], [760, 430], [1060, 430], [360, 620], [760, 620], [1060, 620]];
    tables.forEach(([tx0, ty0], i) => {
        g.fillStyle = "rgba(0,0,0,.14)";
        g.beginPath();
        g.ellipse(tx0 + 10, ty0 + 62, 86, 14, 0, 0, 7);
        g.fill();
        rr(tx0 - 64, ty0, 148, 22, 10, "#c98a4b");
        rr(tx0 - 60, ty0 + 4, 140, 8, 6, "#e3b07a");
        rr(tx0 - 52, ty0 + 22, 12, 40, 4, "#8b5a2b");
        rr(tx0 + 88, ty0 + 22, 12, 40, 4, "#8b5a2b");
        rr(tx0 - 96, ty0 - 6, 26, 12, 5, "#90a4ae");
        rr(tx0 + 118, ty0 - 6, 26, 12, 5, "#90a4ae");
        g.font = "26px serif";
        g.fillText(i % 2 ? "🍱" : "🍜", tx0 + 10, ty0 + 18);
    });

    // Cây cảnh
    g.font = "42px serif";
    [[120, 520], [1290, 520], [120, 700], [1290, 700]].forEach(([px, py]) => g.fillText("🪴", px, py));

    // Cửa ra sân
    rr(590, 700, 220, 100, 12, "#f1e7d3");
    rr(600, 708, 200, 92, 8, "#9fd8ff");
    g.fillStyle = "rgba(255,255,255,.6)";
    g.fillRect(690, 708, 6, 92);
    tx("🚪 Ra sân trường", 700, 682, 14, "#223");

    // Ánh sáng ấm
    for (let i = 0; i < 5; i++) {
        g.fillStyle = "rgba(255,235,150,.22)";
        g.beginPath();
        g.ellipse(160 + i * 280, 360, 100, 36, 0, 0, 7);
        g.fill();
    }
}`,D=`// ===== SCHEDULE: thời khóa biểu, đồng hồ, báo chuông, vào lớp đúng giờ =====
const DAY_NAME={1:"Thứ 2",2:"Thứ 3",3:"Thứ 4",4:"Thứ 5",5:"Thứ 6",6:"Thứ 7",7:"CN"};
const SUB_LABEL={math:"Toán",eng:"Tiếng Anh",van:"Ngữ văn",sci:"Khoa học"};
const CFG=Object.assign({
  useRealTime:true,simulateTime:null,demoMode:false,
  earlyMinutes:5,graceMinutes:10,notifyBeforeMinutes:2,
  autoEnterClass:false,allowFreePractice:true,requireOnTimeForLesson:true,
  schoolName:"Trường Vui Vẻ",timetable:[]
}, window.__SCHOOL_CONFIG__||{});
try{const st=localStorage.getItem("tvv_sim_time");if(st)CFG.simulateTime=st}catch(e){}
try{if(localStorage.getItem("tvv_demo")==="1")CFG.demoMode=true}catch(e){}
function pad2(n){return String(n).padStart(2,"0")}
function parseHM(s){const[h,m]=String(s).split(":").map(Number);return(h||0)*60+(m||0)}
function fmtHM(mins){const m=((mins%1440)+1440)%1440;return pad2(Math.floor(m/60))+":"+pad2(m%60)}
function nowDate(){
  if(CFG.simulateTime){const d=new Date(),[h,m]=String(CFG.simulateTime).split(":").map(Number);d.setHours(h||0,m||0,0,0);return d}
  return new Date();
}
function todayDow(d=nowDate()){const x=d.getDay();return x===0?7:x}
function nowMins(d=nowDate()){return d.getHours()*60+d.getMinutes()}
function buildDemoTimetable(){
  const base=nowMins(),day=todayDow();
  return[
    {day,start:fmtHM(base+1),end:fmtHM(base+8),subject:"math",type:"lesson",title:"Toán (demo)"},
    {day,start:fmtHM(base+9),end:fmtHM(base+16),subject:"van",type:"lesson",title:"Ngữ văn (demo)"},
    {day,start:fmtHM(base+17),end:fmtHM(base+24),subject:"eng",type:"exam",examId:"thi_anh_1",title:"Thi Tiếng Anh (demo)"},
    {day,start:fmtHM(base+25),end:fmtHM(base+32),subject:"math",type:"exam",examId:"thi_toan_1",title:"Thi Toán (demo)"}
  ];
}
// Lịch DEMO dựng 1 lần/buổi chơi (không dựng lại mỗi giây — nếu không key tiết
// sẽ đổi liên tục và game báo chuông + dẫn bé về lớp mỗi phút).
let _demoTable=null;
function activeTimetable(){
  if(!CFG.demoMode)return CFG.timetable||[];
  if(!_demoTable)_demoTable=buildDemoTimetable();
  return _demoTable;
}
function periodKey(p){return[p.day,p.start,p.end,p.subject,p.type,p.examId||""].join("|")}
function periodsForDay(day){return activeTimetable().filter(p=>(p.days||[p.day]).includes(day)).sort((a,b)=>parseHM(a.start)-parseHM(b.start))}
function findCurrentPeriod(){
  const day=todayDow(),now=nowMins(),early=CFG.earlyMinutes||0,grace=CFG.graceMinutes||0;
  return periodsForDay(day).find(p=>{
    const s=parseHM(p.start)-early,e=parseHM(p.end)+grace;
    return now>=s&&now<e;
  })||null;
}
function findNextPeriod(){
  const day=todayDow(),now=nowMins();
  const today=periodsForDay(day).find(p=>parseHM(p.start)>now);
  if(today)return today;
  for(let i=1;i<=7;i++){const d=((day-1+i)%7)+1;const list=periodsForDay(d);if(list.length)return Object.assign({},list[0],{_futureDay:d})}
  return null;
}
function periodInSession(p){
  if(!p)return false;
  const day=todayDow(),now=nowMins();
  if(!(p.days||[p.day]).includes(day))return false;
  return now>=parseHM(p.start)-(CFG.earlyMinutes||0)&&now<parseHM(p.end)+(CFG.graceMinutes||0);
}
let _lastPeriodKey="",_notifiedKeys={};
function canStartLesson(type,{force}={}){
  if(force||!CFG.requireOnTimeForLesson)return true;
  const cur=findCurrentPeriod();
  if(cur&&cur.subject===type&&cur.type==="lesson"&&periodInSession(cur))return true;
  if(CFG.allowFreePractice)return true;
  toast("⏰ Chưa đến giờ học "+(SUB_LABEL[type]||type)+" theo TKB!");
  return false;
}
function canStartExam(ex,{force}={}){
  if(force||!CFG.requireOnTimeForLesson)return true;
  const cur=findCurrentPeriod();
  if(cur&&cur.type==="exam"&&(cur.examId===ex.id||cur.subject===ex.subject)&&periodInSession(cur))return true;
  if(CFG.allowFreePractice)return true;
  toast("⏰ Bài thi này chưa đến giờ theo thời khóa biểu!");
  return false;
}
/* Nút "Vào học ngay" trong modal Thời khóa biểu (bé chủ động bấm): đặt tiết
   vào PEND rồi đưa thẳng bé vào lớp. Đây là hành động chủ động nên được
   dịch chuyển ngay; còn khi tới giờ học bình thường game KHÔNG tự dịch
   chuyển nữa — mũi tên chỉ đường (ui.js questWaypoint) dẫn bé tự đi vào
   lớp, vào đúng lớp ngồi vào bàn là PEND tự bắt đầu bài học/thi. */
function startPeriodActivity(p,{force}={}){
  if(!p)return;
  PEND=p;
  if(sc!="room"||rk!=p.subject)go("room",500,545,p.subject);
  toast(p.type==="exam"?"📝 Ngồi vào bàn là bài thi bắt đầu!":"📖 Ngồi vào bàn là học luôn nhé!");
}
function tickSchedule(){
  const d=nowDate(),hm=pad2(d.getHours())+":"+pad2(d.getMinutes())+":"+pad2(d.getSeconds());
  const cur=findCurrentPeriod(),nxt=findNextPeriod();
  let line="🕒 "+hm+" · "+DAY_NAME[todayDow(d)];
  if(CFG.demoMode)line+=" · DEMO";
  if(CFG.simulateTime)line+=" · giả lập";
  if(cur)line+=" · 🔔 "+cur.title+" ("+cur.start+"–"+cur.end+")";
  else if(nxt)line+=" · tiếp: "+nxt.title+" "+nxt.start+(nxt._futureDay?" "+DAY_NAME[nxt._futureDay]:"");
  $("clk").textContent=line;
  const bel=$("bell");
  if(cur){bel.style.display="block";bel.textContent=(cur.type==="exam"?"📝 ":"📖 ")+"Đang giờ: "+cur.title+" · vào lớp "+(SUB_LABEL[cur.subject]||"")+"!"}
  else bel.style.display="none";
  const key=cur?periodKey(cur):"";
  if(key&&key!==_lastPeriodKey){
    _lastPeriodKey=key;
    if(!_notifiedKeys[key]){
      _notifiedKeys[key]=1;
      // Chỉ báo + để mũi tên chỉ đường dẫn vào lớp; KHÔNG tự dịch chuyển
      // bé vào lớp nữa (bé tự đi theo mũi tên, vào đúng lớp thì nhánh
      // "vào lớp giữa giờ" bên dưới đặt PEND chờ bé ngồi vào bàn).
      toast((cur.type==="exam"?"📝 Đến giờ thi: ":"🔔 Đến giờ học: ")+cur.title+" — đi theo mũi tên vào lớp nhé!");
    }
  }
  if(!cur){_lastPeriodKey="";PEND=null}
  // Vào lớp giữa giờ: vẫn còn thời gian thì chờ bé ngồi vào bàn
  else if(!PEND&&!_doneKeys[key]&&!open_&&!climb&&sc=="room"&&rk==cur.subject&&periodInSession(cur))PEND=cur;
  // báo trước
  if(!cur&&nxt&&!nxt._futureDay){
    const left=parseHM(nxt.start)-nowMins();
    const nk="pre:"+periodKey(nxt);
    if(left>0&&left<=(CFG.notifyBeforeMinutes||2)&&!_notifiedKeys[nk]){
      _notifiedKeys[nk]=1;
      toast("⏳ Sắp đến giờ "+nxt.title+" ("+nxt.start+")");
    }
  }
}
function showSchedule(){
  if(open_)return;
  const day=todayDow(),list=periodsForDay(day),cur=findCurrentPeriod(),nxt=findNextPeriod();
  const rows=list.length?list.map(p=>{
    const cls=cur&&periodKey(cur)===periodKey(p)?"now":(nxt&&periodKey(nxt)===periodKey(p)?"next":"");
    return\`<tr class="\${cls}"><td>\${p.start}–\${p.end}</td><td>\${p.title}</td><td><span class="tag \${p.type==="exam"?"exam":""}">\${p.type==="exam"?"Thi":"Học"}</span></td></tr>\`;
  }).join(""):\`<tr><td colspan="3">Hôm nay không có tiết (xem các ngày khác bên dưới)</td></tr>\`;
  const week=[1,2,3,4,5].map(d=>{
    const ps=periodsForDay(d);
    return\`<p style="text-align:left;margin:6px 0 2px;font-weight:800">\${DAY_NAME[d]}\${d===day?" ← hôm nay":""}</p>\`+
      (ps.length?\`<table class="ttab"><tbody>\${ps.map(p=>\`<tr><td>\${p.start}</td><td>\${p.title}</td><td>\${p.type==="exam"?"📝":"📖"}</td></tr>\`).join("")}</tbody></table>\`:"<p style='font-size:12px;color:#666'>Nghỉ</p>");
  }).join("");
  modal(\`<h2>📅 Thời khóa biểu</h2>
<p style="font-size:13px">Giờ máy: <b>\${pad2(nowDate().getHours())}:\${pad2(nowDate().getMinutes())}</b> · \${DAY_NAME[day]}\${CFG.demoMode?" · <b>DEMO</b>":""}\${CFG.simulateTime?" · giả lập "+CFG.simulateTime:""}</p>
\${cur?\`<p style="background:#fff3c4;padding:8px;border-radius:12px;font-weight:800">🔔 Đang học: \${cur.title} (\${cur.start}–\${cur.end})</p><button class="btn" id="joinNow">Vào học ngay</button>\`:nxt?\`<p>Tiết tiếp: <b>\${nxt.title}</b> lúc \${nxt.start}\${nxt._futureDay?" ("+DAY_NAME[nxt._futureDay]+")":""}</p>\`:""}
<h3 style="margin:10px 0 4px;font-size:16px">Hôm nay</h3>
<table class="ttab"><thead><tr><th>Giờ</th><th>Môn</th><th>Loại</th></tr></thead><tbody>\${rows}</tbody></table>
<details style="text-align:left;margin-top:8px"><summary style="font-weight:800;cursor:pointer">Cả tuần</summary>\${week}</details>
<p style="font-size:11px;color:#666;margin-top:8px">Sửa lịch trong <code>data/schedule.js</code>. Bật demo: localStorage <code>tvv_demo=1</code>. Giả lập giờ: <code>tvv_sim_time="08:00"</code>.</p>
<button class="btn" id="togDemo" style="background:#bfe6ff;box-shadow:0 3px 0 #8ab">\${CFG.demoMode?"Tắt DEMO":"Bật DEMO thử lịch"}</button>
<button class="btn" id="b3" style="background:#ddd;box-shadow:0 3px 0 #aaa">Đóng</button>\`);
  if($("joinNow"))$("joinNow").onclick=()=>{close_();startPeriodActivity(cur,{force:true})};
  $("togDemo").onclick=()=>{
    CFG.demoMode=!CFG.demoMode;
    _demoTable=null;
    try{localStorage.setItem("tvv_demo",CFG.demoMode?"1":"0")}catch(e){}
    _notifiedKeys={};_lastPeriodKey="";
    close_();showSchedule();
    toast(CFG.demoMode?"🧪 DEMO: tiết sẽ bắt đầu sau ~1 phút":"Đã dùng thời khóa biểu thật");
  };
  $("b3").onclick=close_;
}
`,O=`// ===== SETTINGS: bảng ⚙️ Dữ liệu — sửa JSON câu hỏi ngay trong game =====
function cfg(){if(open_)return;
 modal(\`<h2>⚙️ Dữ liệu câu hỏi & bài thi</h2><p style="font-size:13px;margin:4px 0">Sửa JSON bên dưới rồi bấm <b>Áp dụng</b>. Dữ liệu được lưu trên trình duyệt của bạn. Muốn sửa vĩnh viễn: chép JSON này dán đè vào file <code>data/questions.js</code>.</p><textarea id="ta" spellcheck="false"></textarea><div id="er"></div><button class="btn" id="ap">✅ Áp dụng</button> <button class="btn" id="cp" style="background:#bfe6ff;box-shadow:0 3px 0 #8ab">📋 Sao chép</button> <button class="btn" id="rs" style="background:#ffd0d0;box-shadow:0 3px 0 #c99">↩️ Mặc định</button> <button class="btn" id="cl" style="background:#ddd;box-shadow:0 3px 0 #aaa">Đóng</button>\`);
 $("ta").value=JSON.stringify(DATA,null,1);
 $("ap").onclick=()=>{try{const x=JSON.parse($("ta").value),er=vd(x);if(er){$("er").textContent="❌ "+er;return}DATA=x;try{localStorage.setItem("tvv_data",JSON.stringify(x))}catch(e){}close_();toast("✅ Đã cập nhật câu hỏi & bài thi!")}catch(e){$("er").textContent="❌ JSON lỗi: "+e.message}};
 $("cp").onclick=()=>{try{navigator.clipboard.writeText($("ta").value).then(()=>toast("📋 Đã sao chép JSON"),()=>{$("ta").select()})}catch(e){$("ta").select()}};
 $("rs").onclick=()=>{try{localStorage.removeItem("tvv_data")}catch(e){}loadData();close_();toast("↩️ Đã khôi phục dữ liệu mặc định")};
 $("cl").onclick=close_}
`,k=`// ===== STATE: tiến trình người chơi (lưu localStorage), cảnh hiện tại, nhân vật =====
// Đồng bộ ví coin tài khoản (key gq_coin_wallet_v1 trong localStorage)
function getProfileWallet() {
  try {
    const raw = JSON.parse(localStorage.getItem("gq_coin_wallet_v1") || "null");
    if (raw && typeof raw.coins === "number") {
      return {
        coins: Math.max(0, Math.round(raw.coins)),
        pending: Number(raw.pending) || 0,
        updatedAt: Number(raw.updatedAt) || Date.now()
      };
    }
  } catch (e) {}
  return null;
}

function syncProfileWallet(newCoins) {
  try {
    const target = Math.max(0, Math.round(Number(newCoins) || 0));
    const raw = JSON.parse(localStorage.getItem("gq_coin_wallet_v1") || "{}");
    const current = typeof raw.coins === "number" ? Math.max(0, Math.round(raw.coins)) : target;
    const diff = target - current;
    raw.coins = target;
    raw.pending = (Number(raw.pending) || 0) + diff;
    raw.updatedAt = Date.now();
    localStorage.setItem("gq_coin_wallet_v1", JSON.stringify(raw));
    if (window.parent && window.parent !== window && diff !== 0) {
      try {
        window.parent.postMessage({ type: "gq:walletDelta", data: { amount: diff } }, "*");
        window.parent.postMessage({ type: "gq:wallet", coins: target, delta: diff }, "*");
      } catch (e) {}
    }
  } catch (e) {}
}

/* ── Thú cưng: loài + thức ăn dùng chung cho Vườn thú cưng và Nhà ăn ── */
const PET_SPECIES = {
  dog:    { icon: "🐶", name: "Cún con",  color: "#ffcc80" },
  cat:    { icon: "🐱", name: "Mèo con",  color: "#ffe0b2" },
  bird:   { icon: "🐦", name: "Chim nhỏ", color: "#b3e5fc" },
  fish:   { icon: "🐟", name: "Cá vàng",  color: "#ffcc80" },
  monkey: { icon: "🐵", name: "Khỉ con",  color: "#d7ccc8" }
};
const PET_FOODS = {
  bone: { name: "Xương gặm",      icon: "🦴", price: 8,  exp: 20, hunger: 25, bond: 2, energy: 2,  desc: "Món khoái khẩu" },
  fish: { name: "Cá tươi",        icon: "🐟", price: 12, exp: 32, hunger: 32, bond: 4, energy: 5,  desc: "Giàu dinh dưỡng" },
  seed: { name: "Hạt dinh dưỡng", icon: "🌰", price: 10, exp: 26, hunger: 22, bond: 3, energy: 8,  desc: "Tốt cho sức khỏe" },
  cake: { name: "Bánh thưởng",    icon: "🍰", price: 20, exp: 48, hunger: 38, bond: 7, energy: 10, desc: "Món yêu thích" }
};
function defaultPetState() {
  return {
    species: "dog", name: "Cún của tôi", color: "cream",
    level: 1, exp: 0, expNeeded: 200,
    mood: "happy", bonded: 10,
    hunger: 80, happy: 80, clean: 80, energy: 80,
    food: { bone: 2, fish: 0, seed: 0, cake: 0 },
    ownedAccessories: [], equipped: "",
    claimed: {},
    totalFeeds: 0, totalPlays: 0, totalWashes: 0, totalCorrect: 0, totalWrong: 0,
    lastCareAt: Date.now()
  };
}

let S = {
  coins: 100, gems: 0, xp: 0, lv: 1, en: 100,
  hat: "", col: "#ff9f43", own: ["", "#ff9f43"], q: {},
  pet: defaultPetState()
};
try {
  const s = localStorage.getItem("tvv");
  if (s) S = Object.assign(S, JSON.parse(s));
} catch (e) {}

// Ưu tiên số coin từ ví tài khoản profile gq_coin_wallet_v1
const pWallet = getProfileWallet();
if (pWallet !== null) {
  S.coins = pWallet.coins;
} else {
  syncProfileWallet(S.coins);
}

S.exam = S.exam || {};
// ── Điểm nhiệm vụ (⭐, cộng dồn) + nhiệm vụ ngày làm mới mỗi ngày ──
S.qp = S.qp || 0;
S.qdone = S.qdone || {};
const _qToday = new Date().toDateString();
if (S.qday !== _qToday) { S.q = {}; S.qdone = {}; S.qday = _qToday; }
function save() {
  S._updated = Date.now();
  syncProfileWallet(S.coins);
  try { localStorage.setItem("tvv", JSON.stringify(S)); } catch (e) {}
  try { if (typeof scheduleSchoolSync === "function") scheduleSchoolSync(); } catch (e) {}
}

// Lắng nghe thay đổi ví coin từ bên ngoài (Profile / Home / Wallet API)
window.addEventListener("storage", function (e) {
  if (e.key === "gq_coin_wallet_v1") {
    const pw = getProfileWallet();
    if (pw && pw.coins !== S.coins) {
      S.coins = pw.coins;
      const coinEl = document.getElementById("coin");
      if (coinEl) coinEl.textContent = "🪙 " + S.coins;
      if (typeof updateGardenWalletHUD === "function") updateGardenWalletHUD();
    }
  }
});
window.addEventListener("message", function (e) {
  const msg = e && e.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "gq:wallet" && typeof msg.coins === "number") {
    S.coins = Math.max(0, Math.round(msg.coins));
    const coinEl = document.getElementById("coin");
    if (coinEl) coinEl.textContent = "🪙 " + S.coins;
    if (typeof updateGardenWalletHUD === "function") updateGardenWalletHUD();
  }
});
const D={out:[3200,2000],hall:[3400,1100],hall2:[3400,1100],room:[1000,600],can:[1400,800]};
let sc="out",rk="math",fade=0,open_=false,tt=0,ft=[],flowers=[],ftime=0;
const me={x:1600,y:900,mv:0,t:0,h:0};
// Tên dán trên đầu nhân vật của bé — do app gửi vào (window.__SCHOOL_INIT__.playerName)
var playerName="Bạn";
`,A=`// ===== SYNC: nhận avatar + tiến độ từ app, gửi tiến độ lên API =====
// Dữ liệu vẫn được lưu localStorage như cũ (chơi được khi mất mạng), nhưng mỗi
// lần state thay đổi sẽ gửi thêm một bản cho trang cha để đẩy lên API.
//
// Trang cha (src/pages/SchoolMissionPage.jsx) chịu trách nhiệm:
//   · giữ hàng đợi khi mất mạng,
//   · gửi lại khi có wifi,
//   · trả state mới nhất về qua window.__SCHOOL_INIT__.savedState.

var schoolSyncReady = false;
var schoolSyncTimer = null;
var schoolLastSent = "";

function scheduleSchoolSync(delay) {
    if (!schoolSyncReady) return;
    if (schoolSyncTimer) clearTimeout(schoolSyncTimer);
    schoolSyncTimer = setTimeout(sendSchoolSync, delay == null ? 700 : delay);
}

function schoolSyncPayload() {
    var need = S.lv * 50 || 50;
    return {
        level: S.lv,
        experience: S.xp,
        progress: Math.max(0, Math.min(1, S.xp / need)),
        gameName: "Trường Vui Vẻ",
        gameState: S
    };
}

// Năng lượng tự hồi và _updated đổi liên tục; bỏ qua khi so sánh để không gọi
// API mỗi 5 giây chỉ vì hai giá trị này.
function schoolSyncSignature(state) {
    var copy = {};
    Object.keys(state || {}).forEach(function (key) {
        if (key !== "_updated" && key !== "en") copy[key] = state[key];
    });
    return JSON.stringify(copy);
}

function sendSchoolSync(force) {
    schoolSyncTimer = null;
    if (!schoolSyncReady) return;
    if (window.parent === window) return;

    var payload = schoolSyncPayload();
    var signature = schoolSyncSignature(S);
    if (!force && signature === schoolLastSent) return;

    schoolLastSent = signature;
    try {
        window.parent.postMessage({ type: "school-save", data: payload }, "*");
    } catch (e) {
        schoolLastSent = "";
    }
}

function applySavedSchoolState(remote) {
    if (!remote || typeof remote !== "object") return false;

    var localAt = Number(S._updated) || 0;
    var remoteAt = Number(remote._updated) || 0;
    if (remoteAt <= localAt) return false;

    S = Object.assign({
        coins: 100, gems: 0, xp: 0, lv: 1, en: 100,
        hat: "", col: "#ff9f43", own: ["", "#ff9f43"], q: {}, exam: {},
        pet: defaultPetState()
    }, remote);
    S.exam = S.exam || {};
    try { localStorage.setItem("tvv", JSON.stringify(S)); } catch (e) { /* ignore */ }
    return true;
}

function initSchoolSync() {
    var init = window.__SCHOOL_INIT__ || {};

    playerName = init.playerName || "Bạn";

    var remote = init.savedState;
    var mergedRemote = applySavedSchoolState(remote);

    window.addEventListener("message", function (event) {
        var msg = event && event.data;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "school-name" && msg.data) {
            playerName = msg.data.playerName || "Bạn";
        }

        // Trang cha báo lại kết quả cộng coin thật (src/lib/schoolMissionRewards.js)
        if (msg.type === "school-coin-result" && msg.data) {
            var r = msg.data;
            if (r.granted) toast("💰 Đã cộng " + r.amount + " 🪙 vào ví của bạn!");
            else if (r.code === "cap") toast("💰 Hết lượt thưởng hôm nay (trần " + r.cap + " 🪙/ngày) — mai chơi tiếp nhé!");
            else if (r.code === "noauth") toast("💰 Đăng nhập để nhận coin thật nhé!");
            else toast("💰 Chưa cộng được coin — cần kết nối mạng!");
        }
    });

    // Đóng tab / chuyển trang: gửi ngay bản mới nhất, không đợi debounce.
    window.addEventListener("pagehide", function () { sendSchoolSync(true); });

    schoolSyncReady = true;

    var localAt = Number(S._updated) || 0;
    var remoteAt = remote && Number(remote._updated) || 0;
    if (!mergedRemote && (!remote || localAt > remoteAt)) {
        scheduleSchoolSync(1200);
    }

    if (window.parent !== window) {
        try {
            window.parent.postMessage({ type: "school-ready", data: { gameId: "school-mission" } }, "*");
        } catch (e) { /* ignore */ }
    }
}
`,j=`// ===== UI: thông báo, popup +xu, cộng thưởng, tiến độ nhiệm vụ, hộp thoại =====
function toast(t){const e=$("toast");e.textContent=t;e.style.display="block";clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.display="none",2200)}
function pop(s){ft.push({x:me.x,y:me.y-90,s,t:1.4})}
function gain(c,x){
    // Thú cưng cấp ≥10 có kỹ năng "Bạn đồng hành": +10% XP học tập
    let petBonus = 0;
    if (S.pet && S.pet.level >= 10) petBonus = Math.round(x * 0.1);
    S.coins += c; S.xp += x + petBonus;
    pop("+" + c + "🪙 +" + (x + petBonus) + "XP");
    // Học bài cũng giúp thú cưng nhận EXP
    if (typeof window.schoolPetGainExp === "function") window.schoolPetGainExp(Math.max(1, Math.round(x / 2)));
    const need = S.lv * 50;
    if (S.xp >= need) {
        S.xp -= need; S.lv++; S.gems += 2;
        toast("🎉 Lên cấp " + S.lv + "! " + (S.lv == 2 ? "Mở Vườn trường 🌸" : S.lv == 3 ? "Mở Sân thể thao 🏃" : "+2 💎"));
    }
    save();
}
function prog(k,n=1){const q=QU.find(x=>x.k==k);if(!q)return;S.q[k]=(S.q[k]||0)+n;if(S.q[k]>=q.n){S.q[k]=0;S.coins+=q.c;S.gems+=q.g;const pts=q.p||10;S.qp=(S.qp||0)+pts;S.qdone=S.qdone||{};S.qdone[k]=(S.qdone[k]||0)+1;realCoin(q.c,"quest:"+k);setTimeout(()=>toast("✅ Xong nhiệm vụ \\""+q.t+"\\"! +"+q.c+"🪙 +"+q.g+"💎 +"+pts+"⭐ điểm nhiệm vụ"),600)}save()}

/* ── CHỈ ĐƯỜNG (GIỜ HỌC + NHIỆM VỤ) ──────────────────────────────────
   Ưu tiên 1: đang giờ học/thi theo TKB → chỉ vào đúng lớp của tiết đó.
   Ưu tiên 2: nhiệm vụ đang làm = nhiệm vụ đầu tiên trong QU chưa xong hôm nay.
   questDest: đích cuối (phòng/khu vực) của nhiệm vụ.
   questWaypoint: điểm cần tới NGAY trong cảnh hiện tại (đích cuối nếu
   cùng cảnh, không thì cửa/cầu thang dẫn sang cảnh chứa đích) — hai hàm
   vẽ (render.js 2D, world3d.js 3D) dùng điểm này để vẽ vòng sáng +
   mũi tên nhún nhảy và mũi tên ở mép màn hình khi đích ngoài khung. */
function activeQuest(){return QU.find(q=>!(S.qdone&&S.qdone[q.k]))||null}
function questDest(q){
 if(!q)return null;
 const k=q.k;
 if(k=="math"||k=="eng"||k=="sci"||k=="van")return{sc:"hall",x:DX[k]+25,y:225,label:RM[k].n+" · Hành lang tầng 1"};
 if(k=="read")return{sc:"hall2",x:DX.lib+25,y:225,label:"Thư viện · Hành lang tầng 2"};
 if(k=="exam"){
  const p=(typeof findCurrentPeriod=="function"&&(findCurrentPeriod()||findNextPeriod()))||null;
  if(p&&RM[p.subject])return{sc:"hall",x:DX[p.subject]+25,y:225,label:RM[p.subject].n+" · Vào lớp làm bài"};
  return{sc:"hall",x:1700,y:225,label:"Một lớp học · Hành lang tầng 1"};
 }
 if(k=="flower")return{sc:"out",x:1020,y:1290,label:"Vườn trường"};
 if(k=="pet")return{sc:"out",x:2110,y:1290,label:"Vườn thú cưng"};
 return null; // chat: làm ở bất cứ đâu, không có đích cố định
}
function questWaypoint(){
 // ƯU TIÊN 1 — đang giờ học/thi theo thời khóa biểu: mũi tên chỉ vào đúng
 // lớp của tiết hiện tại để bé tự đi theo (game không tự dịch chuyển bé
 // vào lớp nữa). Vào đúng lớp rồi thì chỉ tới chỗ giáo viên; bé ngồi vào
 // bàn là PEND (world.js) tự bắt đầu bài học/thi.
 const cur=(typeof findCurrentPeriod=="function")?findCurrentPeriod():null;
 if(cur&&RM[cur.subject]&&DX[cur.subject]!=null){
  const cd=cur.subject=="lib"
   ?{sc:"hall2",x:DX.lib+25,y:225,label:RM.lib.n+" · Vào thư viện"}
   :{sc:"hall",x:DX[cur.subject]+25,y:225,label:RM[cur.subject].n+" · Vào lớp "+(cur.type=="exam"?"thi":"học")};
  if(sc=="room"){
   if(rk==cur.subject)return{x:500,y:235,label:"Tới chỗ "+(RM[rk].t||"giáo viên")+" để "+(cur.type=="exam"?"thi":"học")};
   return{x:500,y:572,label:"Ra hành lang"};
  }
  if(cd.sc==sc)return{x:cd.x,y:cd.y,label:cd.label};
  if(sc=="out")return{x:1600,y:505,label:"Vào cổng trường"};
  if(sc=="can")return{x:700,y:750,label:"Ra sân trường"};
  if(sc=="hall"&&cd.sc=="hall2")return{x:3235,y:300,label:"Lên cầu thang · Tầng 2"};
  if(sc=="hall2")return{x:3235,y:300,label:"Xuống cầu thang · Tầng 1"};
  return null;
 }
 // ƯU TIÊN 2 — nhiệm vụ ngày đang làm dở.
 const q=activeQuest();if(!q)return null;
 const d=questDest(q);if(!d)return null;
 if(sc=="room"){
  if(q.k==rk||(q.k=="read"&&rk=="lib")||q.k=="exam")return{x:500,y:235,label:rk=="lib"?"Chọn một cuốn sách để đọc":"Tới chỗ "+(RM[rk]?RM[rk].t:"giáo viên")+" để học"};
  return{x:500,y:572,label:"Ra hành lang"};
 }
 if(d.sc==sc)return{x:d.x,y:d.y,label:d.label};
 if(sc=="out")return{x:1600,y:505,label:"Vào cổng trường"};
 if(sc=="can")return{x:700,y:750,label:"Ra sân trường"};
 if(sc=="hall"&&d.sc=="hall2")return{x:3235,y:300,label:"Lên cầu thang · Tầng 2"};
 if(sc=="hall"&&d.sc=="out")return{x:35,y:300,label:"Ra sân trường"};
 if(sc=="hall2")return{x:3235,y:300,label:"Xuống cầu thang · Tầng 1"};
 return null;
}

/* ── Phần thưởng đổi ra coin THẬT trong ví của tài khoản ──
   Game không tự cộng coin thật (không có token trong iframe) mà bắn sự kiện
   cho trang cha: src/pages/SchoolMissionPage.jsx kiểm tra trần mỗi ngày rồi gọi
   /auth/me/wallet. Kết quả gửi ngược lại qua "school-coin-result" (js/sync.js). */
function realCoin(n,reason){
    n=Math.round(Number(n)||0);
    if(!(n>0)||window.parent===window)return;
    try{window.parent.postMessage({type:"school-coin",data:{amount:n,reason}}, "*")}catch(e){}
}

/* Chỉ điểm cao mới thưởng: đúng ≥80% của một lần học → 10🪙, đúng hết → 15🪙.
   Trả về dòng chữ để hiển thị trong bảng kết quả (rỗng khi chưa tới mốc). */
function scoreBonus(ok,total,tag){
    if(!(total>0))return "";
    if(ok>=total)return realCoin(15,"perfect:"+tag),"+15 🪙 ví thật — đúng hết câu!";
    if(ok>=Math.ceil(total*0.8))return realCoin(10,"highscore:"+tag),"+10 🪙 ví thật — làm bài tốt!";
    return "";
}
function modal(h){$("box").innerHTML=h;$("modal").style.display="flex";open_=true}
function close_(){$("modal").style.display="none";open_=false}
`,M=`// ===== WORLD: chuyển cảnh, vùng tương tác tự động, va chạm, chat, cập nhật mỗi khung hình =====

/* PEND  : tiết đang chờ bé ngồi vào bàn để học/thi (do js/schedule.js đặt)
   zin   : latch các vùng — phải rời vùng rồi mới kích hoạt lại
   climb : trạng thái leo cầu thang */
let PEND=null,_pendCd=0,_doneKeys={},zin={},climb=null;
let worldQpCache="";
let QG=null; // điểm chỉ đường của nhiệm vụ hiện tại (js/ui.js → questWaypoint)

function go(s,x,y,r){sc=s;me.x=x;me.y=y;if(r)rk=r;fade=1;zin={};npcClose();if(s=="room")toast("Chào mừng đến "+RM[rk].n+"!");if(s=="can")toast("🍔 Chào mừng đến Nhà ăn! Đến quầy để gọi món nhé!");if(W3)W3.enter()}

/* Hoạt động vui cho 2 phòng năng khiếu phía nam (chưa có bộ câu hỏi riêng
   nên không dùng quiz() — vào vùng dạy là hát/vẽ + nhận thưởng nhỏ). */
function roomFun(k){toast(RM[k].e+" Bé tham gia hoạt động ở "+RM[k].n+" cùng "+RM[k].t+"!");gain(5,3)}

/* Vùng TỰ KÍCH HOẠT: đi vào vùng là chạy ngay — KHÔNG có nút bấm.
   Vào cửa trường/cửa lớp/cầu thang hay bước vào nhà đều tự mở. */
function ZN(){
 if(sc=="out"){
  const z=[{id:"school",x:1520,y:440,w:160,h:130,f:()=>go("hall",140,300)}];
  P.forEach(p=>{if(p.lv&&S.lv<p.lv)return;
   const f={shop,can:()=>go("can",700,650),garden,pet:typeof petGarden==="function"?petGarden:garden,gym:typeof gym==="function"?gym:garden}[p.id];
   z.push(p.b?{id:p.id,x:p.x,y:p.y+p.h-10,w:p.w,h:60,f}:{id:p.id,x:p.x,y:p.y,w:p.w,h:p.h,f})});
  return z;
 }
 if(sc=="can")return[
  {id:"can-food",x:380,y:195,w:640,h:120,f:canteen},
  {id:"can-out",x:600,y:700,w:200,h:100,f:()=>go("out",390,1680)}];
 if(sc=="hall")return[
  {id:"out",x:0,y:195,w:70,h:210,f:()=>go("out",1600,640)},
  {id:"out-main",x:1560,y:850,w:280,h:55,f:()=>go("out",1600,640)},
  ...KS.map(k=>({id:"d_"+k,x:DX[k]-55,y:195,w:160,h:60,f:()=>go("room",500,505,k)})),
  ...KSS.map(k=>({id:"d_"+k,x:DXS[k]-55,y:850,w:160,h:55,f:()=>go("room",500,505,k)}))];
 if(sc=="hall2")return[
  {id:"d_lib",x:DX.lib-55,y:195,w:160,h:60,f:()=>go("room",500,505,"lib")}];
 if(sc=="room"){const south=DXS[rk];const ex={id:"exit",x:415,y:545,w:170,h:55,f:()=>south?go("hall",south+25,800):go(rk=="lib"?"hall2":"hall",(DX[rk]||520)+25,300)};
  if(south)return[{id:"teach",x:360,y:150,w:280,h:170,f:()=>roomFun(rk)},ex];
  return rk=="lib"
   ?[{id:"teach",x:360,y:150,w:280,h:170,f:readBook},ex]
   :[{id:"teach",x:360,y:150,w:280,h:170,f:()=>quiz(rk)},ex];}
 return[];
}

/* Ngồi vào bàn: đứng trong khoảng giữa hai hàng bàn, cạnh một bàn bất kỳ */
function seatAt(){return desks.find(d=>Math.abs(me.x-(d[0]+45))<58&&me.y>d[1]+50&&me.y<d[1]+108)||null}

/* ── CẦU THANG ĐI BỘ TỰ NHIÊN ──────────────────────────────────────────
   Không còn "tự trượt lên rồi đổi tầng": bé tự ĐI BỘ lên cầu thang ở cuối
   sảnh. Khi ở trong ô cầu thang, độ cao me.h tăng dần
   theo từng bậc (y càng nhỏ = càng lên cao); lên tới đỉnh thì sang tầng 2
   ngay tại cầu thang, đi xuống hết bậc thì về tầng 1. Hai bên có lan can
   nên chỉ vào cầu thang từ chân (tầng 1, phía nam) hoặc từ chiếu nghỉ
   (tầng 2, phía bắc) — không bước ngang qua lan can vào giữa cầu thang. */
/* BỐN cầu thang: hai đầu sảnh × hai dãy (bắc + nam), mỗi cầu thang nối
   tầng 1 với ban công cùng phía. yFoot = chân cầu thang (phía sảnh), yTop =
   đỉnh (phía ban công): dãy bắc leo về phía bắc (y giảm), dãy nam leo về
   phía nam (y tăng). landY/backY = điểm đáp khi sang tầng 2 / về tầng 1;
   exitX/exitDir = chỗ bước ngang ra khỏi chiếu nghỉ lên ban công. */
const STAIRS=[
 {x0:95,x1:235,yFoot:398,yTop:208,exitX:249,exitDir:1,landY:226,backY:412},
 {x0:3165,x1:3305,yFoot:398,yTop:208,exitX:3151,exitDir:-1,landY:226,backY:412},
 {x0:95,x1:235,yFoot:702,yTop:892,exitX:249,exitDir:1,landY:830,backY:688},
 {x0:3165,x1:3305,yFoot:702,yTop:892,exitX:3151,exitDir:-1,landY:830,backY:688},
];
let stair=null; // cầu thang đang leo (object trong STAIRS) hoặc null
function stairAt(x,y){return STAIRS.find(s2=>x>=s2.x0-2&&x<=s2.x1+2&&y>=Math.min(s2.yFoot,s2.yTop)-10&&y<=Math.max(s2.yFoot,s2.yTop)+10)||null}

function blocked(x,y){
 if(sc=="hall"||sc=="hall2"){
  if(y<195)return true;
  /* Ô cầu thang: chưa ở trên cầu thang thì không bước ngang qua lan can —
     tầng 1 chỉ vào từ chân cầu thang (y≥385), tầng 2 chỉ vào từ chiếu
     nghỉ (y≤235). Đang leo thì upd() tự kẹp vị trí trong ô. */
  if(y>905)return true;
  const stR=STAIRS.find(s2=>x>s2.x0-5&&x<s2.x1+5&&y>Math.min(s2.yFoot,s2.yTop)-20&&y<Math.max(s2.yFoot,s2.yTop)+20);
  if(!stair&&stR){
   const north=stR.yTop<stR.yFoot;
   if(sc=="hall"&&(north?y<stR.yFoot-13:y>stR.yFoot+13))return true;
   if(sc=="hall2"&&(north?y>stR.yTop+27:y<stR.yTop-27))return true;
  }
  /* Khoảng thông tầng giữa hai ban công (y 332–768): ở tầng 2 chỉ đi lại
     trên hai dải ban công, không bước qua lan can rơi xuống sảnh — xuống
     tầng 1 bằng cầu thang (đang leo thì miễn). */
  if(sc=="hall2"&&y>332&&y<768&&!stair)return true;
  /* Ban công nam chỉ sâu tới y=845 (phần sàn dựng 3D): quá đó là khoảng
     mở phía trên dãy cửa tầng 1 — không đi ra (trừ lúc đang leo thang). */
  if(sc=="hall2"&&y>848&&!stair)return true;
  return false;
 }
 if(sc=="can")return x<70||x>1330||y<195;
 if(sc=="room")return x<60||x>940||y<280||desks.some(d=>x>d[0]-8&&x<d[0]+98&&y>d[1]+8&&y<d[1]+52);
 return(x>1120&&x<2080&&y>120&&y<430)||P.some(p=>p.b?x>p.x+5&&x<p.x+p.w-5&&y>p.y+60&&y<p.y+p.h-10:(p.lv&&S.lv<p.lv&&x>p.x&&x<p.x+p.w&&y>p.y&&y<p.y+p.h))}

let last=performance.now();
function upd(dt){tt+=dt;if(fade>0)fade=Math.max(0,fade-dt*2.5);
 if(_pendCd>0)_pendCd-=dt;

 /* Cầu thang: đang leo thì kẹp trong ô cầu thang + tính độ cao theo bậc;
    lên đỉnh → sang tầng 2 ngay tại cầu thang; xuống hết bậc → về tầng 1;
    ở tầng 2 bước ngang ra khỏi chiếu nghỉ → ra hành lang tầng 2. */
 if(sc=="hall"||sc=="hall2"){
  if(!stair){const s0=stairAt(me.x,me.y);if(s0){stair=s0;if(sc=="hall2")fade=Math.max(fade,.7)}}
  if(stair){
   const st=stair,north=st.yTop<st.yFoot;
   const atLanding=north?me.y<=st.yTop+22:me.y>=st.yTop-22;
   if(sc=="hall2"&&atLanding&&((st.exitDir<0&&me.dx<-.4)||(st.exitDir>0&&me.dx>.4))){stair=null;me.h=1;me.x=st.exitX;fade=Math.max(fade,.8)}
   else if(sc=="hall"&&(north?me.y<=st.yTop+2:me.y>=st.yTop-2)){go("hall2",me.x,st.landY);me.h=1}
   else if(sc=="hall2"&&(north?me.y>=st.yFoot-1:me.y<=st.yFoot+1)){stair=null;me.h=0;go("hall",me.x,st.backY)}
   else if(sc=="hall"&&(north?me.y>=st.yFoot-1:me.y<=st.yFoot+1)){stair=null;me.h=0}
   if(stair){
    me.x=Math.max(st.x0+6,Math.min(st.x1-6,me.x));
    me.y=Math.max(Math.min(st.yTop,st.yFoot),Math.min(Math.max(st.yTop,st.yFoot)+4,me.y));
    me.h=Math.max(0,Math.min(1,north?(st.yFoot-me.y)/(st.yFoot-st.yTop):(me.y-st.yFoot)/(st.yTop-st.yFoot)));
   }
  } else me.h=(sc=="hall2")?1:0;
 } else {stair=null;me.h=0}

 const[WW,WH]=D[sc];
 if(!open_&&fade<.6){let dx=jx+((keys.d||keys.arrowright)?1:0)-((keys.a||keys.arrowleft)?1:0),dy=jy+((keys.s||keys.arrowdown)?1:0)-((keys.w||keys.arrowup)?1:0);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}
  /* 3D: cần câu/phiếm tính theo màn hình, phải xoay theo hướng máy quay để
     "đẩy lên" luôn là đi ra phía trước nhân vật. */
  if(W3){const a=W3.yaw(),c=Math.cos(a),s=Math.sin(a),rx=dx*c+dy*s,ry=-dx*s+dy*c;dx=rx;dy=ry}
  me.dx=dx;me.dy=dy;
  const sp=190*dt,nx=me.x+dx*sp,ny=me.y+dy*sp;if(!blocked(nx,me.y))me.x=Math.max(25,Math.min(WW-25,nx));if(!blocked(me.x,ny))me.y=Math.max(40,Math.min(WH-15,ny));me.mv=Math.min(1,m);if(m>.1)me.t+=dt*12}else {me.mv=0;me.dx=me.dy=0}
 S.en=Math.min(100,S.en+dt/3);
 npcs.forEach(n=>{n.t-=dt;if(n.t<0){n.tx=n.b[0]+Math.random()*(n.b[2]-n.b[0]);n.ty=n.b[1]+Math.random()*(n.b[3]-n.b[1]);n.t=3+Math.random()*5}const d=Math.hypot(n.tx-n.x,n.ty-n.y);n.mv=d>6?1:0;if(d>6){n.x+=(n.tx-n.x)/d*60*dt;n.y+=(n.ty-n.y)/d*60*dt}if(n.say>0)n.say-=dt;else if(!chatN&&n.sc==sc&&Math.hypot(n.x-me.x,n.y-me.y)<110&&Math.random()<.01)n.say=2.5});
 ft=ft.filter(f=>(f.t-=dt)>0);
 if(ftime>0){ftime-=dt;if(sc=="out")flowers=flowers.filter(f=>{if(Math.hypot(f.x-me.x,f.y-me.y)<30){prog("flower");gain(4,3);return false}return true});if(!flowers.length){ftime=0;toast("🌸 Thu hoa xong! Giỏi lắm!")}else if(ftime<=0){flowers=[];toast("Hết giờ rồi!")}}

 /* Vùng tự kích hoạt: vừa đi vào vùng là chạy hành động ngay */
 if(!open_&&fade<.4){
  ZN().forEach(z=>{
   const hit=me.x>z.x-14&&me.x<z.x+z.w+14&&me.y>z.y-14&&me.y<z.y+z.h+14;
   if(hit&&!zin[z.id]){zin[z.id]=1;z.f()}else if(!hit)zin[z.id]=0;
  });
 }

 /* Tới giờ + ngồi vào bàn → học/thi bắt đầu luôn, không bấm gì cả */
 if(PEND&&!open_&&fade<=0&&_pendCd<=0&&sc=="room"&&rk==PEND.subject){
  const st=seatAt();
  if(st){
   _pendCd=2;
   if(PEND.type=="exam"){
    const ex=(DATA.exams||[]).find(e=>e.id==PEND.examId)||(DATA.exams||[]).find(e=>e.subject==PEND.subject);
    if(ex)runExam(ex,{force:true});else toast("Lớp này chưa có đề thi!");
   }else quiz(PEND.subject,{force:true});
   if(open_){_doneKeys[periodKey(PEND)]=1;PEND=null}
  }
 }

 updChat(dt);

 $("loc").textContent=sc=="out"?"🌳 Sân trường":sc=="can"?"🍔 Nhà ăn":sc=="hall2"?"🏫 Hành lang — Tầng 2":sc=="hall"?"🏫 Hành lang — Tầng 1":"📍 "+RM[rk].n;
 $("lvt").textContent="⭐ Cấp "+S.lv;document.querySelector("#bar i").style.width=(S.xp/(S.lv*50)*100)+"%";
 $("coin").textContent="🪙 "+S.coins;$("gem").textContent="💎 "+S.gems;document.querySelector("#bar2 i").style.width=S.en+"%";
 const aq=activeQuest(),aqD=aq?questDest(aq):null;
 const aqHtml=aq
  ?\`<div class="qp-cur"><b>🎯 \${aq.t}</b><span class="qp-cnt">\${S.q[aq.k]||0}/\${aq.n}</span></div><div class="qp-bar"><i style="width:\${Math.min(100,(S.q[aq.k]||0)/aq.n*100)}%"></i></div><div class="qp-dest">\${aqD?("📍 Đến: "+aqD.label):"💬 Làm ở bất cứ đâu trong trường"}</div>\`
  :\`<div class="qp-cur"><b>🎉 Xong hết nhiệm vụ hôm nay!</b></div>\`;
 const qpNow=\`<div class="qp-head"><span>📋 Nhiệm vụ</span><span class="qp-pts">⭐ \${S.qp||0} điểm</span></div>\`+aqHtml+
  \`<div class="qp-list">\${QU.map(q=>\`\${S.qdone&&S.qdone[q.k]?"✅":(q===aq?"🎯":"•")} \${q.t}: \${S.qdone&&S.qdone[q.k]?"xong":((S.q[q.k]||0)+"/"+q.n)}\`).join("<br>")}</div>\`;
 if(qpNow!==worldQpCache){worldQpCache=qpNow;$("qp").innerHTML=qpNow}
 QG=questWaypoint();
 if(typeof updatePetHud==="function")updatePetHud();
 tickSchedule()}

/* ═══ TRÒ CHUYỆN VỚI HỌC SINH KHÁC ═══
   Đứng gần một bạn (~90px) khoảng 0.7s là hộp chat tự mở. Chọn câu trả lời,
   bạn ấy đáp lại theo ngữ cảnh thời khóa biểu. Đi xa là tự đóng; mỗi bạn
   nghỉ 25 giây mới chat tiếp để không bị làm phiền liên tục. */
let chatN=null,chatT=0,chatCd={};
const CHAT_REPLIES=[
 {t:"Chào bạn! 👋",r:()=>["Chào cậu! Rất vui được gặp cậu 😄","Hi hi, chào cậu nha. Học chăm nhé!","Lâu quá không gặp, nhớ cậu quá! 🤗"]},
 {t:"Hôm nay học gì vậy?",r:()=>{
   const cur=findCurrentPeriod(),nxt=findNextPeriod();
   if(cur)return["Giờ này đang học "+cur.title+" ("+cur.start+"–"+cur.end+") đó! Vào lớp nhanh lên 📚","Tiết "+cur.title+" đang diễn ra nè, ngồi vào bàn là học được liền!"];
   if(nxt&&nxt.type=="exam")return["Sắp thi "+(SUB_LABEL[nxt.subject]||nxt.subject)+" lúc "+nxt.start+" rồi, ôn bài đi thôi! 📝"];
   if(nxt)return["Tiết tới là "+nxt.title+" lúc "+nxt.start+" đó! ⏰","Chuẩn bị hết giờ ra chơi, tiết "+nxt.title+" sắp đến rồi!"];
   return["Hôm nay hết tiết rồi! Đi chơi thui 🎉","Không có tiết nào nữa, muỗi hết bài rồi 🤭"]}},
 {t:"Kể mình nghe điều hay đi!",r:()=>[
   "Ở tầng 2 có Thư viện, đọc sách được thưởng luôn đó! Cầu thang ở cuối hành lang nha 📚",
   "Căng tin có bánh mì siêu ngon, ăn xong đầy ắp năng lượng! 🥪",
   "Vườn trường có nhiều hoa xinh, thu đủ 8 bông là có quà đó! 🌸",
   "Sân thể thao mở ở cấp 3, chạy bộ vui cực luôn! ⚽",
   "Bật 📅 Thời khóa biểu là biết giờ học mỗi ngày luôn á!"]},
];
function chatTargets(){
 const a=npcs.filter(n=>n.sc==sc);
 if(sc=="room")studs.forEach(s=>{if(s.on)a.push({n:s.n,c:s.c,x:s.x,y:s.y})});
 return a;
}
function updChat(dt){
 for(const k in chatCd)if(chatCd[k]>0)chatCd[k]-=dt;
 if(open_||fade>0||climb){if(chatN)npcClose();return}
 let best=null,bd=1e9;
 chatTargets().forEach(n=>{const d=Math.hypot(n.x-me.x,n.y-me.y);if(d<bd){bd=d;best=n}});
 if(chatN){
  if(!best||best.n!=chatN.n||bd>170||chatT>30)npcClose();
  return;
 }
 if(best&&bd<95&&!(chatCd[best.n]>0)){chatT+=dt;if(chatT>.7)npcOpen(best)}else chatT=0;
}
function npcOpen(n){
 chatN=n;chatT=0;chatCd[n.n]=25;n.say=0;prog("chat");
 $("npcav").textContent=n.h||"🙂";
 $("npcname").textContent=n.n;
 $("npcmsg").textContent="Chào mình là "+n.n+"! Cậu muốn nói gì nào? 😊";
 $("npcrep").innerHTML=CHAT_REPLIES.map((r,i)=>\`<button data-i="\${i}">\${r.t}</button>\`).join("");
 [...$("npcrep").children].forEach((b,i)=>b.onclick=()=>{
  const rep=CHAT_REPLIES[i].r();
  $("npcmsg").textContent=rep[Math.floor(Math.random()*rep.length)];
  $("npcrep").innerHTML=\`<button id="bye">Kết thúc 💬</button>\`;
  $("bye").onclick=npcClose;
 });
 $("npcchat").style.display="flex";
}
function npcClose(){if(!chatN)return;chatN=null;const e=$("npcchat");if(e)e.style.display="none"}
`,N=`// ===== WORLD3D: thế giới 2.5D phẳng + camera sau vai (three.js r128) =====
/* Logic game vẫn chạy trên hệ toạ độ 2D cũ, chỉ thay lớp vẽ:
 *     X3 = (x2 - WW/2) / W3PX,  Z3 = (y2 - WH/2) / W3PX
 * nên blocked(), ZN(), thời khoá biểu, quiz, nhiệm vụ… không phải sửa.
 *
 * 2.5D: OrthographicCamera + auto-fit cho từng cảnh → thấy trọn phòng,
 * hành lang, nhà ăn mà không bị "bóp" như perspective cũ. */

var W3 = null;
const W3PX = 45;
const DEBUG3D = typeof location !== "undefined" && /debug/.test(location.search || "");

function startW3() {
    if (!window.THREE) return null;
    const stage = $("gl");
    if (!stage) return null;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (e) {
        return null;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 400);
    let orthoH = 8.5;

    /* Ánh sáng phẳng, tương phản thấp — tranh minh hoạ pastel. */
    scene.add(new THREE.HemisphereLight(0xf8fbff, 0xffe8c8, .75));
    const sun = new THREE.DirectionalLight(0xfff4d9, .28);
    sun.position.set(-10, 20, 10);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xd6ecff, .14);
    rim.position.set(14, 8, -16);
    scene.add(rim);

    const props = new THREE.Group(); scene.add(props);
    const marks = new THREE.Group(); scene.add(marks);
    const kids = new THREE.Group(); scene.add(kids);
    const flowerG = new THREE.Group(); scene.add(flowerG);

    const boxG = new THREE.BoxGeometry(1, 1, 1);
    const sphG = new THREE.SphereGeometry(1, 12, 8);
    const cylG = new THREE.CylinderGeometry(1, 1, 1, 10);
    const coneG = new THREE.ConeGeometry(1, 1, 4);
    const shared = [boxG, sphG, cylG, coneG];
    const matCache = {};
    const matOf = (hex) => matCache[hex] || (matCache[hex] = new THREE.MeshToonMaterial({ color: hex }));
    const hexOf = (css) => parseInt(String(css || "").replace("#", ""), 16) || 0xff9f43;
    const traffic = [];

    let WW = D.out[0], WH = D.out[1];
    const xOf = (x) => (x - WW / 2) / W3PX;
    const zOf = (y) => (y - WH / 2) / W3PX;
    const uX = (x, S) => (x / WW) * S;
    const uY = (y, S) => (1 - y / WH) * S;

    function cube(w, h, d, hex, x, y, z, par) {
        const m = new THREE.Mesh(boxG, matOf(hex));
        m.scale.set(w, h, d); m.position.set(x, y, z);
        (par || props).add(m); return m;
    }
    function ball(r, hex, x, y, z, par) {
        const m = new THREE.Mesh(sphG, matOf(hex));
        m.scale.setScalar(r); m.position.set(x, y, z);
        (par || props).add(m); return m;
    }
    function tex(w, h, paint) {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        paint(c.getContext("2d"), w, h);
        return new THREE.CanvasTexture(c);
    }
    function rrect(cx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        cx.beginPath();
        if (cx.roundRect) { cx.roundRect(x, y, w, h, rad); return; }
        cx.moveTo(x + rad, y);
        cx.arcTo(x + w, y, x + w, y + h, rad);
        cx.arcTo(x + w, y + h, x, y + h, rad);
        cx.arcTo(x, y + h, x, y, rad);
        cx.arcTo(x, y, x + w, y, rad);
        cx.closePath();
    }
    function nameTag(text) {
        const W2 = 512, H2 = 96;
        const t = tex(W2, H2, (cx) => {
            let fs = 40;
            const font = (s) => "800 " + s + "px 'Quicksand', system-ui, sans-serif";
            cx.font = font(fs);
            let tw = cx.measureText(text).width;
            const maxW = W2 - 64;
            if (tw > maxW) {
                fs = Math.max(15, Math.floor(fs * maxW / tw));
                cx.font = font(fs);
                tw = cx.measureText(text).width;
            }
            const padX = Math.max(18, fs * .6);
            const bw = Math.min(W2 - 8, tw + padX * 2), bh = Math.max(40, fs * 1.75);
            cx.shadowColor = "rgba(0,0,0,.35)";
            cx.shadowBlur = 10; cx.shadowOffsetY = 3;
            rrect(cx, (W2 - bw) / 2, (H2 - bh) / 2, bw, bh, bh / 2);
            cx.fillStyle = "rgba(30,44,74,.9)"; cx.fill();
            cx.shadowColor = "transparent"; cx.shadowBlur = 0; cx.shadowOffsetY = 0;
            cx.lineWidth = 3.5; cx.strokeStyle = "rgba(255,255,255,.7)"; cx.stroke();
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillStyle = "#ffffff"; cx.fillText(text, W2 / 2, H2 / 2 + 1);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(.30 * (W2 / H2), .30, 1);
        return sp;
    }
    function sign(text, hex, fontSize, w, h, size) {
        const t = tex(w, h, (cx) => {
            let fs = fontSize;
            cx.font = "bold " + fs + "px system-ui";
            const tw = cx.measureText(text).width;
            if (tw > w - 20) {
                fs = Math.max(15, Math.floor(fs * (w - 20) / tw));
                cx.font = "bold " + fs + "px system-ui";
            }
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.shadowColor = "rgba(0,0,0,.3)"; cx.shadowBlur = 6; cx.shadowOffsetY = 2;
            cx.lineWidth = Math.max(4, Math.round(fs / 6.5)); cx.strokeStyle = "rgba(20,30,60,.65)";
            cx.strokeText(text, w / 2, h / 2);
            cx.shadowColor = "transparent"; cx.shadowBlur = 0; cx.shadowOffsetY = 0;
            cx.fillStyle = hex; cx.fillText(text, w / 2, h / 2);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(size * (w / h), size, 1);
        return sp;
    }
    function emojiSprite(text, size) {
        const t = tex(128, 128, (cx) => {
            cx.font = "96px serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillText(text, 64, 70);
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
        sp.scale.set(size, size, 1);
        return sp;
    }
    function ground(paint, S) {
        S = S || 1024;
        const t = tex(S, S, (cx) => paint(cx, S));
        const pg = new THREE.PlaneGeometry(WW / W3PX, WH / W3PX);
        const m = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: t }));
        m.rotation.x = -Math.PI / 2;
        props.add(m);
        return m;
    }
    function wrect(cx, x, y, w, h, hex, S) {
        cx.fillStyle = hex;
        cx.fillRect(uX(x, S), uY(y + h, S), w / WW * S, h / WH * S);
    }
    function openField(centerHex, edgeHex) {
        const t = tex(256, 256, (cx, w, h) => {
            const gr = cx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
            gr.addColorStop(0, centerHex); gr.addColorStop(.58, centerHex); gr.addColorStop(1, edgeHex);
            cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 190),
            new THREE.MeshBasicMaterial({ map: t }));
        m.rotation.x = -Math.PI / 2; m.position.y = -.12; props.add(m);
    }
    function clearGroup(gr) {
        gr.traverse((o) => {
            if (o.isInstancedMesh) o.dispose();
            const m = o.material;
            if (m) {
                if (m.map) m.map.dispose();
                if (m.isSpriteMaterial || m.isMeshBasicMaterial || m.map) m.dispose();
            }
            if (o.geometry && shared.indexOf(o.geometry) < 0) o.geometry.dispose();
        });
        gr.clear();
    }

    /* ══════ CÂY ══════ */
    function buildTrees() {
        const greens = [], pinks = [];
        trees.forEach((t, i) => (i % 6 === 3 ? pinks : greens).push(t));
        const addSet = (arr, cA, cB) => {
            if (!arr.length) return;
            const trunk = new THREE.InstancedMesh(cylG, matOf(0xa97b52), arr.length);
            const leafA = new THREE.InstancedMesh(sphG, matOf(cA), arr.length);
            const leafB = new THREE.InstancedMesh(sphG, matOf(cB), arr.length);
            const m = new THREE.Matrix4();
            arr.forEach((t, i) => {
                const x = xOf(t[0]), z = zOf(t[1]), s = t[2];
                m.makeScale(.17 * s, 1.28 * s, .17 * s).setPosition(x, .64 * s, z); trunk.setMatrixAt(i, m);
                m.makeScale(1.02 * s, .9 * s, 1.02 * s).setPosition(x, 1.66 * s, z); leafA.setMatrixAt(i, m);
                m.makeScale(.64 * s, .58 * s, .64 * s).setPosition(x - .17 * s, 2.2 * s, z + .06 * s); leafB.setMatrixAt(i, m);
            });
            trunk.instanceMatrix.needsUpdate = true;
            leafA.instanceMatrix.needsUpdate = true;
            leafB.instanceMatrix.needsUpdate = true;
            props.add(trunk, leafA, leafB);
        };
        addSet(greens, 0x7ed687, 0xabe89f);
        addSet(pinks, 0xffbdd6, 0xffdcea);
    }

    /* ══════ BẦU TRỜI 2D ══════ */
    function buildSky() {
        const skyTex = tex(1024, 1024, (cx, w, h) => {
            const gr = cx.createLinearGradient(0, 0, 0, h);
            gr.addColorStop(0, "#7dcbee");
            gr.addColorStop(.45, "#b3e2ff");
            gr.addColorStop(.75, "#dbf1ff");
            gr.addColorStop(1, "#f0faff");
            cx.fillStyle = gr; cx.fillRect(0, 0, w, h);
            const puff = (x, y, s, alpha) => {
                cx.fillStyle = "rgba(255,255,255," + alpha + ")";
                [[0, 0, 1], [.7, .1, .85], [-.7, .12, .8], [.3, -.35, .7], [-.35, -.3, .75]]
                    .forEach(([ox, oy, r]) => {
                        cx.beginPath();
                        cx.arc(x + ox * s, y + oy * s, s * r * .5, 0, 7);
                        cx.fill();
                    });
            };
            puff(180, 210, 110, .78);
            puff(820, 170, 130, .72);
            puff(520, 300, 90, .55);
            const sunR = cx.createRadialGradient(870, 120, 5, 870, 120, 160);
            sunR.addColorStop(0, "rgba(255,251,220,.85)");
            sunR.addColorStop(.5, "rgba(255,243,190,.35)");
            sunR.addColorStop(1, "rgba(255,239,170,0)");
            cx.fillStyle = sunR; cx.fillRect(0, 0, w, h);
        });
        scene.background = skyTex;
    }

    /* ══════ THÀNH PHỐ ══════ */
    function makeCar(hex, bus) {
        const car = new THREE.Group();
        const L = bus ? 4.8 : 2.7, W = bus ? 1.9 : 1.32, H = bus ? 1.35 : .55;
        cube(L, H, W, hex, 0, H / 2 + .28, 0, car);
        if (bus) {
            cube(L * .92, .92, W * .94, 0xfffdf6, 0, H + .72, 0, car);
            cube(L * .88, .38, W * .96, 0x9fd8ff, 0, H + .74, 0, car);
        } else {
            cube(L * .56, .5, W * .92, 0xfffdf6, -.18, H + .36, 0, car);
            cube(L * .48, .34, W * .94, 0x9fd8ff, -.18, H + .38, 0, car);
        }
        [[-L * .31, -W * .47], [L * .31, -W * .47], [-L * .31, W * .47], [L * .31, W * .47]].forEach(([dx, dz]) => {
            const wh = new THREE.Mesh(cylG, matOf(0x333a4a));
            wh.rotation.x = Math.PI / 2;
            wh.scale.set(.16, .1, .16);
            wh.position.set(dx, .17, dz);
            car.add(wh);
        });
        ball(.06, 0xfff6b0, L * .48, .42, -W * .32, car);
        ball(.06, 0xfff6b0, L * .48, .42, W * .32, car);
        ball(.055, 0xff6b6b, -L * .48, .42, -W * .32, car);
        ball(.055, 0xff6b6b, -L * .48, .42, W * .32, car);
        return car;
    }

    function buildCity() {
        traffic.length = 0;
        const outer = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), matOf(0x8bcf72));
        outer.rotation.x = -Math.PI / 2; outer.position.y = -.07; props.add(outer);

        const slab = (w, d, x, z, hex, y) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matOf(hex));
            m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); props.add(m);
        };
        const roadX = (z) => { slab(262, 16, 0, z, 0xdfe6ee, -.045); slab(252, 10, 0, z, 0x7d8793, -.028); };
        const roadZ = (x) => { slab(16, 262, x, 0, 0xdfe6ee, -.045); slab(10, 252, x, 0, 0x7d8793, -.028); };
        roadX(-34); roadX(40); roadZ(-50); roadZ(50);

        for (let x = -118; x <= 118; x += 14) {
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, -34);
            cube(4.6, .02, .26, 0xf7f3e2, x, -.012, 40);
        }
        for (let z = -118; z <= 118; z += 14) {
            cube(.26, .02, 4.6, 0xf7f3e2, -50, -.012, z);
            cube(.26, .02, 4.6, 0xf7f3e2, 50, -.012, z);
        }

        const cityTex = tex(256, 512, (cx, w, h) => {
            cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, w, h);
            for (let r = 0; r < 12; r++) {
                for (let c = 0; c < 6; c++) {
                    cx.fillStyle = (r * 7 + c) % 13 === 0 ? "#c4e5f7" : "#e6f0f6";
                    cx.fillRect(12 + c * 40, 14 + r * 40, 26, 22);
                    cx.fillStyle = "rgba(255,255,255,.75)";
                    cx.fillRect(14 + c * 40, 16 + r * 40, 9, 6);
                }
                cx.fillStyle = "rgba(200,216,228,.18)";
                cx.fillRect(0, 39 + r * 40, w, 3);
            }
        });
        const tints = [0xffeedd, 0xe3efff, 0xe5f5dd, 0xffe8ee, 0xefe6ff, 0xfff6d6];
        const plan = [];
        for (let i = 0; i < 12; i++)
            plan.push({ x: -92 + i * 16.5, z: -74 - (i % 3) * 9, w: 10 + (i % 3) * 2, d: 10 + ((i + 1) % 3) * 2, h: 14 + ((i * 37) % 19) });
        for (let i = 0; i < 5; i++) {
            plan.push({ x: -72 - (i % 2) * 8, z: -30 + i * 20, w: 10, d: 11, h: 10 + ((i * 7) % 12), rot: (i % 2) * .12 });
            plan.push({ x: 72 + (i % 2) * 8, z: -30 + i * 20, w: 10, d: 11, h: 10 + ((i * 5) % 12), rot: -(i % 2) * .12 });
        }
        for (let i = 0; i < 6; i++)
            plan.push({ x: -68 + i * 27, z: 72 + (i % 2) * 8, w: 13, d: 11, h: 9 + ((i * 9) % 10) });

        tints.forEach((tint, ti) => {
            const arr = plan.filter((b, i) => i % tints.length === ti);
            if (!arr.length) return;
            const im = new THREE.InstancedMesh(boxG, new THREE.MeshToonMaterial({ map: cityTex, color: tint }), arr.length);
            const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0),
                pos = new THREE.Vector3(), scl = new THREE.Vector3();
            arr.forEach((b, i) => {
                q.setFromAxisAngle(up, b.rot || 0);
                pos.set(b.x, b.h / 2, b.z); scl.set(b.w, b.h, b.d);
                mtx.compose(pos, q, scl); im.setMatrixAt(i, mtx);
            });
            im.instanceMatrix.needsUpdate = true;
            props.add(im);
        });

        plan.forEach((b, i) => {
            if (i % 4) return;
            cube(b.w * .26, 1.1, b.d * .26, 0xe9eef5, b.x - b.w * .18, b.h + .55, b.z + b.d * .12, props);
            const ant = new THREE.Mesh(cylG, matOf(0xc7d2de));
            ant.scale.set(.06, 2.4, .06); ant.position.set(b.x + b.w * .24, b.h + 1.2, b.z - b.d * .18); props.add(ant);
        });

        const bgTree = (x, z, s, pink) => {
            const t = new THREE.Mesh(cylG, matOf(0xa97b52));
            t.scale.set(.14 * s, 1.3 * s, .14 * s); t.position.set(x, .65 * s, z); props.add(t);
            const a = new THREE.Mesh(sphG, matOf(pink ? 0xffbdd6 : 0x8ad990));
            a.scale.set(.95 * s, .82 * s, .95 * s); a.position.set(x, 1.72 * s, z); props.add(a);
            const b2 = new THREE.Mesh(sphG, matOf(pink ? 0xffd9e7 : 0xb2ebb0));
            b2.scale.setScalar(.58 * s); b2.position.set(x - .18 * s, 2.18 * s, z + .05 * s); props.add(b2);
        };
        for (let i = 0; i < 8; i++) {
            const x = -104 + i * 29;
            bgTree(x, -26.5, .9 + (i % 3) * .18, i === 2 || i === 6);
            if (Math.abs(x) > 20) bgTree(x + 12, 31.5, .82 + (i % 2) * .2, i === 4);
        }
        for (let x = -98; x <= 98; x += 24) {
            const post = new THREE.Mesh(cylG, matOf(0xbfc9d6));
            post.scale.set(.07, 3.3, .07); post.position.set(x, 1.65, -27.6); props.add(post);
            ball(.16, 0xfff0a8, x, 3.32, -27.6);
        }

        const carCols = [0xff8a65, 0x64b5f6, 0xffd54f, 0x81c784, 0xba68c8, 0xf06292, 0x4dd0e1];
        const addLane = (axis, fixed, dir, n, busAt) => {
            for (let i = 0; i < n; i++) {
                const bus = i === busAt;
                const car = makeCar(carCols[(i * 3 + (fixed > 0 ? 2 : 0)) % carCols.length], bus);
                const start = -80 + (160 / n) * i;
                if (axis === "x") {
                    car.position.set(start, 0, fixed);
                    car.rotation.y = dir > 0 ? 0 : Math.PI;
                } else {
                    car.position.set(fixed, 0, start);
                    car.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
                }
                props.add(car);
                traffic.push({ car, axis, dir, speed: bus ? 6.2 : 8 + (i % 3) * 1.6, pos: start, min: -80, max: 80 });
            }
        };
        addLane("x", -31.5, 1, 3, -1);
        addLane("x", -36.5, -1, 3, 1);
        addLane("x", 37.5, 1, 2, -1);
        addLane("x", 42.5, -1, 2, -1);
        addLane("z", -52.5, 1, 1, -1);
        addLane("z", -47.5, -1, 1, -1);
        addLane("z", 52.5, -1, 1, -1);
        addLane("z", 47.5, 1, 1, -1);

        const carDropL = makeCar(0xff8a65, false);
        carDropL.position.set(-5.6, 0, -9.9); props.add(carDropL);
        const carDropR = makeCar(0x64b5f6, false);
        carDropR.position.set(5.6, 0, -9.9); props.add(carDropR);

        const hw2 = WW / W3PX / 2, hd2 = WH / W3PX / 2;
        cube(WW / W3PX, .85, .55, 0x7ecb74, 0, .42, hd2 - .3, props);
        cube(.55, .85, WH / W3PX, 0x7ecb74, -hw2 + .3, .42, 0, props);
        cube(.55, .85, WH / W3PX, 0x7ecb74, hw2 - .3, .42, 0, props);
    }

    /* ══════ SÂN TRƯỜNG ══════ */
    function buildOut() {
        scene.fog = new THREE.Fog(0xe6f5ff, 90, 260);
        buildSky();
        buildCity();

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#b8eca0"); gr.addColorStop(.55, "#9ada81"); gr.addColorStop(1, "#82cc70");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.globalAlpha = .4;
            [[280, 340, 150], [980, 1520, 190], [2380, 360, 170], [2960, 1240, 160], [2050, 1650, 190], [600, 1750, 150]].forEach(([x, y, r]) => {
                cx.fillStyle = "#d2f2b4";
                cx.beginPath(); cx.arc(uX(x, S), uY(y, S), r / WW * S, 0, 7); cx.fill();
            });
            cx.globalAlpha = 1;

            tufts.forEach(([x, y, r]) => {
                cx.fillStyle = r > .5 ? "#94d97c" : "#cff2b1";
                cx.beginPath();
                cx.moveTo(uX(x, S), uY(y, S));
                cx.lineTo(uX(x - 3, S), uY(y - 9, S));
                cx.lineTo(uX(x + 1, S), uY(y - 4, S));
                cx.lineTo(uX(x + 4, S), uY(y - 10, S));
                cx.lineTo(uX(x + 5, S), uY(y, S));
                cx.closePath(); cx.fill();
            });

            const px = 520, py = 560;
            cx.fillStyle = "#e6d7ae";
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 190 / WW * S, 110 / WH * S, 0, 0, 7); cx.fill();
            const wg = cx.createRadialGradient(uX(px, S), uY(py, S), 4, uX(px, S), uY(py, S), 175 / WW * S);
            wg.addColorStop(0, "#b4efff"); wg.addColorStop(1, "#6ecaf2");
            cx.fillStyle = wg;
            cx.beginPath(); cx.ellipse(uX(px, S), uY(py, S), 172 / WW * S, 95 / WH * S, 0, 0, 7); cx.fill();
            cx.fillStyle = "rgba(255,255,255,.5)";
            cx.beginPath(); cx.ellipse(uX(px - 60, S), uY(py - 20, S), 46 / WW * S, 12 / WH * S, 0, 0, 7); cx.fill();
            [[-90, 18], [40, 40], [90, -14], [-30, -40]].forEach(([dx, dy]) => {
                cx.fillStyle = "#98e594";
                cx.beginPath(); cx.arc(uX(px + dx, S), uY(py + dy, S), 11 / WW * S, 0, 7); cx.fill();
            });

            const path = (x, y, w, h) => {
                wrect(cx, x - 7, y - 7, w + 14, h + 14, "#d6bb8a", S);
                wrect(cx, x, y, w, h, "#f3e2bb", S);
            };
            path(0, 936, WW, 148);
            path(1516, 0, 148, WH);
            for (let x = 16; x < WW; x += 96) wrect(cx, x, 962, 44, 6, "rgba(255,255,255,.7)", S);
            wrect(cx, 0, 936, WW, 4, "rgba(255,255,255,.65)", S);
            wrect(cx, 0, 1080, WW, 4, "rgba(255,255,255,.65)", S);

            [[1450, 610], [1750, 610]].forEach(([bx, by]) => {
                wrect(cx, bx - 28, by, 56, 300, "rgba(255,225,238,.9)", S);
                wrect(cx, bx - 22, by + 6, 44, 288, "#b1e696", S);
                for (let k = 0; k < 9; k++) {
                    cx.fillStyle = ["#ffd23f", "#ff9fbf", "#ffffff", "#bda0ff"][k % 4];
                    cx.beginPath();
                    cx.arc(uX(bx - 10 + (k % 3) * 10, S), uY(by + 24 + k * 30, S), 4.5 / WW * S + 1, 0, 7);
                    cx.fill();
                }
            });

            wrect(cx, 1380, 430, 440, 140, "#e9d9b7", S);
            cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = 3;
            for (let x = 1380; x <= 1820; x += 55) {
                cx.beginPath();
                cx.moveTo(uX(x, S), uY(430, S)); cx.lineTo(uX(x, S), uY(570, S)); cx.stroke();
            }
            for (let y = 430; y <= 570; y += 46) {
                cx.beginPath();
                cx.moveTo(uX(1380, S), uY(y, S)); cx.lineTo(uX(1820, S), uY(y, S)); cx.stroke();
            }

            wrect(cx, 1150, 490, 900, 120, "#ded7c7", S);
            wrect(cx, 1150, 490, 900, 5, "rgba(255,255,255,.6)", S);
            wrect(cx, 1150, 605, 900, 5, "rgba(255,255,255,.6)", S);

            flw.forEach(f => {
                cx.fillStyle = f[2];
                cx.beginPath(); cx.arc(uX(f[0], S), uY(f[1], S), 2.1, 0, 7); cx.fill();
            });
        }, 2048);

        const hi = 5.2, dTop = 120, dBot = 430;
        const deep = (dBot - dTop) / W3PX;
        const zc = zOf((dTop + dBot) / 2), zS = zOf(dBot);
        const CREAM = 0xfff0d4, TRIM = 0xfffdf5, GLASS = 0xb8e5ff, ROOF = 0xffa892;

        const wing = (x0, x1) => {
            const w = (x1 - x0) / W3PX, x = xOf((x0 + x1) / 2);
            cube(w, hi, deep, CREAM, x, hi / 2, zc);
            cube(w + .08, .55, deep + .08, 0xf3d9ae, x, .28, zc);
            cube(w + .7, .42, deep + .7, TRIM, x, hi + .21, zc);
            cube(w + .92, .3, deep + .92, ROOF, x, hi + .57, zc);
            cube(w + .12, .16, deep + .12, 0xffe0b4, x, 2.7, zc);
            const cols = Math.max(2, Math.floor(w / 1.55)), gap = w / cols;
            for (let i = 0; i < cols; i++) {
                const wx = x - w / 2 + gap * (i + .5);
                [1.45, 3.55].forEach((wy) => {
                    cube(1.02, 1.12, .12, TRIM, wx, wy, zS + .04);
                    cube(.8, .9, .07, GLASS, wx, wy, zS + .11);
                    cube(.3, .1, .03, 0xffffff, wx - .16, wy + .27, zS + .15);
                });
                cube(1.04, .18, .26, 0xffb6a4, wx, 1.0, zS + .16);
                cube(.9, .1, .18, 0x96dc82, wx, 1.11, zS + .16);
            }
        };
        wing(1120, 1500); wing(1700, 2080);
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(1112), (hi + .9) / 2, zc);
        cube(1.2, hi + .9, deep + 1.4, 0xf7e4c0, xOf(2088), (hi + .9) / 2, zc);

        const tw = (1700 - 1500) / W3PX, tx = xOf(1600);
        cube(tw + .32, 5.9, deep + .16, 0xffb8a4, tx, 2.95, zc);
        cube(tw + .5, .26, deep + .34, TRIM, tx, 6.04, zc);
        cube(tw + .7, .3, deep + .5, ROOF, tx, 6.24, zc);
        const towerRoof = new THREE.Mesh(coneG, matOf(0xff9d88));
        towerRoof.rotation.y = Math.PI / 4;
        const rad = Math.hypot(tw + .7, deep + .5) / 1.28;
        towerRoof.scale.set(rad, 1.5, rad);
        towerRoof.position.set(tx, 7.0, zc); props.add(towerRoof);
        ball(.16, 0xffd23f, tx, 7.8, zc);

        const face = new THREE.Mesh(cylG, matOf(0x2f5f9e));
        face.rotation.x = Math.PI / 2; face.scale.set(.98, .18, .98);
        face.position.set(tx, 4.85, zS + .36); props.add(face);
        const faceIn = new THREE.Mesh(cylG, matOf(0xfffdf4));
        faceIn.rotation.x = Math.PI / 2; faceIn.scale.set(.82, .2, .82);
        faceIn.position.set(tx, 4.85, zS + .44); props.add(faceIn);
        const handH = cube(.08, .4, .05, 0x2f5f9e, tx - .1, 4.97, zS + .56); handH.rotation.z = -.9;
        const handM = cube(.06, .54, .05, 0x2f5f9e, tx + .13, 4.92, zS + .56); handM.rotation.z = .95;
        ball(.07, 0x2f5f9e, tx, 4.85, zS + .58);
        [[0, .66], [.66, 0], [0, -.66], [-.66, 0]].forEach(([ox, oy]) =>
            cube(.05, .1, .04, 0x9db7d8, tx + ox, 4.85 + oy, zS + .58));

        cube(5.2, .8, .18, 0xfff7df, tx, 3.85, zS + .2);
        cube(5.4, .1, .22, 0xffd9c2, tx, 4.29, zS + .21);
        const banner = sign("TRƯỜNG TIỂU HỌC VUI VẺ", "#ff9a3c", 62, 640, 112, .86);
        banner.position.set(tx, 3.86, zS + .32); banner.userData.y = 3.86; marks.add(banner);

        cube(3.0, 3.0, .16, TRIM, tx, 1.5, zS + .08);
        cube(2.56, 2.72, .1, 0x9fd8f8, tx, 1.36, zS + .16);
        cube(.1, 2.72, .14, 0xffffff, tx, 1.36, zS + .18);
        ball(.07, 0xffd23f, tx - .28, 1.25, zS + .24);
        ball(.07, 0xffd23f, tx + .28, 1.25, zS + .24);
        cube(4.6, .18, .5, 0xfdf2d9, tx, .09, zS + 2.0);
        cube(4.1, .36, .5, 0xf8e9ca, tx, .18, zS + 1.55);
        cube(3.6, .54, .5, 0xf1dfbd, tx, .27, zS + 1.1);

        const gz = zOf(505), gxL = xOf(1508), gxR = xOf(1692);
        [gxL, gxR].forEach((px) => {
            cube(.42, 3.2, .42, 0xfff6e4, px, 1.6, gz);
            cube(.62, .28, .62, 0xffc5ae, px, 3.2, gz);
            ball(.2, 0xffe066, px, 3.5, gz);
        });
        cube(4.7, .4, .44, 0xffdcc6, xOf(1600), 3.0, gz);
        cube(4.2, .82, .2, 0xfff8e2, xOf(1600), 3.55, gz + .02);
        for (let i = 0; i < 9; i++) {
            const f = cube(.26, .34, .06, [0xff9fbf, 0xffd23f, 0x82ccf5, 0xa3e585, 0xcdaaff][i % 5],
                xOf(1600) - 1.85 + i * .46, 2.62, gz + .06);
            f.rotation.z = Math.PI / 4;
        }
        const glow = new THREE.Mesh(
            new THREE.CircleGeometry(1.55, 28),
            new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .38, depthWrite: false })
        );
        glow.rotation.x = -Math.PI / 2; glow.position.set(xOf(1600), .03, zOf(520));
        props.add(glow);
        [[1385, 500], [1815, 500]].forEach(([hx, hy]) =>
            cube(1.1, .78, 3.6, 0x90dd85, xOf(hx), .39, zOf(hy)));

        const fx = xOf(1930), fz = zOf(800);
        const pole = new THREE.Mesh(cylG, matOf(0xe8eef7));
        pole.scale.set(.07, 5.6, .07); pole.position.set(fx, 2.8, fz); props.add(pole);
        cube(1.9, 1.2, .05, 0xef5350, fx + .95, 4.75, fz);
        const flagStar = emojiSprite("⭐", .5);
        flagStar.position.set(fx + .95, 4.78, fz + .06); props.add(flagStar);
        ball(.12, 0xffd23f, fx, 5.66, fz);

        buildTrees();

        const fwx = xOf(2780), fwz = zOf(760);
        const basin = new THREE.Mesh(cylG, matOf(0x9bcdec));
        basin.scale.set(1.9, .5, 1.9); basin.position.set(fwx, .25, fwz); props.add(basin);
        const water = new THREE.Mesh(cylG, matOf(0xa0e5ff));
        water.scale.set(1.58, .4, 1.58); water.position.set(fwx, .44, fwz); props.add(water);
        const mid = new THREE.Mesh(cylG, matOf(0xc6deef));
        mid.scale.set(.5, .9, .5); mid.position.set(fwx, .9, fwz); props.add(mid);
        ball(.2, 0xffffff, fwx, 1.62, fwz);

        [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {
            cube(1.6, .16, .5, 0xe8eef7, xOf(bx), .5, zOf(by));
            cube(.18, .45, .18, 0xa8cbd9, xOf(bx) - .62, .22, zOf(by));
            cube(.18, .45, .18, 0xa8cbd9, xOf(bx) + .62, .22, zOf(by));
        });
        [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {
            const post = new THREE.Mesh(cylG, matOf(0xc2cfe2));
            post.scale.set(.07, 3, .07); post.position.set(xOf(lx), 1.5, zOf(ly)); props.add(post);
            ball(.17, 0xfff1a8, xOf(lx), 3.05, zOf(ly));
        });

        P.forEach((p) => {
            const lock = p.lv && S.lv < p.lv;
            const cx0 = xOf(p.x + p.w / 2);
            if (p.b) {
                const w = p.w / W3PX, bodyTop = p.y + 55, bodyH = p.h - 65;
                const d = bodyH / W3PX, zc2 = zOf(bodyTop + bodyH / 2);
                cube(w, bodyH / W3PX, d, hexOf(p.c), cx0, bodyH / W3PX / 2, zc2);
                cube(w + .18, .22, d + .18, 0xfffdf5, cx0, bodyH / W3PX - .35, zc2);
                const roof = new THREE.Mesh(coneG, matOf(hexOf(p.r || p.c)));
                roof.rotation.y = Math.PI / 4;
                const hr = Math.hypot(w, d) / 1.3;
                roof.scale.set(hr, 1.7, hr); roof.position.set(cx0, bodyH / W3PX + .8, zc2);
                props.add(roof);
                cube(1.1, 2, .18, 0x9c6b45, cx0, 1, zOf(p.y + p.h - 12));
                if (p.id === "can") {
                    [["🍔", .45, .35], ["🥤", .7, .25]].forEach(([e, ox, oy]) => {
                        const s = emojiSprite(e, .9);
                        s.position.set(xOf(p.x + p.w * ox), bodyH / W3PX + 1.2, zOf(bodyTop + bodyH * oy));
                        props.add(s);
                    });
                } else if (p.id === "shop") {
                    const s = emojiSprite("🛍️", .9);
                    s.position.set(xOf(p.x + p.w / 2), bodyH / W3PX + 1.2, zOf(bodyTop + 40));
                    props.add(s);
                }
            } else {
                const w = p.w / W3PX, d = p.h / W3PX, zc2 = zOf(p.y + p.h / 2);
                cube(w, .14, d, lock ? 0x8fa0a0 : hexOf(p.c), cx0, .07, zc2);
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y));
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y + p.h));
                cube(.12, .5, d, 0xffffff, xOf(p.x), .25, zc2);
                cube(.12, .5, d, 0xffffff, xOf(p.x + p.w), .25, zc2);
                if (lock) {
                    const lk = sign("🔒 Mở ở cấp " + p.lv, "#ffffff", 40, 512, 96, 1);
                    lk.position.set(cx0, 1.3, zc2); lk.userData.y = 1.3; marks.add(lk);
                } else if (p.id === "garden") {
                    ["🌷", "🌼", "🌻"].forEach((e, i) => {
                        for (let j = 0; j < 6; j++) {
                            const s = emojiSprite(e, .6);
                            s.position.set(xOf(p.x + 50 + j * 70), .5, zOf(p.y + 80 + i * 80));
                            props.add(s);
                        }
                    });
                } else if (p.id === "pet") {
                    const pet = S.pet || defaultPetState();
                    const sp = PET_SPECIES[pet.species] || PET_SPECIES.dog;
                    const s = emojiSprite(sp.icon, 2.1);
                    s.position.set(xOf(p.x + p.w / 2), 1.15, zOf(p.y + 190)); props.add(s);
                    [["🦴", .16, .62], ["🎾", .82, .56], ["🐾", .28, .28]].forEach(([e, ox, oy]) => {
                        const d2 = emojiSprite(e, .9);
                        d2.position.set(xOf(p.x + p.w * ox), .55, zOf(p.y + p.h * oy)); props.add(d2);
                    });
                    const lv = sign(\`\${pet.name} · Lv \${pet.level}\`, "#fff3c4", 40, 512, 96, .75);
                    lv.position.set(xOf(p.x + p.w / 2), 2.6, zOf(p.y + 60)); lv.userData.y = 2.6; marks.add(lv);
                } else if (p.id === "gym") {
                    [["⚽", .18, .55], ["🏀", .55, .3], ["🏃", .78, .7], ["🥇", .3, .8]].forEach(([e, ox, oy]) => {
                        const s = emojiSprite(e, 1.1);
                        s.position.set(xOf(p.x + p.w * ox), .7, zOf(p.y + p.h * oy)); props.add(s);
                    });
                }
            }
        });
    }

    /* ══════ NHÀ ĂN ══════ */
    function buildCanteen() {
        scene.background = new THREE.Color(0xfff2d8);
        scene.fog = null;
        openField("#f6e6c6", "#fff2d8");
        const wallY = 195, hi = 3.4;

        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, 0, 0, S);
            gr.addColorStop(0, "#fdf3dc"); gr.addColorStop(1, "#efd9b4");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            cx.fillStyle = "rgba(214,170,110,.16)";
            for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {
                if ((i + j) % 2) cx.fillRect(uX(i * 60, S), uY(190 + j * 45, S), 60 / WW * S, 45 / WH * S);
            }
            wrect(cx, 0, 0, WW, wallY, "#f7e3c0", S);
            wrect(cx, 0, wallY - 8, WW, 8, "#8b6b4a", S);
        });

        cube(WW / W3PX, hi, wallY / W3PX, 0xf7e3c0, 0, hi / 2, zOf(wallY / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(66), hi / 2, zOf((WH + wallY) / 2));
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(WW - 66), hi / 2, zOf((WH + wallY) / 2));

        [150, 1250].forEach((wx) => {
            const w = 150 / W3PX, x = xOf(wx);
            cube(w + .2, 2.1, .2, 0xffffff, x, 2.1, zOf(wallY) - .02);
            cube(w, 1.7, .3, 0x9fd8ff, x, 2.1, zOf(wallY) - .12);
        });

        const menu = sign("🍔 NHÀ ĂN VUI VẺ 🍜", "#ffd23f", 42, 512, 104, 1.1);
        menu.position.set(xOf(700), 2.9, zOf(wallY) - .2); menu.userData.y = 2.9; marks.add(menu);

        cube(760 / W3PX, .95, 70 / W3PX, 0xd98b4a, xOf(700), .48, zOf(235));
        cube(740 / W3PX, .1, 78 / W3PX, 0xfff4d6, xOf(700), 1.0, zOf(235));
        ["🍱", "🍜", "🥪", "🍎", "🥛", "🍰"].forEach((e, i) => {
            const s = emojiSprite(e, .62);
            s.position.set(xOf(400 + i * 120), 1.22, zOf(235)); props.add(s);
        });

        cube(1.9, 2.3, .7, 0xe3f2fd, xOf(155), 1.15, zOf(300));
        cube(2.2, 2.6, .2, 0xfffdf5, xOf(1240), 1.6, zOf(wallY) - .18);
        const menu2 = sign("THỰC ĐƠN\\n🍜 🍱 🥪 🥛", "#e65100", 34, 512, 200, .85);
        menu2.position.set(xOf(1240), 1.7, zOf(wallY) - .35); menu2.userData.y = 1.7; marks.add(menu2);

        const chef = emojiSprite("👩‍🍳", 1.5);
        chef.position.set(xOf(700), 1.2, zOf(150)); props.add(chef);

        [[360, 430], [760, 430], [1060, 430], [360, 620], [760, 620], [1060, 620]].forEach(([tx0, ty0], i) => {
            const x = xOf(tx0), z = zOf(ty0);
            cube(2.6, .16, 1.5, 0xc98a4b, x, .8, z);
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z - .5);
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z - .5);
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z + .5);
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z + .5);
            cube(.9, .1, .6, 0x90a4ae, x - 1.9, .55, z);
            cube(.9, .1, .6, 0x90a4ae, x + 1.9, .55, z);
            const food = emojiSprite(i % 2 ? "🍱" : "🍜", .55);
            food.position.set(x, 1.05, z); props.add(food);
        });

        [[120, 520], [1290, 520], [120, 700], [1290, 700]].forEach(([px, py]) => {
            const s = emojiSprite("🪴", .85);
            s.position.set(xOf(px), .55, zOf(py)); props.add(s);
        });

        cube(220 / W3PX, 2.4, .25, 0x9fd8ff, xOf(700), 1.2, zOf(WH - 8));
        const outSign = sign("🚪 Ra sân trường", "#fff3c4", 34, 512, 92, .8);
        outSign.position.set(xOf(700), 1.8, zOf(WH - 30)); outSign.userData.y = 1.8; marks.add(outSign);
    }

    /* ══════ HÀNH LANG ══════ */
    function buildHall(level) {
        /* ═══ SẢNH THÔNG TẦNG KIỂU TRƯỜNG THẬT (Nguyên chốt 07/12 đợt 3, theo
           ảnh mẫu trường học): sảnh 3400×1100 — giữa là khoảng sân trong
           rộng, HAI DÃY PHÒNG ở cả hai phía: dãy BẮC (4 lớp KS tầng 1 + thư
           viện và Lớp 2A/1B tầng 2) và dãy NAM (Âm nhạc, Tin học, Mỹ thuật,
           Phòng Giáo viên tầng 1 + Lớp 3A/3B tầng 2); BAN CÔNG tầng 2 chạy
           dọc CẢ HAI dãy nhìn xuống sảnh; BỐN CẦU THANG ở hai đầu × hai
           dãy; CỔNG CHÍNH ở giữa mặt nam + cửa tây ra sân; vườn hoa dài
           giữa sảnh. Camera bám theo bé + kéo ngang xoay, kéo dọc nghiêng
           (trực diện tầng dưới / từ trên cao) ở frame(). ═══ */
        scene.background = new THREE.Color(0xf3e9d2);
        scene.fog = null;
        openField("#e9dfc9", "#f3e9d2");
        const yWall = 195, yWallS = WH - 195, F2 = 2.34, TOP = 5.5, BALC = 330, BALCS = WH - 330;

        // Sàn sảnh: gạch bóng màu kem + ô điểm xanh xám + dải chân tường hai phía
        ground((cx, S) => {
            const gr = cx.createLinearGradient(0, uY(420, S), 0, uY(170, S));
            gr.addColorStop(0, "#ddd2b8"); gr.addColorStop(1, "#f4ecd9");
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);
            for (let i = 0; i < Math.ceil(WW / 60) + 1; i++) for (let j = 0; j < Math.ceil(WH / 60) + 1; j++) {
                if ((i * 7 + j * 3) % 5 === 0) { cx.fillStyle = "rgba(140,165,210,.35)"; cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 60 / WH * S); }
                cx.fillStyle = "rgba(120,100,70,.10)";
                cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 2);
                cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 2, 60 / WH * S);
            }
            cx.fillStyle = "rgba(255,255,255,.20)"; cx.fillRect(0, uY(300, S), S, 26 / WH * S);
            wrect(cx, 0, 166, WW, 8, "#8b6b4a", S);
            wrect(cx, 0, 210, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, 236, WW, 54, "#fdf6e3", S);
            wrect(cx, 0, 290, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 316, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 290, WW, 54, "#fdf6e3", S);
            wrect(cx, 0, WH - 236, WW, 26, "#d7e6f7", S);
            wrect(cx, 0, WH - 174, WW, 8, "#8b6b4a", S);
            wrect(cx, 1100, 600, 1200, 90, "#e6d9bd", S);
        }, 2048);

        // Khối thân trường phía sau tường bắc + phía sau tường nam + mái viền
        cube(WW / W3PX, TOP, yWall / W3PX, 0xf3e3c2, 0, TOP / 2, zOf(yWall / 2));
        cube(WW / W3PX, .2, yWall / W3PX + .8, 0xd9b98a, 0, TOP + .1, zOf(yWall / 2));
        cube(WW / W3PX, .34, .55, 0xd9b98a, 0, TOP + .3, zOf(yWall) + .1);
        // (Phía nam KHÔNG dựng khối thân trường: camera mặc định ở phía
        // nam — khối đặc cao 5.5 sẽ che hết nội thất, đúng bài học diorama
        // "phía gần để thấp/mở, phía xa mới dựng khối".)

        // ── Tường bắc TẦNG 1: các đoạn tường + cửa thật của 4 lớp (KS) ──
        const doors1 = KS.map(k => ({ x: DX[k] + 25, w: 160, hex: hexOf(RM[k].c), label: RM[k].e + " " + RM[k].n }));
        let cur = 0;
        doors1.forEach((d) => {
            const a = d.x - d.w / 2, b = d.x + d.w / 2;
            if (a > cur) cube((a - cur) / W3PX, F2, .34, 0xf8ecd2, xOf((cur + a) / 2), F2 / 2, zOf(yWall));
            const px = xOf(d.x), pz = zOf(yWall), half = d.w / W3PX / 2;
            cube(.22, F2, .42, d.hex, px - half, F2 / 2, pz);
            cube(.22, F2, .42, d.hex, px + half, F2 / 2, pz);
            cube(d.w / W3PX * .8, .12, .5, d.hex, px, .06, pz + .35);
            const s = sign(d.label, "#fff6d6", 40, 512, 110, .72);
            s.position.set(px, F2 - .42, pz + .42); props.add(s);
            cur = b;
        });
        if (cur < WW) cube((WW - cur) / W3PX, F2, .34, 0xf8ecd2, xOf((cur + WW) / 2), F2 / 2, zOf(yWall));

        // ── Ban công BẮC tầng 2: sàn + cột đỡ + lan can dọc mép nam ──
        const slabW = (3165 - 235) / W3PX, slabCx = xOf(1700);
        cube(slabW, .28, (BALC - yWall) / W3PX, 0xead9b8, slabCx, F2 - .14, zOf((yWall + BALC) / 2));
        cube(slabW, .36, .12, 0xd9b98a, slabCx, F2 - .18, zOf(BALC) + .05);
        [360, 850, 1340, 1830, 2320, 2810].forEach(x => cube(.24, F2, .24, 0xf3e3c2, xOf(x), F2 / 2, zOf(BALC) - .12));
        for (let x = 250; x <= 3150; x += 65) cube(.07, .78, .07, 0x8fb6dd, xOf(x), F2 + .39, zOf(BALC));
        cube(slabW, .09, .13, 0x6ea8d8, slabCx, F2 + .8, zOf(BALC));
        cube(slabW, .06, .09, 0x8fb6dd, slabCx, F2 + .42, zOf(BALC));

        // ── Tường bắc TẦNG 2: cửa thư viện (thật) + Lớp 2A/1B + cửa sổ ──
        cube(WW / W3PX, TOP - F2, .3, 0xf8ecd2, 0, (F2 + TOP) / 2, zOf(yWall));
        function surfaceDoor(x, hex, label) {
            const px = xOf(x), pz = zOf(yWall) + .22;
            cube(3.56, 2.5, .14, 0xffffff, px, F2 + 1.25, pz - .03);
            cube(3.3, 2.36, .16, hex, px, F2 + 1.18, pz);
            cube(.08, 2.36, .18, 0xffffff, px, F2 + 1.18, pz + .01);
            const s = sign(label, "#fff6d6", 40, 512, 110, .8);
            s.position.set(px, F2 + 2.82, pz + .12); props.add(s);
        }
        surfaceDoor(DX.lib + 25, hexOf(RM.lib.c), "📚 Thư viện");
        surfaceDoor(700, 0x74b9ff, "Lớp 2A");
        surfaceDoor(2700, 0x55b36a, "Lớp 1B");
        [250, 1200, 2200, 3100].forEach(x => {
            cube(2.2, 1.7, .14, 0xffffff, xOf(x), F2 + 1.85, zOf(yWall) + .17);
            cube(2.0, 1.5, .18, 0x9fd8ff, xOf(x), F2 + 1.85, zOf(yWall) + .18);
        });

        // ── Ban công NAM tầng 2 (gương của ban công bắc qua tâm sảnh) ──
        cube(slabW, .28, (845 - BALCS) / W3PX, 0xead9b8, slabCx, F2 - .14, zOf((BALCS + 845) / 2));
        cube(slabW, .36, .12, 0xd9b98a, slabCx, F2 - .18, zOf(BALCS) - .05);
        [360, 850, 1340, 1830, 2320, 2810].forEach(x => cube(.24, F2, .24, 0xf3e3c2, xOf(x), F2 / 2, zOf(BALCS) + .12));
        for (let x = 250; x <= 3150; x += 65) cube(.07, .78, .07, 0x8fb6dd, xOf(x), F2 + .39, zOf(BALCS));
        cube(slabW, .09, .13, 0x6ea8d8, slabCx, F2 + .8, zOf(BALCS));
        cube(slabW, .06, .09, 0x8fb6dd, slabCx, F2 + .42, zOf(BALCS));

        // ── Mép nam TẦNG 2: lan can thấp + khung cửa Lớp 3A/3B dựng trên
        // ban công + ô cửa sổ mảnh — KHÔNG tường đặc (sẽ che tầng 1 dãy
        // nam khỏi camera phía nam, xem ghi chú ở khối thân trường). ──
        cube(WW / W3PX, .4, .24, 0xf8ecd2, 0, F2 + .2, zOf(845));
        function balconyDoorS(x, hex, label) {
            const px = xOf(x), pz = zOf(838);
            cube(.2, 2.3, .26, hex, px - 1.85, F2 + 1.15, pz);
            cube(.2, 2.3, .26, hex, px + 1.85, F2 + 1.15, pz);
            cube(3.9, .22, .26, hex, px, F2 + 2.4, pz);
            cube(3.3, 2.3, .12, hex, px, F2 + 1.15, pz);
            const sd = sign(label, "#fff6d6", 40, 512, 110, .8);
            sd.position.set(px, F2 + 2.85, pz - .3); props.add(sd);
        }
        balconyDoorS(900, 0xff9f43, "Lớp 3A");
        balconyDoorS(2500, 0xa55eea, "Lớp 3B");
        [400, 1500, 2000, 3000].forEach(x => {
            cube(1.7, 1.4, .1, 0xffffff, xOf(x), F2 + 1.8, zOf(838));
            cube(1.5, 1.2, .12, 0x9fd8ff, xOf(x), F2 + 1.8, zOf(838) - .01);
        });

        // ── Băng rôn lớn treo ở mặt trước CẢ HAI ban công, giữa sảnh ──
        const bannerTex = tex(1024, 256, (cx, w, h) => {
            cx.fillStyle = "#fff8ea"; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = "#7fb2e5"; cx.lineWidth = 12;
            cx.strokeRect(14, 14, w - 28, h - 28);
            cx.fillStyle = "#ffd166"; cx.font = "44px serif"; cx.textAlign = "center";
            cx.fillText("⭐", 70, 66); cx.fillText("⭐", w - 70, 66);
            cx.fillStyle = "#2f5aa8"; cx.font = "800 84px 'Quicksand', system-ui, sans-serif";
            cx.fillText("🎓 TRƯỜNG TIỂU HỌC", w / 2, 118);
            cx.fillStyle = "#5b7fb8"; cx.font = "italic 600 46px 'Quicksand', system-ui, sans-serif";
            cx.fillText("Học tốt · Rèn luyện tốt · Vươn tới tương lai", w / 2, 196);
        });
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.35),
            new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true }));
        banner.position.set(xOf(1700), F2 + 1.3, zOf(BALC) + .2);
        props.add(banner);
        const banner2 = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.35),
            new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true }));
        banner2.position.set(xOf(1700), F2 + 1.3, zOf(BALCS) - .2);
        banner2.rotation.y = Math.PI;
        props.add(banner2);

        // ── Bảng tin đứng tự do ở phía tây sảnh ──
        const boardTex = tex(512, 288, (cx, w, h) => {
            cx.fillStyle = "#7fb2e5"; cx.fillRect(0, 0, w, h);
            cx.fillStyle = "#fdfdf5"; cx.fillRect(14, 58, w - 28, h - 72);
            cx.fillStyle = "#20507e"; cx.font = "800 40px 'Quicksand', system-ui, sans-serif";
            cx.textAlign = "center"; cx.fillText("📌 BẢNG TIN", w / 2, 44);
            const cols = ["#e17055", "#74b9ff", "#55b36a", "#f59a1e"];
            for (let i = 0; i < 4; i++) {
                const px = 30 + i * 118, py = 78 + (i % 2) * 92;
                cx.fillStyle = "#ffffff"; cx.fillRect(px, py, 100, 78);
                cx.fillStyle = cols[i]; cx.fillRect(px, py, 100, 18);
                cx.fillStyle = "rgba(40,50,70,.45)";
                for (let r2 = 0; r2 < 3; r2++) cx.fillRect(px + 10, py + 30 + r2 * 14, 80, 5);
            }
        });
        const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9),
            new THREE.MeshBasicMaterial({ map: boardTex, transparent: true }));
        board.position.set(xOf(420), 1.25, zOf(500));
        props.add(board);
        cube(.12, 1.2, .12, 0x8b6b4a, xOf(420) - 1.4, .6, zOf(500));
        cube(.12, 1.2, .12, 0x8b6b4a, xOf(420) + 1.4, .6, zOf(500));
        const boardSign = sign("📌 Bảng tin", "#fff6d6", 40, 512, 110, .66);
        boardSign.position.set(xOf(420), 2.5, zOf(500)); props.add(boardSign);

        // ── Vườn hoa dài giữa sảnh (3 bồn nối nhau) + cây + khẩu hiệu ──
        [1150, 1550, 1950].forEach((gx) => {
            const planX = xOf(gx + 175), planZ = zOf(640);
            cube(7.8, .5, 1.25, 0xe3dac6, planX, .25, planZ);
            cube(7.6, .18, 1.05, 0x77b06a, planX, .56, planZ);
        });
        [[1250, "🌷", .62, .95], [1500, "🌼", .62, .95], [1700, "🌳", 1.5, 1.5], [1900, "🌻", .62, .95], [2150, "🌷", .62, .95]].forEach(([x, e, sz, sy]) => {
            const s = emojiSprite(e, sz);
            s.position.set(xOf(x), sy, zOf(640)); props.add(s);
        });
        const motto = sign("💖 Cùng nhau học tập thật tốt!", "#fff6d6", 40, 640, 110, .8);
        motto.position.set(xOf(1700), 1.62, zOf(640) + .1);
        props.add(motto);

        // ── Ghế băng + cây xanh ở cả hai dãy, cả hai tầng ──
        [[480, 800, zOf(yWall) + .32], [2580, 2900, zOf(yWall) + .32],
         [480, 800, zOf(yWallS) - .32], [2580, 2900, zOf(yWallS) - .32]].forEach(([a, b, cz0]) => {
            const w = (b - a) / W3PX, cx0 = xOf((a + b) / 2);
            cube(w, 1.55, .5, 0x8fc7e8, cx0, .78, cz0);
            cube(w + .08, .12, .56, 0xd6ecfb, cx0, 1.6, cz0);
            for (let k = 1; k < 4; k++)
                cube(.05, 1.35, .02, 0xffffff, xOf(a + (b - a) * k / 4), .78, cz0 + (cz0 < 0 ? .26 : -.26));
        });
        [250, 900, 1700, 2500, 3250].forEach(x => {
            const s = emojiSprite("🪴", .8);
            s.position.set(xOf(x), .45, zOf(208)); props.add(s);
        });
        [250, 900, 2600, 3250].forEach(x => {
            const s = emojiSprite("🪴", .8);
            s.position.set(xOf(x), .45, zOf(892)); props.add(s);
        });
        [[600, 222], [2800, 222], [600, 878], [2800, 878]].forEach(([x, y]) => {
            const s = emojiSprite("🪴", .75);
            s.position.set(xOf(x), F2 + .5, zOf(y)); props.add(s);
        });

        // ── Tường đông (liền 2 tầng) + tường tây (chừa cửa ra sân) ──
        cube(.3, TOP, (WH - yWall) / W3PX, 0xe9d9b8, xOf(WW - 6), TOP / 2, zOf((WH + yWall) / 2));
        const wx = xOf(4);
        cube(.34, TOP, (250 - yWall) / W3PX, 0xf8ecd2, wx, TOP / 2, zOf((yWall + 250) / 2));
        cube(.34, TOP, (WH - 350) / W3PX, 0xf8ecd2, wx, TOP / 2, zOf((350 + WH) / 2));
        cube(.34, TOP - 2.4, 100 / W3PX, 0xf8ecd2, wx, (TOP + 2.4) / 2, zOf(300));
        cube(.3, 2.4, 100 / W3PX, 0x9fd8ff, wx + .04, 1.2, zOf(300));

        // ── Mặt NAM tầng 1: tường thấp kiểu diorama + 4 cửa phòng (KSS:
        //    Âm nhạc, Tin học, Mỹ thuật, Giáo viên) + CỔNG CHÍNH ở giữa ──
        const yS = yWallS;
        [[0, 545], [705, 1095], [1255, 1560], [1840, 2195], [2355, 2745], [2905, WW]].forEach(([a, b]) => {
            const wpx = (b - a) / W3PX, cxp = xOf((a + b) / 2);
            cube(wpx, 1.05, .14, 0xf3e3c2, cxp, .52, zOf(yS));
            cube(wpx, .09, .2, 0xd9b98a, cxp, 1.09, zOf(yS));
        });
        function southDoor(cxPx, hex, label) {
            const px = xOf(cxPx), pz = zOf(yS);
            cube(.22, 2.3, .3, hex, px - 1.85, 1.15, pz);
            cube(.22, 2.3, .3, hex, px + 1.85, 1.15, pz);
            cube(3.95, .24, .3, hex, px, 2.42, pz);
            cube(3.3, 1.95, .16, hex, px, .98, pz);
            cube(.07, 1.95, .18, 0xffffff, px, .98, pz + .01);
            const sd = sign(label, "#fff6d6", 40, 512, 110, .72);
            sd.position.set(px, 2.85, pz - .3); sd.rotation.y = Math.PI; props.add(sd);
        }
        KSS.forEach(k => southDoor(DXS[k] + 25, hexOf(RM[k].c), RM[k].e + " " + RM[k].n));
        const ePx = xOf(1700), ePz = zOf(yS);
        cube(.34, 2.9, .4, 0xf8ecd2, ePx - 2.9, 1.45, ePz);
        cube(.34, 2.9, .4, 0xf8ecd2, ePx + 2.9, 1.45, ePz);
        cube(6.1, .34, .42, 0xd9b98a, ePx, 3.05, ePz);
        const eSign = sign("🚪 Cổng chính · Ra sân trường", "#fff3c4", 36, 640, 110, .8);
        eSign.position.set(ePx, 2.5, ePz - .3); eSign.rotation.y = Math.PI; props.add(eSign);
        cube(4.6, .05, 1.5, 0xd96a5a, ePx, .03, zOf(855));
        [1520, 1880].forEach(x => {
            const s2 = emojiSprite("🪴", .85);
            s2.position.set(xOf(x), .5, zOf(880)); props.add(s2);
        });
        cube(WW / W3PX, .16, .1, 0xd9b98a, 0, .08, zOf(yWall) + .06);
        cube(WW / W3PX, .16, .1, 0xd9b98a, 0, .08, zOf(yWallS) - .06);

        // ── BỐN CẦU THANG ở hai đầu × hai dãy. dir=1: dãy BẮC (chân y≈398,
        // đỉnh y≈208); dir=-1: dãy NAM (chân y≈702, đỉnh y≈892) — gương qua
        // tâm sảnh. Khớp logic js/world.js (STAIRS). ──
        function buildStairs(cxPx, railSides, dir) {
            const sx = xOf(cxPx), steps = 10, rise = F2 / steps, runPx = (398 - 208) / steps;
            const zy = (i) => dir > 0 ? 398 - i * runPx - runPx / 2 : 702 + i * runPx + runPx / 2;
            for (let i = 0; i < steps; i++) {
                const topY = (i + 1) * rise;
                cube(3.1, topY, runPx / W3PX + .06, i % 2 ? 0xdcc7a2 : 0xe9dab9,
                    sx, topY / 2, zOf(zy(i)));
                cube(3.14, .07, .1, 0x9db8dd, sx, topY - .035, zOf(dir > 0 ? 398 - i * runPx - 2 : 702 + i * runPx + 2));
            }
            cube(3.1, F2, (208 - 192) / W3PX + .1, 0xe9dab9, sx, F2 / 2, zOf(dir > 0 ? 200 : 900));
            railSides.forEach(side => {
                for (let i = 0; i < steps; i++) {
                    const topY = (i + 1) * rise;
                    if (i % 2 === 0) cube(.09, .8, .09, 0x8fb6dd, sx + side * 1.6, topY + .4, zOf(zy(i)));
                    cube(.11, .11, runPx / W3PX + .1, 0x6ea8d8, sx + side * 1.6, topY + .82, zOf(zy(i)));
                }
                cube(.09, .8, .09, 0x8fb6dd, sx + side * 1.6, F2 + .76, zOf(dir > 0 ? 200 : 900));
            });
            const s = sign("🪜 Cầu thang", "#fff6d6", 40, 512, 120, .68);
            s.position.set(sx, F2 + 1.3, zOf(dir > 0 ? 300 : 800));
            props.add(s);
        }
        buildStairs(165, [-1, 1], 1);   // tây → ban công bắc
        buildStairs(3235, [-1], 1);     // đông → ban công bắc (phía đông là tường)
        buildStairs(165, [-1, 1], -1);  // tây → ban công nam
        buildStairs(3235, [-1], -1);    // đông → ban công nam
    }

    /* ══════ LỚP HỌC ══════ */
    function buildRoom(r) {
        const info = RM[r];
        scene.background = new THREE.Color(0xeef4fb);
        scene.fog = null;
        openField(info.f, "#eef4fb");
        const yTop = 280, xL = 60, xR = 940, hi = 3.4;

        ground((cx, S) => {
            cx.fillStyle = info.f; cx.fillRect(0, 0, S, S);
            cx.fillStyle = "rgba(0,0,0,.06)";
            for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) {
                if ((i + j) % 2) cx.fillRect(uX(i * 50, S), uY((j + 1) * 50, S), 50 / WW * S, 50 / WH * S);
            }
            wrect(cx, 0, 128, WW, 14, "#8b6b4a", S);
        });

        const stageW = (xR - xL) / W3PX, stageZ = zOf(yTop / 2);
        cube(stageW, .34, yTop / W3PX, 0xe6d3ae, xOf((xL + xR) / 2), .17, stageZ);
        cube(stageW, hi, 36 / W3PX, 0xf6efdd, xOf((xL + xR) / 2), hi / 2, zOf(18));

        const bx = xOf(500), bz = zOf(52);
        const boardTex = tex(1024, 320, (cx, w, h) => {
            cx.fillStyle = "#7a5230"; cx.fillRect(0, 0, w, h);
            cx.fillStyle = "#2f5d4a"; cx.fillRect(20, 18, w - 40, h - 36);
            cx.fillStyle = "#fff8e6"; cx.font = "bold 56px system-ui";
            cx.textAlign = "center"; cx.textBaseline = "middle";
            cx.fillText(info.e + "  " + info.b, w / 2, h / 2);
        });
        const pg = new THREE.PlaneGeometry(8, 2.4);
        const board = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: boardTex }));
        board.position.set(bx, 2.1, bz + .1); props.add(board);
        cube(6, 2.8, .2, 0x7a5230, bx, 2.1, bz - .05);
        const clock = ball(.55, 0xffffff, xOf(110), 2.4, zOf(60) + .2);
        clock.scale.set(.55, .55, .2);
        [xOf(50), xOf(950)].forEach(x => { const s = emojiSprite(info.e, 1); s.position.set(x, 1.8, zOf(170)); props.add(s); });
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
        win.position.set(xOf(885), 2.2, zOf(64) + .22); props.add(win);
        cube(2.7, 1.9, .12, 0xffffff, xOf(885), 2.2, zOf(64) + .12);

        cube(1.9, .95, 1.05, 0x9c6b3f, xOf(500), .82, zOf(250));
        const apple = emojiSprite("🍎", .4); apple.position.set(xOf(460), 1.5, zOf(250)); props.add(apple);
        cube(3.5, .3, 1.1, 0x7a4a2a, xOf(500), .15, zOf(577));

        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xL), hi / 2, zOf((WH + yTop) / 2));
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xR), hi / 2, zOf((WH + yTop) / 2));
        cube(stageW, .85, .12, 0xcfe0f5, xOf((xL + xR) / 2), .42, zOf(WH - 6));

        desks.forEach((d) => {
            const x = xOf(d[0] + 45), z = zOf(d[1] + 28);
            cube(2, .12, .85, 0xc68b4e, x, .74, z);
            [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]].forEach(([ox, oz]) =>
                cube(.12, .74, .12, 0x7a5230, x + ox, .37, z + oz));
            cube(.9, .1, .5, 0xffffff, x, .82, z - .1);
            cube(.55, .45, .55, 0xd9b382, x, .22, z + .8);
        });

        if (r === "lib") {
            [70, 810].forEach(bx0 => {
                const x = xOf(bx0 + 60), z = zOf(220);
                cube(2.7, 3.1, .8, 0x9c6b40, x, 1.55, z);
                for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++)
                    cube(.3, .9, .5, [0xe17055, 0xfdcb6e, 0x74b9ff, 0x55b36a, 0xe07aa8, 0x8f7ae0][(i + j) % 6],
                        x - 1.1 + j * .44, 1 + i * 1.2, z + .18);
            });
        }
    }

    /* ══════ biển vùng ══════ */
    function zoneText(z) {
        if (z.id === "school") return "🏫 Vào trường";
        if (z.id === "out") return "🚪 Ra sân trường";
        if (z.id === "can-out") return "🚪 Ra sân trường";
        if (z.id === "can-food") return "🍔 Gọi món";
        if (z.id === "stairs") return "🪜 Lên tầng 2";
        if (z.id === "down") return "🪜 Xuống tầng 1";
        if (z.id === "exit") return "🚪 Ra hành lang";
        if (z.id.slice(0, 2) === "d_") return "🚪 " + RM[z.id.slice(2)].n;
        if (z.id === "teach") return rk === "lib" ? "📖 Đứng đây để đọc truyện" : "📚 Đứng đây để học";
        const p = P.find(x => x.id === z.id);
        return p ? (p.lv && S.lv < p.lv ? "🔒 Mở ở cấp " + p.lv : p.n) : "⭐ " + z.id;
    }
    function buildMarks() {
        ZN().forEach((z) => {
            const gate = z.id === "school";
            const s = gate
                ? sign(zoneText(z), "#fff8e0", 54, 512, 140, .95)
                : sign(zoneText(z), "#fff6d6", 40, 512, 120, .68);
            let y = gate ? 3.55 : 2.02;
            s.position.set(xOf(z.x + z.w / 2), y, zOf(z.y + z.h / 2) + (gate ? .34 : 0));
            if (z.id === "exit") {
                y = 1.55;
                s.position.set(xOf(z.x + 26), y, zOf(z.y + z.h) - .05);
            }
            s.userData.y = y;
            marks.add(s);
        });
    }

    /* ══════ nhân vật ══════ */
    function limb(hex, w, h, d, x, y, z, par) {
        const p = new THREE.Group(); p.position.set(x, y, z); par.add(p);
        const b = new THREE.Mesh(boxG, matOf(hex));
        b.scale.set(w, h, d); b.position.set(0, -h / 2, 0); p.add(b);
        return p;
    }
    function makeKid(cssHex, hat, name) {
        const root = new THREE.Group();
        const body = new THREE.Group(); body.position.y = .6; root.add(body);
        const kid = { root, body, face: 0 };
        kid.legL = limb(0x4a5b8f, .18, .42, .2, -.12, .6, 0, root);
        kid.legR = limb(0x4a5b8f, .18, .42, .2, .12, .6, 0, root);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legL);
        cube(.21, .1, .32, 0xffffff, 0, -.42, -.04, kid.legR);
        cube(.58, .5, .38, cssHex, 0, .2, 0, body);
        cube(.58, .1, .39, 0xffffff, 0, -.03, 0, body);
        kid.armL = limb(cssHex, .15, .4, .16, -.36, .42, 0, body);
        kid.armR = limb(cssHex, .15, .4, .16, .36, .42, 0, body);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armL);
        ball(.085, 0xffe0bd, 0, -.42, 0, kid.armR);
        const head = new THREE.Group(); head.position.y = .78; body.add(head);
        ball(.29, 0xffe2c4, 0, 0, 0, head);
        ball(.295, 0x53382a, 0, .075, .03, head);
        cube(.5, .16, .12, 0x53382a, 0, .19, -.2, head);
        const eL = ball(.062, 0x2a2350, -.105, 0, -.255, head); eL.scale.set(.062, .085, .035);
        const eR = ball(.062, 0x2a2350, .105, 0, -.255, head); eR.scale.set(.062, .085, .035);
        ball(.022, 0xffffff, -.125, .045, -.285, head);
        ball(.022, 0xffffff, .085, .045, -.285, head);
        const bL = ball(.05, 0xffa6b4, -.185, -.075, -.23, head); bL.scale.set(.055, .032, .02);
        const bR = ball(.05, 0xffa6b4, .185, -.075, -.23, head); bR.scale.set(.055, .032, .02);
        const sm = new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 10, Math.PI), matOf(0x8a2b2b));
        sm.position.set(0, -.11, -.25); sm.rotation.z = Math.PI; head.add(sm);
        if (hat) { const e = emojiSprite(hat, .5); e.position.set(0, .38, -.02); head.add(e); }
        const sh = new THREE.Mesh(new THREE.CircleGeometry(.36, 20),
            new THREE.MeshBasicMaterial({ color: 0x1b2b44, transparent: true, opacity: .26, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.y = .014; root.add(sh);
        if (name) {
            const n = nameTag(name);
            n.position.set(0, 2.1, 0); root.add(n);
        }
        return kid;
    }
    let starBodyGeo = null;
    function makeStarPlayer(name) {
        const root = new THREE.Group();
        if (!starBodyGeo) {
            const sh = new THREE.Shape();
            for (let i = 0; i < 10; i++) {
                const rad = i % 2 ? .25 : .55;
                const a = Math.PI / 2 + i * Math.PI / 5;
                const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
                if (!i) sh.moveTo(x, y); else sh.lineTo(x, y);
            }
            sh.closePath();
            starBodyGeo = new THREE.ExtrudeGeometry(sh, {
                depth: .2, bevelEnabled: true, bevelSegments: 2, steps: 1,
                bevelSize: .035, bevelThickness: .035, curveSegments: 4
            });
            starBodyGeo.translate(0, 0, -.1);
        }

        const YEL = 0xffcf1a, BLUE = 0x2f5fd0, WHITE = 0xffffff;
        const body = new THREE.Group(); body.position.y = .82; root.add(body);

        body.add(new THREE.Mesh(starBodyGeo, matOf(YEL)));

        const faceG = new THREE.Group(); body.add(faceG);
        const eyeL = ball(.06, 0x3a2416, -.15, .04, -.17, faceG);
        eyeL.scale.set(.06, .078, .028);
        const eyeR = ball(.06, 0x3a2416, .15, .04, -.17, faceG);
        eyeR.scale.set(.06, .078, .028);
        ball(.019, WHITE, -.17, .072, -.195, faceG);
        ball(.019, WHITE, .13, .072, -.195, faceG);
        const browL = cube(.09, .022, .022, 0x3a2416, -.15, .135, -.16, faceG);
        browL.rotation.z = .22;
        const browR = cube(.09, .022, .022, 0x3a2416, .15, .135, -.16, faceG);
        browR.rotation.z = -.22;
        const smile = new THREE.Mesh(
            new THREE.TorusGeometry(.085, .017, 8, 14, Math.PI),
            matOf(0x8a2b2b)
        );
        smile.position.set(0, -.06, -.16); smile.rotation.z = Math.PI; faceG.add(smile);
        const ckL = ball(.05, 0xff9aa8, -.31, -.03, -.145, faceG);
        ckL.scale.set(.055, .036, .018);
        const ckR = ball(.05, 0xff9aa8, .31, -.03, -.145, faceG);
        ckR.scale.set(.055, .036, .018);

        const cap = new THREE.Group();
        cap.position.set(0, .46, 0); cap.rotation.set(-.06, .55, .06); body.add(cap);
        const capBase = new THREE.Mesh(cylG, matOf(BLUE));
        capBase.scale.set(.17, .12, .17); cap.add(capBase);
        cube(.46, .05, .46, BLUE, 0, .09, 0, cap);
        ball(.028, 0xa9c4ff, 0, .125, 0, cap);
        const tas = new THREE.Mesh(cylG, matOf(0xffb300));
        tas.scale.set(.012, .17, .012); tas.position.set(.23, -.02, 0); cap.add(tas);
        ball(.032, 0xffb300, .23, .08, 0, cap);
        cube(.05, .07, .04, 0xffb300, .23, -.13, 0, cap);

        const armL = kidArm(body, -.48, -.3, YEL, WHITE);
        const armR = kidArm(body, .48, .3, YEL, WHITE);

        const legL = kidLeg(root, -.16, YEL, BLUE, WHITE);
        const legR = kidLeg(root, .16, YEL, BLUE, WHITE);

        cube(.42, .44, .16, BLUE, 0, -.02, .2, body);
        cube(.24, .18, .05, 0xf59a1e, 0, -.12, .29, body);
        cube(.08, .06, .06, YEL, 0, -.12, .32, body);

        const shadow = new THREE.Mesh(
            new THREE.CircleGeometry(.42, 24),
            new THREE.MeshBasicMaterial({ color: 0x1b2b44, transparent: true, opacity: .28, depthWrite: false })
        );
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = .02; root.add(shadow);

        const kid = { root, body, face: Math.PI, isStar: true, baseY: .82, legL, legR, armL, armR };
        if (name) {
            const n = nameTag(name);
            n.position.set(0, 1.76, 0); root.add(n);
        }
        return kid;
    }
    function kidArm(body, x, tilt, YEL, WHITE) {
        const g2 = new THREE.Group();
        g2.position.set(x, 0, 0); g2.rotation.z = tilt; body.add(g2);
        const arm = new THREE.Mesh(cylG, matOf(YEL));
        arm.scale.set(.062, .26, .062); arm.position.y = -.13; g2.add(arm);
        ball(.085, WHITE, 0, -.28, 0, g2);
        return g2;
    }
    function kidLeg(root, x, YEL, BLUE, WHITE) {
        const g2 = new THREE.Group();
        g2.position.set(x, .45, 0); root.add(g2);
        const leg = new THREE.Mesh(cylG, matOf(YEL));
        leg.scale.set(.07, .3, .07); leg.position.y = -.15; g2.add(leg);
        cube(.2, .12, .3, BLUE, 0, -.34, -.03, g2);
        cube(.21, .05, .31, WHITE, 0, -.415, -.03, g2);
        return g2;
    }
    function pose(kid, t, mv) {
        const a = Math.min(1, .2 + mv), s = Math.sin(t);
        if (kid.isStar) {
            kid.body.position.y = kid.baseY + Math.abs(s) * .06 * a;
            kid.body.rotation.z = s * .05 * a;
            kid.body.rotation.y = s * .06 * a;
            kid.legL.rotation.x = s * a * .8; kid.legR.rotation.x = -s * a * .8;
            kid.armL.rotation.x = -s * a * .7; kid.armR.rotation.x = s * a * .7;
            return;
        }
        kid.legL.rotation.x = s * a; kid.legR.rotation.x = -s * a;
        kid.armL.rotation.x = -s * a * .8; kid.armR.rotation.x = s * a * .8;
        kid.body.position.y = .6 + Math.abs(Math.cos(t)) * .04 * a;
    }
    function place(kid, x2, y2, face) {
        kid.root.position.set(xOf(x2), 0, zOf(y2));
        kid.root.rotation.y = face;
    }
    function putKid(o, maker) {
        if (!o._kid) o._kid = maker();
        if (!o._kid.added) { kids.add(o._kid.root); o._kid.added = true; }
        return o._kid;
    }
    function hideKid(o) {
        if (o && o._kid && o._kid.added) { kids.remove(o._kid.root); o._kid.added = false; }
    }

    let player = null, playerKey = "";
    const teacherObj = {};

    function syncKids(force) {
        const key = S.col + "|" + S.hat + "|" + playerName;
        if (!player || key !== playerKey) {
            if (player) kids.remove(player.root);
            player = makeStarPlayer(playerName);
            playerKey = key;
            kids.add(player.root);
        }
        if (!force) return;
        npcs.forEach(n => { n._kid = null; });
        studs.forEach(s => { s._kid = null; });
        teacherObj._kid = null;
    }

    function updateKids() {
        npcs.forEach((n) => {
            if (n.sc !== sc) return hideKid(n);
            const k = putKid(n, () => makeKid(hexOf(n.c), n.h, n.n));
            place(k, n.x, n.y, Math.atan2(-(n.tx - n.x), -(n.ty - n.y)));
            pose(k, tt * 9 + n.x * .1, n.mv);
        });
        if (sc === "room") {
            studs.forEach((s) => {
                if (!s.on) return hideKid(s);
                const k = putKid(s, () => makeKid(hexOf(s.c), "", s.n));
                place(k, s.x, s.y + 34, 0);
                k.legL.rotation.x = k.legR.rotation.x = 1.2;
                k.armL.rotation.x = k.armR.rotation.x = .9;
            });
            const info = RM[rk];
            const t = putKid(teacherObj, () => makeKid(hexOf(info.c), "🎓", info.t));
            place(t, 500, 226, Math.PI);
            t.root.position.y = .34;
        } else {
            studs.forEach(hideKid);
            hideKid(teacherObj);
        }

        const vx = me.dx || 0, vy = me.dy || 0;
        const spd = Math.hypot(vx, vy);
        if (spd > .04) player.face = Math.atan2(-vx, -vy);
        place(player, me.x, me.y, player.face);
        // Đang leo cầu thang: nâng nhân vật theo từng bậc (khớp 9 bậc 3D)
        player.root.position.y = (me.h ? Math.round(me.h * 9) / 9 : 0) * 2.34;
        pose(player, me.t * 1.4 + tt * 4, me.mv);

        if (sc === "out") {
            flowers.forEach((f) => {
                if (!f._s) { f._s = emojiSprite("🌸", .7); flowerG.add(f._s); }
                f._s.position.set(xOf(f.x), .55 + Math.sin(tt * 3 + f.x) * .08, zOf(f.y));
            });
            for (let i = flowerG.children.length - 1; i >= 0; i--) {
                const c = flowerG.children[i];
                if (flowers.some(f => f._s === c)) continue;
                if (c.material && c.material.map) c.material.map.dispose();
                flowerG.remove(c);
            }
        } else if (flowerG.children.length) {
            flowerG.children.forEach(c => { if (c.material && c.material.map) c.material.map.dispose(); });
            flowerG.clear();
        }
    }

    /* ══════ MÁY QUAY 2.5D — tự fit theo kích thước cảnh ══════
     * zoom = orthoH — số mét dọc màn hình. Càng lớn càng "xa" (thấy rộng).
     * pit  = độ chúi xuống. Thấp → thấy sâu hơn (tường cao hơn, sàn đỡ bẹp).
     * ty   = độ cao điểm nhìn — thấp để chừa chỗ phía trên cho tường/bảng. */

    /* Fit tự động theo kích thước bản đồ của cảnh hiện tại.
       - Hành lang/nhà ăn: rất rộng nhưng nông → ưu tiên thấy chiều rộng vừa
         phải (khoảng 60% chiều dài, đủ thấy 2–3 cửa) + tường đầy đủ.
       - Lớp học: hẹp hơn, sâu vừa → fit ~90% chiều rộng để thấy toàn phòng. */
    function autoFitInterior() {
        const mapW = WW / W3PX;              // chiều rộng thế giới (mét)
        const mapD = WH / W3PX;              // chiều sâu thế giới (mét)
        const aspect = (typeof W !== "undefined" && H > 0) ? W / H : 1.7;
        const p = .34;                        // pit giả định cho tính toán
        const wallH = 5.2;

        // Cần bao nhiêu chiều cao màn hình để thấy tường phía sau?
        // Character ở giữa (target), tường ở z = -mapD/2 so với target.
        // Trên màn hình: tường cao = mapD/2 * sin(p) + wallH * cos(p)
        const neededAbove = (mapD / 2) * Math.sin(p) + wallH * Math.cos(p);
        const neededBelow = 3;               // dưới chân character ~3m
        const depthFit = (neededAbove + neededBelow) * 2;

        // Chiều rộng: hành lang (mapW > 24) chỉ cần 60%, phòng nhỏ cần 90%.
        const widthFrac = mapW > 24 ? .60 : .90;
        const widthFit = (mapW * widthFrac) / aspect;

        return Math.max(depthFit, widthFit) * 1.08;
    }

    /* ═══ CAMERA ISOMETRIC BÁM THEO BÉ cho sảnh trường (hall/hall2):
       góc chéo từ trên cao như ảnh mẫu, thấy cả 2 tầng cùng lúc — nhưng
       tâm máy BÁM THEO bé + nhìn trước theo hướng đi (đi xuống là thấy
       phía dưới, đi lên là thấy phía trên). Bé KÉO CHUỘT: ngang = xoay
       quanh sảnh, dọc = nghiêng máy (kéo lên → nhìn trực diện tầng dưới,
       kéo xuống → nhìn từ trên cao). Điều khiển vẫn khớp màn hình vì
       world.js xoay input theo
       W3.yaw() — nay trả góc yaw THẬT (mặc định ISO_YAW khi vào sảnh). */
    const ISO_YAW = -0.42, ISO_PIT = 0.60;
    function isoFit() {
        const aspect = (typeof W !== "undefined" && H > 0) ? W / H : 1.7;
        const fit = aspect < 1 ? Math.min(1.5, 0.9 / aspect) : 1; // khớp hệ số trong updateFrustum
        const needW = (WW / W3PX) * 1.05 / (aspect * fit);
        const needH = ((WH / W3PX) * Math.sin(ISO_PIT) + 7.6 * Math.cos(ISO_PIT)) * 1.1;
        return Math.max(needW, needH);
    }

    const VIEWS = {
        out:   { zoom: 8.5,  pit: .35, ty: 1.35 },
        hall:  { zoom: 18.0, pit: .34, ty: 1.00 },
        hall2: { zoom: 18.0, pit: .34, ty: 1.00 },
        room:  { zoom: 18.0, pit: .36, ty: 1.00 },
        can:   { zoom: 19.0, pit: .34, ty: 1.00 },
    };

    let yaw = 0, yawT = 0, pit = .12, pitT = .12, drag = 0, dragId = null, dragX = 0, dragY = 0, settled = false;
    let camTy0 = 1.35;

    stage.addEventListener("pointerdown", (e) => {
        if (open_ || e.button) return;
        dragId = e.pointerId; dragX = e.clientX; dragY = e.clientY;
        try { stage.setPointerCapture(dragId); } catch (err) { }
    });
    stage.addEventListener("pointermove", (e) => {
        if (e.pointerId !== dragId) return;
        yawT -= (e.clientX - dragX) * .006; dragX = e.clientX; drag = 1.2;
        // Sảnh: kéo DỌC = nghiêng máy — kéo LÊN: hạ máy xuống nhìn TRỰC DIỆN
        // tầng dưới; kéo XUỐNG: nâng máy nhìn từ trên cao xuống.
        if (sc === "hall" || sc === "hall2") pitT = Math.max(.08, Math.min(1.35, pitT + (e.clientY - dragY) * .005));
        dragY = e.clientY;
    });
    const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    function updateFrustum() {
        const w = Math.max(1, innerWidth);
        const h = Math.max(1, innerHeight);
        const aspect = w / h;
        const fit = aspect < 1 ? Math.min(1.5, 0.9 / aspect) : 1;
        const hh = orthoH * fit;
        camera.left   = -hh * aspect / 2;
        camera.right  =  hh * aspect / 2;
        camera.top    =  hh / 2;
        camera.bottom = -hh / 2;
        camera.updateProjectionMatrix();
    }
    function resize() {
        renderer.setSize(Math.max(1, innerWidth), Math.max(1, innerHeight));
        updateFrustum();
    }
    addEventListener("resize", resize);
    resize();

    /* ══════ đổi cảnh ══════ */
    function enter() {
        if (scene.background && scene.background.isTexture) {
            scene.background.dispose();
            scene.background = null;
        }
        WW = D[sc][0]; WH = D[sc][1];
        clearGroup(props); clearGroup(marks); clearGroup(flowerG); clearGroup(kids);
        traffic.length = 0;
        if (sc === "out") buildOut();
        else if (sc === "can") buildCanteen();
        else if (sc === "hall") buildHall(1);
        else if (sc === "hall2") buildHall(2);
        else buildRoom(rk);
        buildMarks();
        player = null; playerKey = "";
        npcs.forEach(n => { n._kid = null; });
        studs.forEach(s => { s._kid = null; });
        teacherObj._kid = null;
        flowers.forEach(f => { f._s = null; });
        settled = false; yawT = yaw;
        if (sc === "hall" || sc === "hall2") { yaw = yawT = ISO_YAW; pitT = ISO_PIT; }
        syncKids(true);
    }

    const camTarget = new THREE.Vector3();
    const camWant = new THREE.Vector3();
    const CAM_D = 30;

    function frame(dt) {
        syncKids(false);
        updateKids();

        const iso = sc === "hall" || sc === "hall2";
        const spd = Math.hypot(me.dx || 0, me.dy || 0);
        // Sảnh: KHÔNG tự xoay theo hướng đi — giữ góc bé đã chọn (kéo chuột).
        if (!iso && spd > .08 && !dragId) yawT = Math.atan2(-(me.dx || 0), -(me.dy || 0));
        drag = Math.max(0, drag - dt);
        const ease = drag || dragId ? 10 : (spd > .08 ? 3.2 : 1.1);
        yaw += Math.atan2(Math.sin(yawT - yaw), Math.cos(yawT - yaw)) * Math.min(1, dt * ease);

        const px = xOf(me.x), pz = zOf(me.y);
        const view = VIEWS[sc] || VIEWS.out;

        // ── AUTO-FIT cho cảnh trong nhà: tính lại zoom mỗi lần vào cảnh mới
        // để phòng to/nhỏ tuỳ kích thước bản đồ, không bị bóp cố định.
        let targetZoom = view.zoom;
        if (iso) {
            // Bám theo bé: zoom GẦN hơn fit toàn cảnh để thấy rõ xung quanh
            // + phía trước hướng đi; màn hình nhỏ thì không vượt fit toàn cảnh.
            targetZoom = Math.min(isoFit(), 19.5);
        } else if (sc !== "out") {
            targetZoom = autoFitInterior();
            // Clamp trong khoảng hợp lý: nhân vật không nhỏ quá 5% màn hình,
            // cũng không phình quá 25%.
            targetZoom = Math.max(10, Math.min(targetZoom, 26));
        }

        const easeCam = settled ? Math.min(1, dt * 3.4) : 1;
        orthoH += (targetZoom - orthoH) * easeCam;
        pit    += ((iso ? pitT : view.pit) - pit)   * easeCam;
        camTy0 += ((iso ? 1.5 : view.ty)     - camTy0) * easeCam;
        updateFrustum();

        if (iso) {
            // Tâm máy = vị trí bé + nhìn trước theo hướng di chuyển, kẹp
            // trong biên sảnh (chừa nửa khung hình) để không lộ ra ngoài.
            const asp = Math.max(1, innerWidth) / Math.max(1, innerHeight);
            // Biên kẹp MỀM (62% nửa khung): sảnh sâu 1100 nên nếu kẹp
            // cứng theo nửa khung hình thì bé xuống dãy nam sẽ văng khỏi
            // khung; nới biên để máy vẫn bám sát bé ở cả hai đầu sảnh.
            const hw = orthoH * asp / 2 * .62, hh2 = orthoH / 2 * .62;
            const mx = WW / W3PX / 2, mz = WH / W3PX / 2;
            const lx = px + (me.dx || 0) * 2.4, lz = pz + (me.dy || 0) * 2.4;
            camTarget.set(
                hw >= mx ? 0 : Math.max(-mx + hw, Math.min(mx - hw, lx)),
                camTy0,
                hh2 >= mz ? 0 : Math.max(-mz + hh2, Math.min(mz - hh2, lz))
            );
        }
        else camTarget.set(px, camTy0, pz);
        const cp = Math.cos(pit) * CAM_D;
        camWant.set(
            camTarget.x + Math.sin(yaw) * cp,
            camTy0 + Math.sin(pit) * CAM_D,
            camTarget.z + Math.cos(yaw) * cp
        );
        if (!settled) { camera.position.copy(camWant); settled = true; }
        else camera.position.lerp(camWant, Math.min(1, dt * 8));
        camera.lookAt(camTarget);

        if (traffic.length && sc === "out") {
            traffic.forEach((t) => {
                t.pos += t.speed * t.dir * dt;
                if (t.pos > t.max) t.pos = t.min;
                else if (t.pos < t.min) t.pos = t.max;
                if (t.axis === "x") t.car.position.x = t.pos;
                else t.car.position.z = t.pos;
            });
        }

        marks.children.forEach((m, i) => {
            m.position.y = (m.userData.y || 1.5) + Math.sin(tt * 2 + i) * .06;
        });
        renderer.render(scene, camera);
    }

    /* ══════ lớp vẽ 2D phủ trên ══════ */
    const pv = new THREE.Vector3();
    function project(x2, y2, up) {
        pv.set(xOf(x2), up || 0, zOf(y2));
        pv.project(camera);
        if (pv.z > 1) return null;
        return { x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H };
    }
    function overlay() {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        ft.forEach((f) => {
            const p = project(f.x, f.y, 1.7);
            if (!p) return;
            g.globalAlpha = Math.min(1, f.t);
            tx(f.s, p.x, p.y - (1.4 - f.t) * 40, 18, "#ffd23f", "rgba(0,0,0,.7)");
            g.globalAlpha = 1;
        });
        if (typeof QG !== "undefined" && QG) {
            const bob = Math.sin(tt * 4) * 8;
            const p = project(QG.x, QG.y, 1.1);
            if (p && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40) {
                g.font = "900 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
                g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.45)";
                g.strokeText("▼", p.x, p.y - 30 + bob);
                g.fillStyle = "#ffb300"; g.fillText("▼", p.x, p.y - 30 + bob);
                tx(QG.label, p.x, p.y - 68 + bob, 15, "#fff", "rgba(0,0,0,.65)");
            } else {
                const c = project(me.x, me.y, 1) || { x: W / 2, y: H / 2 };
                const gx = p ? p.x : (c.x + (QG.x >= me.x ? 320 : -320));
                const gy = p ? p.y : (c.y + 320);
                const ang = Math.atan2(gy - c.y, gx - c.x);
                const ex = Math.max(46, Math.min(W - 46, gx)), ey = Math.max(100, Math.min(H - 46, gy));
                g.save(); g.translate(ex, ey); g.rotate(ang);
                g.fillStyle = "#ff9800"; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill();
                g.fillStyle = "#fff"; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.closePath(); g.fill();
                g.restore();
            }
        }
        if (ftime > 0) tx("⏱ " + Math.ceil(ftime) + "s  🌸 còn " + flowers.length, W / 2, 90, 20, "#fff", "rgba(0,0,0,.6)");
        const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .75);
        v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(40,30,80,.16)");
        g.fillStyle = v; g.fillRect(0, 0, W, H);
        if (fade > 0) { g.fillStyle = "rgba(0,0,0," + fade + ")"; g.fillRect(0, 0, W, H); }
    }

    enter();
    if (DEBUG3D) window.__w3 = {
        scene, camera, props, marks, kids, renderer,
        get player() { return player; }, get yaw() { return yaw; }, get pit() { return pit; },
        get orthoH() { return orthoH; }, get world() { return [WW, WH]; }, xOf, zOf,
    };
    return { yaw: () => yaw, frame, overlay, enter, get ok() { return true; } };
}`,P=`// ===== WORLD3D: thế giới 3D + camera sau vai (three.js r128, giống Leo Tháp Mây) =====\r
/* Logic game vẫn chạy trên hệ toạ độ 2D cũ, chỉ thay lớp vẽ:\r
 *     X3 = (x2 - WW/2) / W3PX,  Z3 = (y2 - WH/2) / W3PX\r
 * nên blocked(), ZN(), thời khoá biểu, quiz, nhiệm vụ… không phải sửa.\r
 *\r
 * startW3() trả null khi không tải được three.js (mạng về chậm / máy chặn WebGL)\r
 * → js/render.js quay về lối vẽ 2D cũ, game vẫn chơi được. */\r
\r
var W3 = null;\r
const W3PX = 45; // 45 pixel bản đồ = 1 mét\r
/* Mở School_mission.html?...&debug để kiểm tra tọa độ máy quay / nhân vật */\r
const DEBUG3D = typeof location !== "undefined" && /debug/.test(location.search || "");\r
\r
function startW3() {\r
    if (!window.THREE) return null;\r
    const stage = $("gl");\r
    if (!stage) return null;\r
    let renderer;\r
    try {\r
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });\r
    } catch (e) {\r
        return null; // trình duyệt chặn WebGL\r
    }\r
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));\r
    stage.appendChild(renderer.domElement);\r
\r
    const scene = new THREE.Scene();\r
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 200);\r
    scene.add(new THREE.HemisphereLight(0xeaf6ff, 0xffe3b3, 1.05));\r
    const sun = new THREE.DirectionalLight(0xffe9c4, .55);\r
    sun.position.set(-12, 22, 14);\r
    scene.add(sun);\r
\r
    const props = new THREE.Group(); scene.add(props);  // nhà, bàn ghế, cây…\r
    const marks = new THREE.Group(); scene.add(marks);  // biển tên vùng\r
    const kids = new THREE.Group(); scene.add(kids);    // nhân vật\r
    const flowerG = new THREE.Group(); scene.add(flowerG);\r
\r
    /* ── tài nguyên dùng chung (không dispose khi đổi cảnh) ── */\r
    const boxG = new THREE.BoxGeometry(1, 1, 1);\r
    const sphG = new THREE.SphereGeometry(1, 12, 8);\r
    const cylG = new THREE.CylinderGeometry(1, 1, 1, 10);\r
    const coneG = new THREE.ConeGeometry(1, 1, 4);\r
    const shared = [boxG, sphG, cylG, coneG];\r
    const matCache = {};\r
    const matOf = (hex) => matCache[hex] || (matCache[hex] = new THREE.MeshLambertMaterial({ color: hex }));\r
    const hexOf = (css) => parseInt(String(css || "").replace("#", ""), 16) || 0xff9f43;\r
\r
    /* ── bản đồ 2D (px) → sân 3D (mét) ── */\r
    let WW = D.out[0], WH = D.out[1];\r
    const xOf = (x) => (x - WW / 2) / W3PX;\r
    const zOf = (y) => (y - WH / 2) / W3PX;\r
    const uX = (x, S) => (x / WW) * S;\r
    const uY = (y, S) => (1 - y / WH) * S; // ảnh lật ngược nên trục đứng đảo lại\r
\r
    function cube(w, h, d, hex, x, y, z, par) {\r
        const m = new THREE.Mesh(boxG, matOf(hex));\r
        m.scale.set(w, h, d); m.position.set(x, y, z);\r
        (par || props).add(m); return m;\r
    }\r
    function ball(r, hex, x, y, z, par) {\r
        const m = new THREE.Mesh(sphG, matOf(hex));\r
        m.scale.setScalar(r); m.position.set(x, y, z);\r
        (par || props).add(m); return m;\r
    }\r
    function tex(w, h, paint) {\r
        const c = document.createElement("canvas");\r
        c.width = w; c.height = h;\r
        paint(c.getContext("2d"), w, h);\r
        return new THREE.CanvasTexture(c);\r
    }\r
    /* Biển chữ: sprite luôn quay về phía máy quay.\r
       Chữ tự co lại cho vừa bề ngang canvas (tên dài như "Quản trị hệ thống"\r
       trước đây bị cắt mất hai đầu vì tràn khỏi canvas 256px). */\r
    function sign(text, hex, fontSize, w, h, size) {\r
        const t = tex(w, h, (cx) => {\r
            let fs = fontSize;\r
            cx.font = "bold " + fs + "px system-ui";\r
            const tw = cx.measureText(text).width;\r
            if (tw > w - 20) {\r
                fs = Math.max(15, Math.floor(fs * (w - 20) / tw));\r
                cx.font = "bold " + fs + "px system-ui";\r
            }\r
            cx.textAlign = "center"; cx.textBaseline = "middle";\r
            cx.lineWidth = Math.max(4, Math.round(fs / 6.5)); cx.strokeStyle = "rgba(20,30,60,.65)";\r
            cx.strokeText(text, w / 2, h / 2);\r
            cx.fillStyle = hex; cx.fillText(text, w / 2, h / 2);\r
        });\r
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));\r
        sp.scale.set(size * (w / h), size, 1);\r
        return sp;\r
    }\r
    function emojiSprite(text, size) {\r
        const t = tex(128, 128, (cx) => {\r
            cx.font = "96px serif"; cx.textAlign = "center"; cx.textBaseline = "middle";\r
            cx.fillText(text, 64, 70);\r
        });\r
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));\r
        sp.scale.set(size, size, 1);\r
        return sp;\r
    }\r
    /* Nền đất vẽ bằng canvas texture — lấy thẳng dữ liệu trang trí 2D (tufts/flw) */\r
    function ground(paint) {\r
        const S = 768;\r
        const t = tex(S, S, (cx) => paint(cx, S));\r
        const pg = new THREE.PlaneGeometry(WW / W3PX, WH / W3PX);\r
        const m = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: t }));\r
        m.rotation.x = -Math.PI / 2;\r
        props.add(m);\r
        return m;\r
    }\r
    /* Tô một hình chữ nhật của bản đồ 2D lên canvas nền */\r
    function wrect(cx, x, y, w, h, hex, S) {\r
        cx.fillStyle = hex;\r
        cx.fillRect(uX(x, S), uY(y + h, S), w / WW * S, h / WH * S);\r
    }\r
\r
    /* Dọn sạch một nhóm khi đổi cảnh: geometry/vật liệu riêng của cảnh vừa rồi\r
       được giải phóng, chỉ giữ lại hình khối + vật liệu màu dùng chung. */\r
    function clearGroup(gr) {\r
        gr.traverse((o) => {\r
            if (o.isInstancedMesh) o.dispose();\r
            const m = o.material;\r
            if (m) {\r
                if (m.map) m.map.dispose();\r
                if (m.isSpriteMaterial || m.isMeshBasicMaterial || m.map) m.dispose();\r
            }\r
            if (o.geometry && shared.indexOf(o.geometry) < 0) o.geometry.dispose();\r
        });\r
        gr.clear();\r
    }\r
\r
    /* ══════ CÂY ══════ */\r
    function buildTrees() {\r
        const n = trees.length || 1;\r
        const trunk = new THREE.InstancedMesh(cylG, matOf(0x9c6b40), n);\r
        const leafA = new THREE.InstancedMesh(sphG, matOf(0x5cc46e), n);\r
        const leafB = new THREE.InstancedMesh(sphG, matOf(0x86da7f), n);\r
        const m = new THREE.Matrix4();\r
        trees.forEach((t, i) => {\r
            const x = xOf(t[0]), z = zOf(t[1]), s = t[2];\r
            m.makeScale(.17 * s, 1.25 * s, .17 * s).setPosition(x, .62 * s, z); trunk.setMatrixAt(i, m);\r
            m.makeScale(1.15 * s, 1 * s, 1.15 * s).setPosition(x, 1.8 * s, z); leafA.setMatrixAt(i, m);\r
            m.makeScale(.7 * s, .62 * s, .7 * s).setPosition(x - .18 * s, 2.45 * s, z); leafB.setMatrixAt(i, m);\r
        });\r
        trunk.instanceMatrix.needsUpdate = true;\r
        leafA.instanceMatrix.needsUpdate = true;\r
        leafB.instanceMatrix.needsUpdate = true;\r
        props.add(trunk, leafA, leafB);\r
    }\r
\r
    /* ══════ SÂN TRƯỜNG ══════ */\r
    function buildOut() {\r
        scene.background = new THREE.Color(0xa9ddff);\r
        scene.fog = new THREE.Fog(0xa9ddff, 40, 170);\r
\r
        ground((cx, S) => {\r
            const gr = cx.createLinearGradient(0, 0, 0, S);\r
            gr.addColorStop(0, "#a5e58c"); gr.addColorStop(1, "#7cc964");\r
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);\r
            tufts.forEach(([x, y, r]) => {\r
                cx.fillStyle = r > .5 ? "#79c468" : "#b4eda0";\r
                cx.fillRect(uX(x, S), uY(y, S), 3, 7);\r
            });\r
            // hồ nước (vẽ vào nền: 2D cũng không chặn đi lên hồ)\r
            cx.fillStyle = "#e3d3ab";\r
            cx.beginPath(); cx.ellipse(uX(520, S), uY(560, S), 190 / WW * S, 110 / WH * S, 0, 0, 7); cx.fill();\r
            cx.fillStyle = "#82d2f7";\r
            cx.beginPath(); cx.ellipse(uX(520, S), uY(560, S), 172 / WW * S, 95 / WH * S, 0, 0, 7); cx.fill();\r
            // đường ngang + đường dọc (sân mới 3200 x 2000)\r
            wrect(cx, 0, 934, WW, 152, "#d9c9a6", S);\r
            wrect(cx, 0, 940, WW, 140, "#f0e5c8", S);\r
            wrect(cx, 1514, 0, 152, WH, "#d9c9a6", S);\r
            wrect(cx, 1520, 0, 140, WH, "#f0e5c8", S);\r
            for (let x = 0; x < WW; x += 80) wrect(cx, x, 1000, 40, 8, "rgba(255,255,255,.85)", S);\r
            // sân gạch trước cổng trường\r
            wrect(cx, 1400, 430, 400, 120, "#e8d9b6", S);\r
            wrect(cx, 1520, 550, 140, 384, "#d6ba8d", S);\r
            flw.forEach(f => {\r
                cx.fillStyle = f[2];\r
                cx.beginPath(); cx.arc(uX(f[0], S), uY(f[1], S), 3.4, 0, 7); cx.fill();\r
            });\r
        });\r
\r
        // Dãy nhà trường: 2 khối ngang + tháp giữa\r
        const hi = 6.2, dTop = 120, dBot = 430;\r
        const deep = (dBot - dTop) / W3PX;\r
        const zc = zOf((dTop + dBot) / 2), zS = zOf(dBot);\r
        const wing = (x0, x1) => {\r
            const w = (x1 - x0) / W3PX, x = xOf((x0 + x1) / 2);\r
            cube(w, hi, deep, 0xf7e6c2, x, hi / 2, zc);\r
            cube(w + .5, .5, deep + .5, 0xe0655f, x, hi + .25, zc);\r
            for (let i = 0; i < Math.max(1, Math.floor(w / 1.7)); i++) {\r
                const wx = x - w / 2 + 1 + i * 1.7;\r
                cube(1, 1.1, .12, 0xa8dff8, wx, 2.1, zS + .07);\r
                cube(1, 1.1, .12, 0xa8dff8, wx, 4.2, zS + .07);\r
            }\r
        };\r
        wing(1120, 1500); wing(1700, 2080);\r
\r
        const tw = (1700 - 1500) / W3PX, tx = xOf(1600);\r
        cube(tw, 9.4, deep, 0xda785c, tx, 4.7, zc);\r
        const towerRoof = new THREE.Mesh(coneG, matOf(0x8a5a3b));\r
        towerRoof.rotation.y = Math.PI / 4;\r
        const rad = Math.hypot(tw, deep) / 1.25;\r
        towerRoof.scale.set(rad, 2.6, rad); towerRoof.position.set(tx, 10.7, zc); props.add(towerRoof);\r
        ball(.8, 0xffffff, tx, 7.4, zS - .1);\r
        // kim đồng hồ trên tháp (10:10 cho vui mắt) + tâm đồng hồ — mặt cầu\r
        // lồi ra tới zS+.7 nên kim phải nằm ngay trước mặt đó mới thấy được\r
        const handH = cube(.09, .48, .05, 0x2c3e66, tx - .13, 7.53, zS + .7);\r
        handH.rotation.z = -.9;\r
        const handM = cube(.07, .62, .05, 0x2c3e66, tx + .16, 7.56, zS + .7);\r
        handM.rotation.z = .95;\r
        ball(.09, 0x2c3e66, tx, 7.4, zS + .72);\r
        cube(1.5, .35, .2, 0x2c3e66, tx, 5.6, zS - .05);\r
        const banner = sign("TRƯỜNG TIỂU HỌC VUI VẺ", "#ffd23f", 46, 512, 112, 1.5);\r
        banner.position.set(tx, 5.6, zS + .3); banner.userData.y = 5.6; marks.add(banner);\r
        cube(3.2, .3, 1, 0xcfcfd6, tx, .15, zS + .5);          // bậc thềm\r
        // Cột cờ trung tâm sân\r
        const m = new THREE.Mesh(cylG, matOf(0xdddddd));\r
        m.scale.set(.08, 5.5, .08); m.position.set(xOf(1600), 2.75, zOf(800)); props.add(m);\r
        cube(2.0, 1.3, .06, 0xe74c3c, xOf(1600) + 1.0, 4.8, zOf(800));\r
\r
        buildTrees();\r
\r
        // Đài phun nước lớn bên phải sân\r
        const basin = new THREE.Mesh(cylG, matOf(0x74b9e8));\r
        basin.scale.set(1.8, .6, 1.8); basin.position.set(xOf(2780), .3, zOf(760)); props.add(basin);\r
        const jet = new THREE.Mesh(cylG, matOf(0x8fdcff));\r
        jet.scale.set(.35, 1.7, .35); jet.position.set(xOf(2780), 1.25, zOf(760)); props.add(jet);\r
\r
        // Ghế đá + đèn sân\r
        [[900, 900], [2200, 900], [1100, 1180], [2400, 1180], [320, 1160]].forEach(([bx, by]) => {\r
            cube(1.5, .16, .45, 0xc7d6e2, xOf(bx), .5, zOf(by));\r
            cube(.18, .45, .18, 0x8fa8bc, xOf(bx) - .6, .22, zOf(by));\r
            cube(.18, .45, .18, 0x8fa8bc, xOf(bx) + .6, .22, zOf(by));\r
        });\r
        [[1480, 700], [1720, 700], [1380, 1180], [1820, 1180]].forEach(([lx, ly]) => {\r
            const post = new THREE.Mesh(cylG, matOf(0x8fa8bc));\r
            post.scale.set(.07, 3, .07); post.position.set(xOf(lx), 1.5, zOf(ly)); props.add(post);\r
            ball(.16, 0xfff176, xOf(lx), 3.05, zOf(ly));\r
        });\r
\r
        // Nhà / sân trong sân trường (P trong js/config.js)\r
        P.forEach((p) => {\r
            const lock = p.lv && S.lv < p.lv;\r
            const cx0 = xOf(p.x + p.w / 2);\r
            if (p.b) {\r
                const w = p.w / W3PX, bodyTop = p.y + 55, bodyH = p.h - 65;\r
                const d = bodyH / W3PX, zc2 = zOf(bodyTop + bodyH / 2);\r
                cube(w, bodyH / W3PX, d, hexOf(p.c), cx0, bodyH / W3PX / 2, zc2);\r
                const roof = new THREE.Mesh(coneG, matOf(hexOf(p.r || p.c)));\r
                roof.rotation.y = Math.PI / 4;\r
                const hr = Math.hypot(w, d) / 1.3;\r
                roof.scale.set(hr, 1.7, hr); roof.position.set(cx0, bodyH / W3PX + .8, zc2);\r
                props.add(roof);\r
                cube(1.1, 2, .18, 0x7a4a2a, cx0, 1, zOf(p.y + p.h - 12));\r
                if (p.id === "can") {\r
                    [["🍔", .45, .35], ["🥤", .7, .25]].forEach(([e, ox, oy]) => {\r
                        const s = emojiSprite(e, .9);\r
                        s.position.set(xOf(p.x + p.w * ox), bodyH / W3PX + 1.2, zOf(bodyTop + bodyH * oy));\r
                        props.add(s);\r
                    });\r
                } else if (p.id === "shop") {\r
                    const s = emojiSprite("🛍️", .9);\r
                    s.position.set(xOf(p.x + p.w / 2), bodyH / W3PX + 1.2, zOf(bodyTop + 40));\r
                    props.add(s);\r
                }\r
            } else {\r
                const w = p.w / W3PX, d = p.h / W3PX, zc2 = zOf(p.y + p.h / 2);\r
                cube(w, .14, d, lock ? 0x8fa0a0 : hexOf(p.c), cx0, .07, zc2);\r
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y));\r
                cube(w, .5, .12, 0xffffff, cx0, .25, zOf(p.y + p.h));\r
                cube(.12, .5, d, 0xffffff, xOf(p.x), .25, zc2);\r
                cube(.12, .5, d, 0xffffff, xOf(p.x + p.w), .25, zc2);\r
                if (lock) {\r
                    const lk = sign("🔒 Mở ở cấp " + p.lv, "#ffffff", 40, 512, 96, 1);\r
                    lk.position.set(cx0, 1.3, zc2); lk.userData.y = 1.3; marks.add(lk);\r
                } else if (p.id === "garden") {\r
                    ["🌷", "🌼", "🌻"].forEach((e, i) => {\r
                        for (let j = 0; j < 6; j++) {\r
                            const s = emojiSprite(e, .6);\r
                            s.position.set(xOf(p.x + 50 + j * 70), .5, zOf(p.y + 80 + i * 80));\r
                            props.add(s);\r
                        }\r
                    });\r
                } else if (p.id === "pet") {\r
                    const pet = S.pet || defaultPetState();\r
                    const sp = PET_SPECIES[pet.species] || PET_SPECIES.dog;\r
                    const s = emojiSprite(sp.icon, 2.1);\r
                    s.position.set(xOf(p.x + p.w / 2), 1.15, zOf(p.y + 190)); props.add(s);\r
                    [["🦴", .16, .62], ["🎾", .82, .56], ["🐾", .28, .28]].forEach(([e, ox, oy]) => {\r
                        const d2 = emojiSprite(e, .9);\r
                        d2.position.set(xOf(p.x + p.w * ox), .55, zOf(p.y + p.h * oy)); props.add(d2);\r
                    });\r
                    const lv = sign(\`\${pet.name} · Lv \${pet.level}\`, "#fff3c4", 40, 512, 96, .75);\r
                    lv.position.set(xOf(p.x + p.w / 2), 2.6, zOf(p.y + 60)); lv.userData.y = 2.6; marks.add(lv);\r
                } else if (p.id === "gym") {\r
                    [["⚽", .18, .55], ["🏀", .55, .3], ["🏃", .78, .7], ["🥇", .3, .8]].forEach(([e, ox, oy]) => {\r
                        const s = emojiSprite(e, 1.1);\r
                        s.position.set(xOf(p.x + p.w * ox), .7, zOf(p.y + p.h * oy)); props.add(s);\r
                    });\r
                }\r
            }\r
        });\r
    }\r
\r
    /* ══════ NHÀ ĂN ══════ */\r
    function buildCanteen() {\r
        scene.background = new THREE.Color(0xfff2d8);\r
        scene.fog = null;\r
        const wallY = 195, hi = 3.4;\r
\r
        ground((cx, S) => {\r
            const gr = cx.createLinearGradient(0, 0, 0, S);\r
            gr.addColorStop(0, "#fdf3dc"); gr.addColorStop(1, "#efd9b4");\r
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);\r
            cx.fillStyle = "rgba(214,170,110,.16)";\r
            for (let i = 0; i < 24; i++) for (let j = 0; j < 14; j++) {\r
                if ((i + j) % 2) cx.fillRect(uX(i * 60, S), uY(190 + j * 45, S), 60 / WW * S, 45 / WH * S);\r
            }\r
            wrect(cx, 0, 0, WW, wallY, "#f7e3c0", S);\r
            wrect(cx, 0, wallY - 8, WW, 8, "#8b6b4a", S);\r
        });\r
\r
        // Tường sau + tường hai bên\r
        cube(WW / W3PX, hi, wallY / W3PX, 0xf7e3c0, 0, hi / 2, zOf(wallY / 2));\r
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(66), hi / 2, zOf((WH + wallY) / 2));\r
        cube(.3, hi, (WH - wallY) / W3PX, 0xeed7b0, xOf(WW - 66), hi / 2, zOf((WH + wallY) / 2));\r
\r
        // Cửa sổ\r
        [150, 1250].forEach((wx) => {\r
            const w = 150 / W3PX, x = xOf(wx);\r
            cube(w + .2, 2.1, .2, 0xffffff, x, 2.1, zOf(wallY) - .02);\r
            cube(w, 1.7, .3, 0x9fd8ff, x, 2.1, zOf(wallY) - .12);\r
        });\r
\r
        // Biển hiệu\r
        const menu = sign("🍔 NHÀ ĂN VUI VẺ 🍜", "#ffd23f", 42, 512, 104, 1.1);\r
        menu.position.set(xOf(700), 2.9, zOf(wallY) - .2); menu.userData.y = 2.9; marks.add(menu);\r
\r
        // Quầy thức ăn\r
        cube(760 / W3PX, .95, 70 / W3PX, 0xd98b4a, xOf(700), .48, zOf(235));\r
        cube(740 / W3PX, .1, 78 / W3PX, 0xfff4d6, xOf(700), 1.0, zOf(235));\r
        ["🍱", "🍜", "🥪", "🍎", "🥛", "🍰"].forEach((e, i) => {\r
            const s = emojiSprite(e, .62);\r
            s.position.set(xOf(400 + i * 120), 1.22, zOf(235)); props.add(s);\r
        });\r
\r
        // Tủ kính + bảng thực đơn\r
        cube(1.9, 2.3, .7, 0xe3f2fd, xOf(155), 1.15, zOf(300));\r
        cube(2.2, 2.6, .2, 0xfffdf5, xOf(1240), 1.6, zOf(wallY) - .18);\r
        const menu2 = sign("THỰC ĐƠN\\n🍜 🍱 🥪 🥛", "#e65100", 34, 512, 200, .85);\r
        menu2.position.set(xOf(1240), 1.7, zOf(wallY) - .35); menu2.userData.y = 1.7; marks.add(menu2);\r
\r
        // Đầu bếp\r
        const chef = emojiSprite("👩‍🍳", 1.5);\r
        chef.position.set(xOf(700), 1.2, zOf(150)); props.add(chef);\r
\r
        // Bàn ăn + ghế\r
        [[360, 430], [760, 430], [1060, 430], [360, 620], [760, 620], [1060, 620]].forEach(([tx0, ty0], i) => {\r
            const x = xOf(tx0), z = zOf(ty0);\r
            cube(2.6, .16, 1.5, 0xc98a4b, x, .8, z);\r
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z - .5);\r
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z - .5);\r
            cube(.16, .8, .16, 0x9c6b40, x - 1, .4, z + .5);\r
            cube(.16, .8, .16, 0x9c6b40, x + 1, .4, z + .5);\r
            cube(.9, .1, .6, 0x90a4ae, x - 1.9, .55, z);\r
            cube(.9, .1, .6, 0x90a4ae, x + 1.9, .55, z);\r
            const food = emojiSprite(i % 2 ? "🍱" : "🍜", .55);\r
            food.position.set(x, 1.05, z); props.add(food);\r
        });\r
\r
        // Cây cảnh\r
        [[120, 520], [1290, 520], [120, 700], [1290, 700]].forEach(([px, py]) => {\r
            const s = emojiSprite("🪴", .85);\r
            s.position.set(xOf(px), .55, zOf(py)); props.add(s);\r
        });\r
\r
        // Cửa ra sân\r
        cube(220 / W3PX, 2.4, .25, 0x9fd8ff, xOf(700), 1.2, zOf(WH - 8));\r
        const outSign = sign("🚪 Ra sân trường", "#fff3c4", 34, 512, 92, .8);\r
        outSign.position.set(xOf(700), 1.8, zOf(WH - 30)); outSign.userData.y = 1.8; marks.add(outSign);\r
    }\r
\r
    /* ══════ HÀNH LANG ══════ */\r
    function buildHall(level) {\r
        scene.background = new THREE.Color(0xe9f1fb);\r
        scene.fog = null;\r
        const yWall = 195, hi = 3.4;\r
        const doors = level === 1\r
            ? KS.map(k => ({ x: DX[k] + 25, w: 160, hex: hexOf(RM[k].c) }))\r
            : [{ x: DX.lib + 25, w: 160, hex: hexOf(RM.lib.c) }];\r
\r
        ground((cx, S) => {\r
            const gr = cx.createLinearGradient(0, uY(420, S), 0, uY(170, S));\r
            gr.addColorStop(0, "#d9c7a4"); gr.addColorStop(1, "#ecdfc6");\r
            cx.fillStyle = gr; cx.fillRect(0, 0, S, S);\r
            cx.fillStyle = "rgba(0,0,0,.05)";\r
            for (let i = 0; i < 29; i++) for (let j = 0; j < 5; j++) {\r
                if ((i + j) % 2) cx.fillRect(uX(i * 60, S), uY(170 + (j + 1) * 60, S), 60 / WW * S, 60 / WH * S);\r
            }\r
            wrect(cx, 0, 166, WW, 8, "#8b6b4a", S);\r
        });\r
\r
        // khối tường lớp học phía bắc (2D cấm đi vào y < 195)\r
        cube(WW / W3PX, hi, yWall / W3PX, 0xf3d9b8, 0, hi / 2, zOf(yWall / 2));\r
        cube(.3, hi, (WH - yWall) / W3PX, 0xe7d3ac, xOf(WW - 6), hi / 2, zOf((WH + yWall) / 2));\r
        // lan can thấp phía nam để máy quay không bị che\r
        cube(WW / W3PX, .85, .12, 0xcfe0f5, 0, .42, zOf(WH - 8));\r
\r
        // cửa lớp dọc tường phía bắc\r
        let cur = 0;\r
        doors.forEach((d) => {\r
            const a = d.x - d.w / 2, b = d.x + d.w / 2;\r
            if (a > cur) cube((a - cur) / W3PX, hi, .34, 0xf6e7c8, xOf((cur + a) / 2), hi / 2, zOf(yWall));\r
            const px = xOf(d.x), pz = zOf(yWall), half = d.w / W3PX / 2;\r
            cube(d.w / W3PX, hi - 2.4, .34, 0xf6e7c8, px, hi - (hi - 2.4) / 2, pz);\r
            cube(.22, 2.4, .42, d.hex, px - half, 1.2, pz);\r
            cube(.22, 2.4, .42, d.hex, px + half, 1.2, pz);\r
            cube(d.w / W3PX * .8, .12, .5, d.hex, px, .06, pz + .35);\r
            cur = b;\r
        });\r
        if (cur < WW) cube((WW - cur) / W3PX, hi, .34, 0xf6e7c8, xOf((cur + WW) / 2), hi / 2, zOf(yWall));\r
\r
        if (level === 2) {\r
            // tường tầng 2 có cửa sổ lớn nhìn ra sân\r
            [140, 340, 1290, 1490].forEach(wx => {\r
                const w = 130 / W3PX, x = xOf(wx + 65);\r
                cube(w + .2, 2, .2, 0xffffff, x, 2.1, zOf(yWall) - .02);\r
                cube(w, 1.6, .3, 0x9fd8ff, x, 2.1, zOf(yWall) - .12);\r
            });\r
        } else {\r
            KS.forEach((k) => {\r
                const px = xOf(DX[k] + 130), pz = zOf(yWall);\r
                for (let j = 0; j < 3; j++)\r
                    cube(1.2, 1.3, .1, [0xe17055, 0xfdcb6e, 0x74b9ff][(KS.indexOf(k) + j) % 3], px + j * .8, 2.1, pz - .06);\r
            });\r
        }\r
\r
        // chậu cây cảnh dọc tường\r
        [170, 500, 820, 1180, 1500].forEach(x => {\r
            const s = emojiSprite("🪴", .8);\r
            s.position.set(xOf(x), .45, zOf(208)); props.add(s);\r
        });\r
\r
        // cầu thang bộ cuối hành lang (vùng 1560..1700 của ZN())\r
        const sx = xOf(1630), sz = zOf(300);\r
        for (let i = 0; i < 9; i++)\r
            cube(3, .26, .6, i % 2 ? 0xd9c49a : 0xe8d5ae, sx, .13 + i * .26, sz + 2 - i * .55);\r
        cube(3.2, 2.6, .3, 0xb99a6b, sx, 1.3, sz + 2.6);\r
\r
        // cửa ra sân phía tây\r
        cube(.3, 2.6, 3, 0x9fd8ff, xOf(12), 1.3, zOf(300));\r
    }\r
\r
    /* ══════ LỚP HỌC ══════ */\r
    function buildRoom(r) {\r
        const info = RM[r];\r
        scene.background = new THREE.Color(hexOf(info.f));\r
        scene.fog = null;\r
        const yTop = 280, xL = 60, xR = 940, hi = 3.4;\r
\r
        ground((cx, S) => {\r
            cx.fillStyle = info.f; cx.fillRect(0, 0, S, S);\r
            cx.fillStyle = "rgba(0,0,0,.06)";\r
            for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) {\r
                if ((i + j) % 2) cx.fillRect(uX(i * 50, S), uY((j + 1) * 50, S), 50 / WW * S, 50 / WH * S);\r
            }\r
            wrect(cx, 0, 128, WW, 14, "#8b6b4a", S);\r
        });\r
\r
        // bục giảng: dải cấm đi vào y < 280 làm bệ thấp + tường hậu\r
        const stageW = (xR - xL) / W3PX, stageZ = zOf(yTop / 2);\r
        cube(stageW, .34, yTop / W3PX, 0xe6d3ae, xOf((xL + xR) / 2), .17, stageZ);\r
        cube(stageW, hi, 36 / W3PX, 0xf6efdd, xOf((xL + xR) / 2), hi / 2, zOf(18));\r
\r
        const bx = xOf(500), bz = zOf(52);\r
        const boardTex = tex(1024, 320, (cx, w, h) => {\r
            cx.fillStyle = "#7a5230"; cx.fillRect(0, 0, w, h);\r
            cx.fillStyle = "#2f5d4a"; cx.fillRect(20, 18, w - 40, h - 36);\r
            cx.fillStyle = "#fff8e6"; cx.font = "bold 56px system-ui";\r
            cx.textAlign = "center"; cx.textBaseline = "middle";\r
            cx.fillText(info.e + "  " + info.b, w / 2, h / 2);\r
        });\r
        const pg = new THREE.PlaneGeometry(8, 2.4);\r
        const board = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: boardTex }));\r
        board.position.set(bx, 2.1, bz + .1); props.add(board);\r
        cube(6, 2.8, .2, 0x7a5230, bx, 2.1, bz - .05);\r
        const clock = ball(.55, 0xffffff, xOf(110), 2.4, zOf(60) + .2);\r
        clock.scale.set(.55, .55, .2);\r
        [xOf(50), xOf(950)].forEach(x => { const s = emojiSprite(info.e, 1); s.position.set(x, 1.8, zOf(170)); props.add(s); });\r
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));\r
        win.position.set(xOf(885), 2.2, zOf(64) + .22); props.add(win);\r
        cube(2.7, 1.9, .12, 0xffffff, xOf(885), 2.2, zOf(64) + .12);\r
\r
        cube(1.9, .95, 1.05, 0x9c6b3f, xOf(500), .82, zOf(250));       // bàn giáo viên\r
        const apple = emojiSprite("🍎", .4); apple.position.set(xOf(460), 1.5, zOf(250)); props.add(apple);\r
        cube(3.5, .3, 1.1, 0x7a4a2a, xOf(500), .15, zOf(577));          // bục dưới (như 2D)\r
\r
        // tường bao tây/đông + lan can nam\r
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xL), hi / 2, zOf((WH + yTop) / 2));\r
        cube(.3, hi, (WH - yTop) / W3PX, 0xdfe6f0, xOf(xR), hi / 2, zOf((WH + yTop) / 2));\r
        cube(stageW, .85, .12, 0xcfe0f5, xOf((xL + xR) / 2), .42, zOf(WH - 6));\r
\r
        desks.forEach((d) => {\r
            const x = xOf(d[0] + 45), z = zOf(d[1] + 28);\r
            cube(2, .12, .85, 0xc68b4e, x, .74, z);\r
            [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]].forEach(([ox, oz]) =>\r
                cube(.12, .74, .12, 0x7a5230, x + ox, .37, z + oz));\r
            cube(.9, .1, .5, 0xffffff, x, .82, z - .1);                 // quyển vở\r
            cube(.55, .45, .55, 0xd9b382, x, .22, z + .8);               // ghế\r
        });\r
\r
        if (r === "lib") {\r
            [70, 810].forEach(bx0 => {\r
                const x = xOf(bx0 + 60), z = zOf(220);\r
                cube(2.7, 3.1, .8, 0x9c6b40, x, 1.55, z);\r
                for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++)\r
                    cube(.3, .9, .5, [0xe17055, 0xfdcb6e, 0x74b9ff, 0x55b36a, 0xe07aa8, 0x8f7ae0][(i + j) % 6],\r
                        x - 1.1 + j * .44, 1 + i * 1.2, z + .18);\r
            });\r
        }\r
    }\r
\r
    /* ══════ biển vùng — cùng dữ liệu với ZN() ══════ */\r
    function zoneText(z) {\r
        if (z.id === "school") return "🏫 Vào trường";\r
        if (z.id === "out") return "🚪 Ra sân trường";\r
        if (z.id === "can-out") return "🚪 Ra sân trường";\r
        if (z.id === "can-food") return "🍔 Gọi món";\r
        if (z.id === "stairs") return "🪜 Lên tầng 2";\r
        if (z.id === "down") return "🪜 Xuống tầng 1";\r
        if (z.id.slice(0, 2) === "d_") return "🚪 " + RM[z.id.slice(2)].n;\r
        if (z.id === "teach") return rk === "lib" ? "📖 Đứng đây để đọc truyện" : "📚 Đứng đây để học";\r
        const p = P.find(x => x.id === z.id);\r
        return p ? (p.lv && S.lv < p.lv ? "🔒 Mở ở cấp " + p.lv : p.n) : "⭐ " + z.id;\r
    }\r
    function buildMarks() {\r
        ZN().forEach((z) => {\r
            const s = sign(zoneText(z), "#fff3c4", 36, 512, 92, .8);\r
            s.position.set(xOf(z.x + z.w / 2), 1.5, zOf(z.y + z.h / 2));\r
            s.userData.y = 1.5;\r
            marks.add(s);\r
        });\r
    }\r
\r
    /* ══════ nhân vật ══════ */\r
    function limb(hex, w, h, d, x, y, z, par) {\r
        const p = new THREE.Group(); p.position.set(x, y, z); par.add(p);\r
        const b = new THREE.Mesh(boxG, matOf(hex));\r
        b.scale.set(w, h, d); b.position.set(0, -h / 2, 0); p.add(b);\r
        return p;\r
    }\r
    function makeKid(cssHex, hat, name) {\r
        const root = new THREE.Group();\r
        const body = new THREE.Group(); body.position.y = .62; root.add(body);\r
        const kid = { root, body, face: 0 };\r
        kid.legL = limb(0x3b4a7a, .17, .5, .19, -.11, .62, 0, root);\r
        kid.legR = limb(0x3b4a7a, .17, .5, .19, .11, .62, 0, root);\r
        cube(.2, .1, .3, 0xffffff, 0, -.5, -.05, kid.legL);\r
        cube(.2, .1, .3, 0xffffff, 0, -.5, -.05, kid.legR);\r
        cube(.54, .5, .34, cssHex, 0, .22, 0, body);\r
        kid.armL = limb(cssHex, .14, .42, .15, -.34, .44, 0, body);\r
        kid.armR = limb(cssHex, .14, .42, .15, .34, .44, 0, body);\r
        ball(.08, 0xffe0bd, 0, -.44, 0, kid.armL);\r
        ball(.08, 0xffe0bd, 0, -.44, 0, kid.armR);\r
        const head = new THREE.Group(); head.position.y = .7; body.add(head);\r
        ball(.22, 0xffe0bd, 0, 0, 0, head);\r
        ball(.23, 0x4a3426, 0, .09, .02, head);\r
        ball(.035, 0x222244, -.075, .01, -.2, head);\r
        ball(.035, 0x222244, .075, .01, -.2, head);\r
        if (hat) { const e = emojiSprite(hat, .5); e.position.set(0, .4, -.02); head.add(e); }\r
        if (name) {\r
            const n = sign(name, "#ffffff", 46, 512, 96, .44);\r
            n.position.set(0, 1.92, 0); root.add(n);\r
        }\r
        return kid;\r
    }\r
    /* Nhân vật chính dựng thành model 3D thật (không dùng ảnh billboard):\r
       ngôi sao vàng đội mũ tốt nghiệp xanh, tay găng trắng, giày xanh, ba lô\r
       sau lưng — lấy cảm hứng từ public/edu_character.png nhưng là khối 3D\r
       nên nhìn được mọi góc khi camera xoay. Dùng lại geometry/material dùng\r
       chung để đổi trang phục/đổi cảnh không rò rỉ bộ nhớ. */\r
    let starBodyGeo = null;\r
    function makeStarPlayer(name) {\r
        const root = new THREE.Group();\r
        if (!starBodyGeo) {\r
            const sh = new THREE.Shape();\r
            for (let i = 0; i < 10; i++) {\r
                const rad = i % 2 ? .25 : .55;\r
                const a = Math.PI / 2 + i * Math.PI / 5;\r
                const x = Math.cos(a) * rad, y = Math.sin(a) * rad;\r
                if (!i) sh.moveTo(x, y); else sh.lineTo(x, y);\r
            }\r
            sh.closePath();\r
            starBodyGeo = new THREE.ExtrudeGeometry(sh, {\r
                depth: .2, bevelEnabled: true, bevelSegments: 2, steps: 1,\r
                bevelSize: .035, bevelThickness: .035, curveSegments: 4\r
            });\r
            starBodyGeo.translate(0, 0, -.1);\r
        }\r
\r
        const YEL = 0xffcf1a, BLUE = 0x2f5fd0, WHITE = 0xffffff;\r
        const body = new THREE.Group(); body.position.y = .82; root.add(body);\r
\r
        // thân: ngôi sao 5 cánh dày, mặt trước quay về -z (hướng di chuyển)\r
        body.add(new THREE.Mesh(starBodyGeo, matOf(YEL)));\r
\r
        // ── mặt trước ──\r
        const faceG = new THREE.Group(); body.add(faceG);\r
        const eyeL = ball(.06, 0x3a2416, -.15, .04, -.17, faceG);\r
        eyeL.scale.set(.06, .078, .028);\r
        const eyeR = ball(.06, 0x3a2416, .15, .04, -.17, faceG);\r
        eyeR.scale.set(.06, .078, .028);\r
        ball(.019, WHITE, -.17, .072, -.195, faceG);\r
        ball(.019, WHITE, .13, .072, -.195, faceG);\r
        const browL = cube(.09, .022, .022, 0x3a2416, -.15, .135, -.16, faceG);\r
        browL.rotation.z = .22;\r
        const browR = cube(.09, .022, .022, 0x3a2416, .15, .135, -.16, faceG);\r
        browR.rotation.z = -.22;\r
        const smile = new THREE.Mesh(\r
            new THREE.TorusGeometry(.085, .017, 8, 14, Math.PI),\r
            matOf(0x8a2b2b)\r
        );\r
        smile.position.set(0, -.06, -.16); smile.rotation.z = Math.PI; faceG.add(smile);\r
        const ckL = ball(.05, 0xff9aa8, -.31, -.03, -.145, faceG);\r
        ckL.scale.set(.055, .036, .018);\r
        const ckR = ball(.05, 0xff9aa8, .31, -.03, -.145, faceG);\r
        ckR.scale.set(.055, .036, .018);\r
\r
        // ── mũ tốt nghiệp ──\r
        const cap = new THREE.Group();\r
        cap.position.set(0, .46, 0); cap.rotation.set(-.06, .55, .06); body.add(cap);\r
        const capBase = new THREE.Mesh(cylG, matOf(BLUE));\r
        capBase.scale.set(.17, .12, .17); cap.add(capBase);\r
        cube(.46, .05, .46, BLUE, 0, .09, 0, cap);\r
        ball(.028, 0xa9c4ff, 0, .125, 0, cap);\r
        const tas = new THREE.Mesh(cylG, matOf(0xffb300));\r
        tas.scale.set(.012, .17, .012); tas.position.set(.23, -.02, 0); cap.add(tas);\r
        ball(.032, 0xffb300, .23, .08, 0, cap);\r
        cube(.05, .07, .04, 0xffb300, .23, -.13, 0, cap);\r
\r
        // ── tay + găng trắng ──\r
        const armL = kidArm(body, -.48, -.3, YEL, WHITE);\r
        const armR = kidArm(body, .48, .3, YEL, WHITE);\r
\r
        // ── chân + giày ──\r
        const legL = kidLeg(root, -.16, YEL, BLUE, WHITE);\r
        const legR = kidLeg(root, .16, YEL, BLUE, WHITE);\r
\r
        // ── ba lô sau lưng (nhìn thấy khi camera ở phía sau) ──\r
        cube(.42, .44, .16, BLUE, 0, -.02, .2, body);\r
        cube(.24, .18, .05, 0xf59a1e, 0, -.12, .29, body);\r
        cube(.08, .06, .06, YEL, 0, -.12, .32, body);\r
\r
        const shadow = new THREE.Mesh(\r
            new THREE.CircleGeometry(.38, 20),\r
            new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false })\r
        );\r
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; root.add(shadow);\r
\r
        const kid = { root, body, face: 0, isStar: true, baseY: .82, legL, legR, armL, armR };\r
        if (name) {\r
            const n = sign(name, "#ffffff", 46, 512, 96, .44);\r
            n.position.set(0, 1.88, 0); root.add(n);\r
        }\r
        return kid;\r
    }\r
    /* Tay: group ở vai, cánh tay vàng + găng trắng; trả group để pose xoay. */\r
    function kidArm(body, x, tilt, YEL, WHITE) {\r
        const g2 = new THREE.Group();\r
        g2.position.set(x, 0, 0); g2.rotation.z = tilt; body.add(g2);\r
        const arm = new THREE.Mesh(cylG, matOf(YEL));\r
        arm.scale.set(.062, .26, .062); arm.position.y = -.13; g2.add(arm);\r
        ball(.085, WHITE, 0, -.28, 0, g2);\r
        return g2;\r
    }\r
    /* Chân: group ở hông, ống chân vàng + giày xanh đế trắng. */\r
    function kidLeg(root, x, YEL, BLUE, WHITE) {\r
        const g2 = new THREE.Group();\r
        g2.position.set(x, .42, 0); root.add(g2);\r
        const leg = new THREE.Mesh(cylG, matOf(YEL));\r
        leg.scale.set(.07, .3, .07); leg.position.y = -.15; g2.add(leg);\r
        cube(.2, .12, .3, BLUE, 0, -.34, -.03, g2);\r
        cube(.21, .05, .31, WHITE, 0, -.415, -.03, g2);\r
        return g2;\r
    }\r
    function pose(kid, t, mv) {\r
        const a = Math.min(1, .2 + mv), s = Math.sin(t);\r
        if (kid.isStar) {\r
            // nhún theo nhịp bước, thân lắc nhẹ, tay chân đưa qua lại\r
            kid.body.position.y = kid.baseY + Math.abs(s) * .06 * a;\r
            kid.body.rotation.z = s * .05 * a;\r
            kid.body.rotation.y = s * .06 * a;\r
            kid.legL.rotation.x = s * a * .8; kid.legR.rotation.x = -s * a * .8;\r
            kid.armL.rotation.x = -s * a * .7; kid.armR.rotation.x = s * a * .7;\r
            return;\r
        }\r
        kid.legL.rotation.x = s * a; kid.legR.rotation.x = -s * a;\r
        kid.armL.rotation.x = -s * a * .8; kid.armR.rotation.x = s * a * .8;\r
        kid.body.position.y = .62 + Math.abs(Math.cos(t)) * .04 * a;\r
    }\r
    function place(kid, x2, y2, face) {\r
        kid.root.position.set(xOf(x2), 0, zOf(y2));\r
        kid.root.rotation.y = face;\r
    }\r
    function putKid(o, maker) {\r
        if (!o._kid) o._kid = maker();\r
        if (!o._kid.added) { kids.add(o._kid.root); o._kid.added = true; }\r
        return o._kid;\r
    }\r
    function hideKid(o) {\r
        if (o && o._kid && o._kid.added) { kids.remove(o._kid.root); o._kid.added = false; }\r
    }\r
\r
    let player = null, playerKey = "";\r
    const teacherObj = {};\r
\r
    function syncKids(force) {\r
        const key = S.col + "|" + S.hat + "|" + playerName;\r
        if (!player || key !== playerKey) {\r
            if (player) kids.remove(player.root);\r
            player = makeStarPlayer(playerName);\r
            playerKey = key;\r
            kids.add(player.root);\r
        }\r
        if (!force) return;\r
        npcs.forEach(n => { n._kid = null; });\r
        studs.forEach(s => { s._kid = null; });\r
        teacherObj._kid = null;\r
    }\r
\r
    function updateKids() {\r
        npcs.forEach((n) => {\r
            if (n.sc !== sc) return hideKid(n);\r
            const k = putKid(n, () => makeKid(hexOf(n.c), n.h, n.n));\r
            place(k, n.x, n.y, Math.atan2(-(n.tx - n.x), -(n.ty - n.y)));\r
            pose(k, tt * 9 + n.x * .1, n.mv);\r
        });\r
        if (sc === "room") {\r
            studs.forEach((s) => {\r
                if (!s.on) return hideKid(s);\r
                const k = putKid(s, () => makeKid(hexOf(s.c), "", s.n));\r
                place(k, s.x, s.y + 34, 0);                  // quay lên bảng\r
                k.legL.rotation.x = k.legR.rotation.x = 1.2; // ngồi\r
                k.armL.rotation.x = k.armR.rotation.x = .9;\r
            });\r
            const info = RM[rk];\r
            const t = putKid(teacherObj, () => makeKid(hexOf(info.c), "🎓", info.t));\r
            place(t, 500, 226, Math.PI);                     // giáo viên quay ra lớp\r
            t.root.position.y = .34;                         // đứng trên bục giảng\r
        } else {\r
            studs.forEach(hideKid);\r
            hideKid(teacherObj);\r
        }\r
\r
        const vx = me.dx || 0, vy = me.dy || 0;\r
        const spd = Math.hypot(vx, vy);\r
        if (spd > .04) player.face = Math.atan2(-vx, -vy);\r
        place(player, me.x, me.y, player.face);\r
        pose(player, me.t * 1.4 + tt * 4, me.mv);\r
\r
        // hoa nhiệm vụ 🌸 hiện ngoài sân\r
        if (sc === "out") {\r
            flowers.forEach((f) => {\r
                if (!f._s) { f._s = emojiSprite("🌸", .7); flowerG.add(f._s); }\r
                f._s.position.set(xOf(f.x), .55 + Math.sin(tt * 3 + f.x) * .08, zOf(f.y));\r
            });\r
            for (let i = flowerG.children.length - 1; i >= 0; i--) {\r
                const c = flowerG.children[i];\r
                if (flowers.some(f => f._s === c)) continue;\r
                if (c.material && c.material.map) c.material.map.dispose();\r
                flowerG.remove(c);\r
            }\r
        } else if (flowerG.children.length) {\r
            flowerG.children.forEach(c => { if (c.material && c.material.map) c.material.map.dispose(); });\r
            flowerG.clear();\r
        }\r
    }\r
\r
    /* ══════ máy quay sau vai ══════ */\r
    let yaw = 0, yawT = 0, pit = .34, dist = 4.3, drag = 0, dragId = null, dragX = 0, settled = false;\r
    stage.addEventListener("pointerdown", (e) => {\r
        if (open_ || e.button) return;\r
        dragId = e.pointerId; dragX = e.clientX;\r
        try { stage.setPointerCapture(dragId); } catch (err) { }\r
    });\r
    stage.addEventListener("pointermove", (e) => {\r
        if (e.pointerId !== dragId) return;\r
        yawT -= (e.clientX - dragX) * .006; dragX = e.clientX; drag = 1.2;\r
    });\r
    const endDrag = (e) => { if (e.pointerId === dragId) dragId = null; };\r
    stage.addEventListener("pointerup", endDrag);\r
    stage.addEventListener("pointercancel", endDrag);\r
\r
    function resize() {\r
        const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);\r
        renderer.setSize(w, h);\r
        camera.aspect = w / h; camera.fov = w < h ? 68 : 58;\r
        camera.updateProjectionMatrix();\r
    }\r
    addEventListener("resize", resize);\r
    resize();\r
\r
    /* ══════ đổi cảnh ══════ */\r
    function enter() {\r
        WW = D[sc][0]; WH = D[sc][1];\r
        clearGroup(props); clearGroup(marks); clearGroup(flowerG); clearGroup(kids);\r
        if (sc === "out") buildOut();\r
        else if (sc === "can") buildCanteen();\r
        else if (sc === "hall") buildHall(1);\r
        else if (sc === "hall2") buildHall(2);\r
        else buildRoom(rk);\r
        buildMarks();\r
        player = null; playerKey = "";\r
        npcs.forEach(n => { n._kid = null; });\r
        studs.forEach(s => { s._kid = null; });\r
        teacherObj._kid = null;\r
        flowers.forEach(f => { f._s = null; });\r
        settled = false; yawT = yaw;\r
        syncKids(true);\r
    }\r
\r
    const camTarget = new THREE.Vector3();\r
    const camWant = new THREE.Vector3();\r
    function frame(dt) {\r
        syncKids(false);   // bé đổi áo/mũ trong Cửa hàng là tạo hình đổi theo\r
        updateKids();\r
\r
        const spd = Math.hypot(me.dx || 0, me.dy || 0);\r
        if (spd > .08 && !dragId) yawT = Math.atan2(-(me.dx || 0), -(me.dy || 0));\r
        drag = Math.max(0, drag - dt);\r
        const ease = drag || dragId ? 10 : (spd > .08 ? 3.2 : 1.1);\r
        yaw += Math.atan2(Math.sin(yawT - yaw), Math.cos(yawT - yaw)) * Math.min(1, dt * ease);\r
\r
        const px = xOf(me.x), pz = zOf(me.y);\r
        // Màn hình rộng: lệch cả camera lẫn điểm nhìn sang trái một chút để\r
        // nhân vật + nhãn tên nằm lệch về phía phải, không bị bảng Nhiệm vụ\r
        // ở góc trái che (hướng nhìn và khoảng cách sau lưng giữ nguyên).\r
        const off = (typeof W !== "undefined" && W >= 1000) ? .45 : 0;\r
        const ox = -off * Math.cos(yaw), oz = off * Math.sin(yaw);\r
        camTarget.set(px + ox, 1.25, pz + oz);\r
        const cp = Math.cos(pit) * dist;\r
        camWant.set(px + ox + Math.sin(yaw) * cp, 1.25 + Math.sin(pit) * dist, pz + oz + Math.cos(yaw) * cp);\r
        if (!settled) { camera.position.copy(camWant); settled = true; }\r
        else camera.position.lerp(camWant, Math.min(1, dt * 8));\r
        camera.lookAt(camTarget);\r
\r
        marks.children.forEach((m, i) => {\r
            m.position.y = (m.userData.y || 1.5) + Math.sin(tt * 2 + i) * .06;\r
        });\r
        renderer.render(scene, camera);\r
    }\r
\r
    /* ══════ lớp vẽ 2D phủ trên: chữ +x, đồng hồ hái hoa, tối màn ══════ */\r
    const pv = new THREE.Vector3();\r
    function project(x2, y2, up) {\r
        pv.set(xOf(x2), up || 0, zOf(y2));\r
        pv.project(camera);\r
        if (pv.z > 1) return null;\r
        return { x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H };\r
    }\r
    function overlay() {\r
        g.setTransform(dpr, 0, 0, dpr, 0, 0);\r
        g.clearRect(0, 0, W, H);\r
        ft.forEach((f) => {\r
            const p = project(f.x, f.y, 1.7);\r
            if (!p) return;\r
            g.globalAlpha = Math.min(1, f.t);\r
            tx(f.s, p.x, p.y - (1.4 - f.t) * 40, 18, "#ffd23f", "rgba(0,0,0,.7)");\r
            g.globalAlpha = 1;\r
        });\r
        // Chỉ đường nhiệm vụ (QG do js/world.js tính mỗi khung): chiếu điểm\r
        // cần tới lên màn hình — trong khung thì vẽ ▼ nhún + nhãn, ngoài\r
        // khung thì vẽ mũi tên cam ở mép màn hình chỉ hướng.\r
        if (typeof QG !== "undefined" && QG) {\r
            const bob = Math.sin(tt * 4) * 8;\r
            const p = project(QG.x, QG.y, 1.1);\r
            if (p && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40) {\r
                g.font = "900 34px Arial"; g.textAlign = "center"; g.textBaseline = "middle";\r
                g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.45)";\r
                g.strokeText("▼", p.x, p.y - 30 + bob);\r
                g.fillStyle = "#ffb300"; g.fillText("▼", p.x, p.y - 30 + bob);\r
                tx(QG.label, p.x, p.y - 68 + bob, 15, "#fff", "rgba(0,0,0,.65)");\r
            } else {\r
                const c = project(me.x, me.y, 1) || { x: W / 2, y: H / 2 };\r
                const gx = p ? p.x : (c.x + (QG.x >= me.x ? 320 : -320));\r
                const gy = p ? p.y : (c.y + 320);\r
                const ang = Math.atan2(gy - c.y, gx - c.x);\r
                const ex = Math.max(46, Math.min(W - 46, gx)), ey = Math.max(100, Math.min(H - 46, gy));\r
                g.save(); g.translate(ex, ey); g.rotate(ang);\r
                g.fillStyle = "#ff9800"; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill();\r
                g.fillStyle = "#fff"; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -8); g.lineTo(-7, 8); g.closePath(); g.fill();\r
                g.restore();\r
            }\r
        }\r
        if (ftime > 0) tx("⏱ " + Math.ceil(ftime) + "s  🌸 còn " + flowers.length, W / 2, 90, 20, "#fff", "rgba(0,0,0,.6)");\r
        const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .75);\r
        v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(40,30,80,.16)");\r
        g.fillStyle = v; g.fillRect(0, 0, W, H);\r
        if (fade > 0) { g.fillStyle = "rgba(0,0,0," + fade + ")"; g.fillRect(0, 0, W, H); }\r
    }\r
\r
    enter();\r
    if (DEBUG3D) window.__w3 = {\r
        scene, camera, props, marks, kids, renderer,\r
        get player() { return player; }, get yaw() { return yaw; }, get pit() { return pit; },\r
        get dist() { return dist; }, get world() { return [WW, WH]; }, xOf, zOf,\r
    };\r
    return { yaw: () => yaw, frame, overlay, enter, get ok() { return true; } };\r
}\r
`,F=`@import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;600;700;800&display=swap');

/* ══════════════════════════════════════════════════════════
   TRƯỜNG VUI VẺ — giao diện HUD / hộp thoại
   ══════════════════════════════════════════════════════════ */
* { box-sizing: border-box; -webkit-user-select: none; user-select: none; touch-action: none; }
html, body {
  margin: 0; height: 100%; overflow: hidden;
  background: #eaf6ff;
  font-family: 'Quicksand', system-ui, -apple-system, sans-serif;
  color: #24324a;
}
canvas { display: block; width: 100%; height: 100%; }

#gl { position: fixed; inset: 0; z-index: 0; background: linear-gradient(180deg, #bfe9ff, #e8f7d8); }
#c  { position: fixed; inset: 0; z-index: 1; pointer-events: none; }

/* ── HUD ───────────────────────────────────────────────── */
#hud-top {
  position: fixed; z-index: 3;
  top: calc(8px + env(safe-area-inset-top, 0px));
  left: 8px; right: 8px;
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 8px; flex-wrap: wrap;
  pointer-events: none;
}
.hud-group { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; pointer-events: none; }
.hud-left { flex: 0 1 auto; }
.hud-center { flex: 1 1 auto; justify-content: center; }
.hud-right { flex: 0 1 auto; justify-content: flex-end; }

.pill {
  position: relative; z-index: 3;
  display: inline-flex; align-items: center; gap: 8px;
  background: rgba(255, 255, 255, .78);
  backdrop-filter: blur(14px) saturate(1.3);
  -webkit-backdrop-filter: blur(14px) saturate(1.3);
  border: 1.5px solid rgba(255, 255, 255, .85);
  border-radius: 18px;
  padding: 7px 13px;
  color: #26344d;
  font-weight: 800;
  font-size: 13.5px;
  line-height: 1.15;
  box-shadow: 0 8px 22px rgba(35, 70, 120, .16), inset 0 1px 0 rgba(255,255,255,.9);
  pointer-events: auto;
  transition: transform .18s ease, box-shadow .18s ease;
}
.pill:hover { transform: translateY(-1px); box-shadow: 0 10px 26px rgba(35, 70, 120, .2); }

#lv { min-width: 138px; flex-direction: column; align-items: stretch; gap: 4px; }
#lvt { font-size: 12.5px; letter-spacing: .2px; }
#bar, #bar2 {
  height: 8px; border-radius: 999px; overflow: hidden;
  background: rgba(30, 50, 90, .14);
  box-shadow: inset 0 1px 2px rgba(0,0,0,.12);
}
#bar i {
  display: block; height: 100%; width: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, #ffd23f, #ff9f43);
  transition: width .35s ease;
}
#cur { gap: 10px; font-size: 14px; }
#cur span { white-space: nowrap; }
#petHud {
  background: linear-gradient(135deg, #fff8e1, #ffe0b2);
  border-color: #ffcc80;
  color: #8d4b00;
  cursor: pointer;
  font-size: 12.5px;
}
#en {
  min-width: 154px; flex-direction: column; align-items: stretch; gap: 4px;
  background: linear-gradient(135deg, rgba(232,255,238,.9), rgba(255,255,255,.8));
  border-color: #b9efc8;
  font-size: 12px;
}
#en #eni {
  display: block; height: 100%; width: 0;
  background: linear-gradient(90deg, #5be37d, #2fa864);
  border-radius: 999px;
  transition: width .3s ease;
}
#loc {
  background: linear-gradient(135deg, rgba(227,242,253,.94), rgba(255,255,255,.82));
  border-color: #bbdefb;
  color: #0d47a1;
  font-size: 12.5px;
}
#clk { font-size: 12px; color: #455a64; }

/* Nút hành động */
#hud-actions {
  position: fixed; z-index: 3;
  top: calc(64px + env(safe-area-inset-top, 0px));
  left: 8px; right: 8px;
  display: flex; flex-wrap: wrap; justify-content: center; gap: 7px;
  pointer-events: none;
}
#cfg, #sched, #quit, #btn-garden, #btn-pet, #btn-canteen {
  position: relative; z-index: 3;
  border: none; border-radius: 999px;
  padding: 8px 14px;
  background: linear-gradient(180deg, #33436b, #22304f);
  color: #fff; font-family: inherit;
  font-weight: 800; font-size: 12.5px;
  cursor: pointer; pointer-events: auto;
  box-shadow: 0 5px 14px rgba(20, 35, 70, .28), inset 0 1px 0 rgba(255,255,255,.22);
  transition: transform .16s ease, box-shadow .16s ease, background .16s ease;
}
#cfg:hover, #sched:hover, #quit:hover, #btn-garden:hover, #btn-pet:hover, #btn-canteen:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(20, 35, 70, .32), inset 0 1px 0 rgba(255,255,255,.22);
}
#btn-garden { background: linear-gradient(180deg, #7cd06a, #4fae45); }
#btn-pet    { background: linear-gradient(180deg, #ffbe5c, #f08b1d); }
#btn-canteen{ background: linear-gradient(180deg, #ff9b7a, #e8613e); }
#quit       { background: linear-gradient(180deg, #8494b8, #5d6d91); }

/* Nhiệm vụ */
#qp {
  top: calc(108px + env(safe-area-inset-top, 0px));
  right: 8px;
  width: min(250px, 46vw);
  max-height: 34vh;
  overflow: auto;
  display: block;
  align-items: stretch;
  border-radius: 16px;
  padding: 9px 12px;
  font-size: 11.5px;
  font-weight: 700;
  line-height: 1.55;
  color: #37474f;
  background: linear-gradient(135deg, rgba(255,253,245,.92), rgba(255,255,255,.78));
  border-color: #ffe0b2;
}
#qp b { color: #e65100; font-size: 12px; }
#qp::-webkit-scrollbar { width: 5px; }
#qp::-webkit-scrollbar-thumb { background: #ffcc80; border-radius: 99px; }

/* Thẻ nhiệm vụ hiện tại: đầu thẻ + điểm nhiệm vụ + thanh tiến độ + đích đến */
.qp-head {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 12px; font-weight: 800; color: #4e342e;
  border-bottom: 1px dashed #ffcc80; padding-bottom: 5px; margin-bottom: 6px;
}
.qp-pts {
  background: linear-gradient(180deg, #ffb300, #fb8c00); color: #fff;
  border-radius: 99px; padding: 1px 9px; font-size: 11px; font-weight: 800;
  box-shadow: 0 2px 6px rgba(251, 140, 0, .45); white-space: nowrap;
}
.qp-cur { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
.qp-cnt { color: #fb8c00; font-weight: 800; white-space: nowrap; }
.qp-bar {
  height: 7px; border-radius: 99px; background: #ffe0b2;
  overflow: hidden; margin: 5px 0 4px;
}
.qp-bar i {
  display: block; height: 100%; border-radius: 99px;
  background: linear-gradient(90deg, #ffb300, #fb8c00);
  transition: width .35s ease;
}
.qp-dest { color: #2e7d32; font-size: 11px; font-weight: 800; margin-bottom: 5px; }
.qp-list { color: #607d8b; font-size: 10.5px; line-height: 1.5; }

/* ── Joystick ──────────────────────────────────────────── */
#joy {
  position: fixed; z-index: 4;
  left: calc(24px + env(safe-area-inset-left, 0px));
  bottom: calc(26px + env(safe-area-inset-bottom, 0px));
  width: 124px; height: 124px; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), rgba(255,255,255,.18));
  border: 2px solid rgba(255,255,255,.6);
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 24px rgba(20, 40, 80, .18), inset 0 1px 0 rgba(255,255,255,.8);
}
#knob {
  position: absolute; left: 37px; top: 37px; width: 50px; height: 50px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ffffff, #dce9ff);
  box-shadow: 0 5px 12px rgba(20, 40, 80, .28), inset 0 1px 0 #fff;
}

/* ── Toast & Modal ─────────────────────────────────────── */
#toast {
  position: fixed; z-index: 9;
  top: 26%; left: 50%; transform: translateX(-50%);
  max-width: min(560px, 88vw);
  background: linear-gradient(135deg, #fffdf5, #fff3d6);
  color: #2b3a55;
  padding: 13px 22px;
  border-radius: 18px;
  border: 2px solid #ffe0b2;
  font-weight: 800; font-size: 14px; line-height: 1.4;
  text-align: center;
  box-shadow: 0 14px 34px rgba(30, 50, 90, .24);
  display: none;
  animation: toastIn .28s ease both;
}
@keyframes toastIn { from { opacity: 0; transform: translate(-50%, 10px) scale(.96); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }

#modal {
  position: fixed; z-index: 6; inset: 0;
  background: rgba(20, 32, 60, .52);
  backdrop-filter: blur(4px);
  display: none; align-items: center; justify-content: center;
  padding: 12px;
}
#modal { animation: fadeIn .18s ease both; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

#box {
  position: relative;
  background: linear-gradient(180deg, #fffef9, #fff8e8);
  color: #26344d;
  border: 2px solid #ffe4b8;
  border-radius: 26px;
  padding: 20px 22px 18px;
  width: min(680px, 100%);
  max-height: 92vh;
  overflow: auto;
  text-align: center;
  box-shadow: 0 26px 60px rgba(15, 30, 60, .3), inset 0 1px 0 #fff;
  animation: boxIn .24s cubic-bezier(.2, .9, .3, 1.2) both;
}
@keyframes boxIn { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
#box::-webkit-scrollbar { width: 8px; }
#box::-webkit-scrollbar-thumb { background: #ffd699; border-radius: 99px; }
#box h2 {
  margin: 0 0 12px;
  font-size: 21px;
  font-weight: 800;
  color: #d35400;
  letter-spacing: .2px;
}
#box p { font-size: 13.5px; line-height: 1.5; margin: 7px 0; color: #4a5a72; }
#box code { background: #eef4ff; color: #1d4ed8; border-radius: 6px; padding: 1px 5px; font-size: 12px; }
#box b { color: #2b3a55; }

/* Nút trong hộp thoại */
.btn {
  border: none;
  border-radius: 15px;
  padding: 11px 20px;
  margin: 4px;
  background: linear-gradient(180deg, #58b7ff, #2f86e8);
  color: #fff;
  font-family: inherit;
  font-weight: 800;
  font-size: 14px;
  cursor: pointer;
  box-shadow: 0 4px 0 #1c63b3, 0 8px 16px rgba(47, 134, 232, .24);
  transition: transform .12s ease, box-shadow .12s ease, filter .12s ease;
}
.btn:hover { filter: brightness(1.04); transform: translateY(-1px); }
.btn:active { transform: translateY(3px); box-shadow: 0 1px 0 #1c63b3; }

/* Câu hỏi & đáp án */
.q {
  font-size: 20px;
  font-weight: 800;
  color: #24324a;
  background: linear-gradient(135deg, #eef7ff, #e3f2fd);
  border: 2px solid #bbdefb;
  border-radius: 18px;
  padding: 14px 16px;
  margin: 10px 0 14px;
  line-height: 1.35;
}
.opts { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin: 0 0 8px; }
.opt {
  border: 2px solid #dbe6ff;
  border-radius: 15px;
  padding: 13px 14px;
  background: linear-gradient(180deg, #ffffff, #f6f9ff);
  color: #26344d;
  font-family: inherit;
  font-size: 15px;
  font-weight: 800;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 3px 0 #d3dff5;
  transition: transform .12s ease, border-color .12s ease, background .12s ease;
}
.opt:hover { transform: translateY(-2px); border-color: #90caf9; background: #f2f8ff; }
.opt:active { transform: translateY(1px); box-shadow: none; }
.opt.ok {
  background: linear-gradient(180deg, #d8f5dd, #b8ecc4);
  border-color: #57c46a;
  color: #146c2e;
  box-shadow: 0 3px 0 #8fd49d;
}
.opt.no {
  background: linear-gradient(180deg, #ffe1e1, #ffc9c9);
  border-color: #ef5350;
  color: #9b1c1c;
  box-shadow: 0 3px 0 #f3a5a5;
}

/* Đồ trong cửa hàng */
.item {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  min-width: 54px; min-height: 44px;
  margin: 4px; padding: 7px 11px;
  border-radius: 14px;
  border: 2px solid #e1e9ff;
  background: #fff;
  font-size: 13px; font-weight: 800;
  cursor: pointer;
  box-shadow: 0 3px 0 #dbe4f7;
  transition: transform .12s ease, border-color .12s ease;
}
.item:hover { transform: translateY(-2px); border-color: #90caf9; }
.item.own { border-color: #a5d6a7; background: #f1f8e9; }
.item.eq { outline: 2px solid #ffb300; background: #fff8e1; }

/* ── NPC chat ──────────────────────────────────────────── */
#npcchat {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  width: min(520px, 92%);
  background: linear-gradient(135deg, #fffdf5, #fff6e6);
  color: #26344d;
  border: 2px solid #ffe0b2;
  border-radius: 20px;
  padding: 11px 14px;
  display: none; align-items: flex-start; gap: 10px;
  box-shadow: 0 14px 34px rgba(20, 40, 80, .22);
  z-index: 5;
}
#npcchat.on { display: flex; }
#npcav {
  width: 46px; height: 46px; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff, #ffe3c2);
  display: flex; align-items: center; justify-content: center;
  font-size: 26px; flex: none;
  border: 3px solid #ff7a59;
  box-shadow: 0 3px 8px rgba(255, 122, 89, .3);
}
.npcbody { flex: 1; min-width: 0; }
#npcname { font-weight: 800; font-size: 13px; color: #c4502f; }
#npcmsg { font-size: 13.5px; line-height: 1.45; margin: 3px 0 7px; }
#npcrep { display: flex; flex-wrap: wrap; gap: 6px; }
#npcrep button {
  border: none; border-radius: 12px; padding: 7px 12px;
  font-family: inherit; font-size: 12.5px; font-weight: 800;
  background: #e8f0ff; color: #26344d;
  box-shadow: 0 2px 0 #b9c8ee; cursor: pointer;
}
#npcrep button:active { transform: translateY(2px); box-shadow: none; }
#npcrep button.end { background: #ffd23f; box-shadow: 0 2px 0 #c9a200; }

/* ── Bell ──────────────────────────────────────────────── */
#bell {
  position: fixed; top: calc(150px + env(safe-area-inset-top, 0px)); left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(180deg, #ff8a65, #f4511e);
  color: #fff; border-radius: 16px; padding: 7px 15px;
  font-weight: 800; font-size: 13px;
  display: none; z-index: 3;
  box-shadow: 0 5px 0 #bf360c, 0 10px 22px rgba(244, 81, 30, .28);
}

/* ── Bảng thời khóa biểu ───────────────────────────────── */
.ttab { width: 100%; border-collapse: collapse; font-size: 13px; margin: 10px 0; text-align: left; }
.ttab th, .ttab td { padding: 7px 9px; border-bottom: 1px solid #ffe9c7; }
.ttab th { color: #e65100; font-size: 12px; text-transform: uppercase; letter-spacing: .4px; }
.ttab tr.now { background: #fff3c4; font-weight: 800; }
.ttab tr.next { background: #e8f6ff; }
.ttab .tag { display: inline-block; padding: 2px 8px; border-radius: 10px; background: #e8f0ff; font-size: 11px; font-weight: 800; }
.ttab .tag.exam { background: #ffe0d6; color: #b23c17; }

/* ── Textarea (Cài đặt dữ liệu) ────────────────────────── */
textarea {
  width: 100%; height: 210px;
  font: 11.5px/1.45 ui-monospace, Menlo, Consolas, monospace;
  user-select: text; touch-action: auto;
  border-radius: 14px; border: 2px solid #dbe6ff;
  background: #fbfdff; color: #26344d;
  padding: 10px; text-align: left;
  outline: none;
}
textarea:focus { border-color: #90caf9; box-shadow: 0 0 0 3px rgba(144, 202, 249, .25); }
#er { color: #c0392b; font-weight: 800; font-size: 13px; min-height: 18px; }

/* ── Nhà ăn ────────────────────────────────────────────── */
.canteen-wrap { text-align: left; display: flex; flex-direction: column; gap: 10px; }
.canteen-hero {
  display: flex; align-items: center; gap: 12px;
  background: linear-gradient(135deg, #fff3e0, #ffe0b2);
  border: 2px solid #ffb74d;
  border-radius: 20px; padding: 12px 14px;
  box-shadow: 0 8px 20px rgba(255, 152, 0, .14);
}
.canteen-hero-icon {
  width: 58px; height: 58px; flex: none;
  border-radius: 18px;
  display: grid; place-items: center;
  font-size: 32px;
  background: #fff;
  border: 2px solid #ffcc80;
  box-shadow: 0 4px 10px rgba(255, 152, 0, .2);
}
.canteen-title { font-weight: 900; font-size: 17px; color: #e65100; letter-spacing: .3px; }
.canteen-sub { font-size: 11.5px; font-weight: 700; color: #6d4c41; }
.canteen-wallet {
  margin-left: auto; text-align: right;
  font-weight: 900; font-size: 14px; color: #bf360c;
  background: #fff; border: 1.5px solid #ffcc80;
  border-radius: 14px; padding: 7px 10px;
  white-space: nowrap;
}
.canteen-wallet small { font-size: 10.5px; color: #558b2f; font-weight: 800; }
.canteen-section-title {
  font-weight: 900; font-size: 13px; color: #e65100;
  margin: 4px 2px 0;
}
.canteen-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.canteen-card {
  display: flex; align-items: center; gap: 9px;
  border: 1.5px solid #ffe0b2;
  background: #fffdf5;
  border-radius: 16px; padding: 9px 10px;
  font-family: inherit; text-align: left; cursor: pointer;
  transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
}
.canteen-card:hover { transform: translateY(-2px); border-color: #ffb74d; box-shadow: 0 8px 16px rgba(255, 152, 0, .16); }
.canteen-card.pet { border-color: #c8e6c9; background: #f9fff8; }
.canteen-card.pet:hover { border-color: #81c784; box-shadow: 0 8px 16px rgba(76, 175, 80, .16); }
.canteen-card-icon { font-size: 25px; flex: none; }
.canteen-card-body { flex: 1; min-width: 0; }
.canteen-card-body b { display: block; font-size: 12.5px; color: #4e342e; }
.canteen-card-body small { display: block; font-size: 10.5px; color: #8d6e63; font-weight: 700; }
.canteen-card-body em { display: block; font-style: normal; font-size: 10.5px; color: #2e7d32; font-weight: 800; margin-top: 1px; }
.canteen-price {
  flex: none; font-size: 11.5px; font-weight: 900; color: #e65100;
  background: #fff3e0; border-radius: 999px; padding: 3px 8px;
}
.canteen-note {
  font-size: 11px; font-weight: 700; line-height: 1.45;
  color: #5d4037;
  background: #fff8e1;
  border: 1.5px dashed #ffcc80;
  border-radius: 14px;
  padding: 8px 11px;
}

/* ── Thông báo xoay ngang ──────────────────────────────── */
#rot {
  position: fixed; inset: 0; background: linear-gradient(160deg, #1f2b46, #0e1628);
  color: #fff; display: none; align-items: center; justify-content: center;
  font-size: 21px; font-weight: 800; text-align: center; padding: 24px; z-index: 10;
}

/* ── Responsive ────────────────────────────────────────── */
@media (max-width: 760px) {
  #hud-top { gap: 6px; }
  .pill { padding: 6px 10px; font-size: 12px; border-radius: 15px; }
  #lv { min-width: 118px; }
  #en { min-width: 128px; }
  #cur { font-size: 12.5px; }
  #petHud { font-size: 11px; }
  #hud-actions { top: calc(112px + env(safe-area-inset-top, 0px)); gap: 5px; }
  #cfg, #sched, #quit, #btn-garden, #btn-pet, #btn-canteen { padding: 7px 10px; font-size: 11.5px; }
  #qp { top: auto; bottom: calc(160px + env(safe-area-inset-bottom, 0px)); right: 8px; max-height: 24vh; width: min(210px, 44vw); font-size: 10.5px; }
  #box { padding: 16px 14px; border-radius: 22px; }
  #box h2 { font-size: 18px; }
  .q { font-size: 17px; }
  .opts { grid-template-columns: 1fr; }
  .canteen-grid { grid-template-columns: 1fr; }
  #joy { width: 108px; height: 108px; }
  #knob { left: 32px; top: 32px; width: 44px; height: 44px; }
}

@media (max-width: 420px) {
  .hud-center { order: 3; flex-basis: 100%; justify-content: center; }
  #hud-actions { top: calc(142px + env(safe-area-inset-top, 0px)); }
}

@media (orientation: portrait) {
  #rot { display: flex; }
}
`,I=e(t(),1),L=`edu_school_coin_reward_v1`,R=100,te=60,z=/^(quest:|highscore:|perfect:)/;function B(){let e=new Date,t=e=>String(e).padStart(2,`0`);return`${e.getFullYear()}-${t(e.getMonth()+1)}-${t(e.getDate())}`}function V(){try{let e=JSON.parse(localStorage.getItem(L)||`null`);if(e&&e.date===B()&&Number.isFinite(e.granted))return e}catch{}return{date:B(),granted:0}}function H(e){try{localStorage.setItem(L,JSON.stringify(e))}catch{}}async function U(e,t=``){let n=Math.round(Number(e)),a=e=>({granted:!1,amount:n||0,code:e,cap:R,today:V().granted});if(!Number.isInteger(n)||n<=0||n>te||!z.test(String(t)))return a(`invalid`);if(!i()?.token)return a(`noauth`);let o=V();if(o.granted+n>R)return a(`cap`);try{await r.addCoins(n)}catch{return a(`offline`)}return o.granted+=n,H(o),{granted:!0,amount:n,code:`ok`,cap:R,today:o.granted}}var W=`<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Trường Vui Vẻ</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head><body>
<div id="gl"></div>
<canvas id="c"></canvas>
<div id="hud-top">
  <div class="hud-group hud-left">
    <div class="pill" id="lv"><span id="lvt"></span><div id="bar"><i></i></div></div>
    <div class="pill" id="clk">🕒 --:--</div>
  </div>
  <div class="hud-group hud-center">
    <div class="pill" id="en">⚡ Năng lượng<div id="bar2"><i id="eni"></i></div></div>
    <div class="pill" id="loc"></div>
  </div>
  <div class="hud-group hud-right">
    <div class="pill" id="cur"><span id="coin"></span><span id="gem"></span></div>
    <div class="pill" id="petHud">🐾 Thú cưng</div>
  </div>
</div>
<div id="hud-actions">
  <button id="sched" type="button">📅 Thời khóa biểu</button>
  <button id="btn-garden" type="button">🌸 Vườn trường</button>
  <button id="btn-pet" type="button">🐾 Thú cưng</button>
  <button id="btn-canteen" type="button">🍔 Nhà ăn</button>
  <button id="cfg" type="button">⚙️ Cài đặt</button>
  <button id="quit" type="button">← Thoát</button>
</div>
<div class="pill" id="qp"></div>
<div id="bell"></div>
<div id="joy"><div id="knob"></div></div>
<div id="npcchat"><div id="npcav">🙂</div><div class="npcbody"><div id="npcname"></div><div id="npcmsg"></div><div id="npcrep"></div></div></div>
<div id="fd" style="position:fixed;inset:0;background:#000;opacity:0;pointer-events:none"></div><div id="toast"></div>
<div id="modal"><div id="box"></div></div>
<div id="rot">📱 Hãy xoay ngang điện thoại để chơi nhé!</div>

<!-- Thứ tự nạp file quan trọng: file sau dùng biến/hàm của file trước -->
<script src="js/core.js"><\/script>
<script src="data/questions.js"><\/script>
<script src="data/schedule.js"><\/script>
<script src="js/schedule.js"><\/script>
<script src="js/state.js"><\/script>
<script src="js/config.js"><\/script>
<script src="js/data.js"><\/script>
<script src="js/questions.js"><\/script>
<script src="js/ui.js"><\/script>
<script src="js/activities.js"><\/script>
<script src="js/garden.js"><\/script>
<script src="js/settings.js"><\/script>
<script src="js/world.js"><\/script>
<script src="js/input.js"><\/script>
<script src="js/characters.js"><\/script>
<script src="js/sync.js"><\/script>
<script src="js/scenes.js"><\/script>
<!-- Thư viện 3D (như Leo Tháp Mây). Không tải được => js/world3d.js trả null
     và js/render.js tự chuyển về lối vẽ 2D cũ, game vẫn chơi được. -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>
<script src="js/world3d.js"><\/script>
<script src="js/render.js"><\/script>
<script src="js/main.js"><\/script>
</body></html>
`,G={useRealTime:!0,simulateTime:null,demoMode:!1,earlyMinutes:5,graceMinutes:10,notifyBeforeMinutes:2,autoEnterClass:!0,allowFreePractice:!0,requireOnTimeForLesson:!0,schoolName:`Trường Vui Vẻ`,timetable:[{day:1,start:`07:30`,end:`08:15`,subject:`math`,type:`lesson`,title:`Toán`},{day:1,start:`08:20`,end:`09:05`,subject:`van`,type:`lesson`,title:`Ngữ văn`},{day:1,start:`09:15`,end:`10:00`,subject:`eng`,type:`lesson`,title:`Tiếng Anh`},{day:1,start:`10:10`,end:`10:55`,subject:`math`,type:`exam`,examId:`thi_toan_1`,title:`Kiểm tra Toán`},{day:2,start:`07:30`,end:`08:15`,subject:`eng`,type:`lesson`,title:`Tiếng Anh`},{day:2,start:`08:20`,end:`09:05`,subject:`math`,type:`lesson`,title:`Toán`},{day:2,start:`09:15`,end:`10:00`,subject:`van`,type:`lesson`,title:`Ngữ văn`},{day:2,start:`10:10`,end:`10:55`,subject:`eng`,type:`exam`,examId:`thi_anh_1`,title:`Bài thi Tiếng Anh`},{day:3,start:`07:30`,end:`08:15`,subject:`van`,type:`lesson`,title:`Ngữ văn`},{day:3,start:`08:20`,end:`09:05`,subject:`eng`,type:`lesson`,title:`Tiếng Anh`},{day:3,start:`09:15`,end:`10:00`,subject:`math`,type:`lesson`,title:`Toán`},{day:3,start:`10:10`,end:`10:55`,subject:`van`,type:`exam`,examId:`thi_van_1`,title:`Bài thi Ngữ văn`},{day:4,start:`07:30`,end:`08:15`,subject:`math`,type:`lesson`,title:`Toán`},{day:4,start:`08:20`,end:`09:05`,subject:`eng`,type:`lesson`,title:`Tiếng Anh`},{day:4,start:`09:15`,end:`10:00`,subject:`van`,type:`lesson`,title:`Ngữ văn`},{day:4,start:`10:10`,end:`10:55`,subject:`sci`,type:`lesson`,title:`Khoa học`},{day:5,start:`07:30`,end:`08:15`,subject:`eng`,type:`lesson`,title:`Tiếng Anh`},{day:5,start:`08:20`,end:`09:05`,subject:`van`,type:`lesson`,title:`Ngữ văn`},{day:5,start:`09:15`,end:`10:00`,subject:`math`,type:`lesson`,title:`Toán`},{day:5,start:`10:10`,end:`10:55`,subject:`math`,type:`exam`,examId:`thi_toan_2`,title:`Kiểm tra Toán giữa tuần`}]},K=n(),q=`school-mission`,J=[`js/core.js`,`data/questions.js`,`data/schedule.js`,`js/schedule.js`,`js/state.js`,`js/config.js`,`js/data.js`,`js/questions.js`,`js/ui.js`,`js/activities.js`,`js/garden.js`,`js/settings.js`,`js/world.js`,`js/input.js`,`js/characters.js`,`js/sync.js`,`js/scenes.js`,`js/world3d.js`,`js/render.js`,`js/main.js`],Y=Object.assign({"../games/school_mission/config.js":m,"../games/school_mission/data/questions.js":h,"../games/school_mission/data/schedule.js":g,"../games/school_mission/js/activities.js":_,"../games/school_mission/js/characters.js":v,"../games/school_mission/js/config.js":y,"../games/school_mission/js/core.js":ee,"../games/school_mission/js/data.js":b,"../games/school_mission/js/garden.js":x,"../games/school_mission/js/input.js":S,"../games/school_mission/js/main.js":C,"../games/school_mission/js/questions.js":w,"../games/school_mission/js/render.js":T,"../games/school_mission/js/scenes.js":E,"../games/school_mission/js/schedule.js":D,"../games/school_mission/js/settings.js":O,"../games/school_mission/js/state.js":k,"../games/school_mission/js/sync.js":A,"../games/school_mission/js/ui.js":j,"../games/school_mission/js/world.js":M,"../games/school_mission/js/world3d.js":N,"../games/school_mission/js/world3d_old.js":P}),X=Object.assign({"../games/school_mission/css/style.css":F});function Z(e,t){let n=`/${t}/`;return Object.fromEntries(Object.entries(e).map(([e,t])=>{let r=e.replace(/\\/g,`/`),i=r.lastIndexOf(n);return[i>=0?r.slice(i+n.length):r.split(`/`).pop(),typeof t==`string`?t:t?.default||``]}))}var Q=Z(Y,`school_mission`),ne=Z(X,`school_mission`);function re(e){return e.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`)}function $(e){return JSON.stringify(e).replace(/</g,`\\u003c`).replace(/>/g,`\\u003e`).replace(/&/g,`\\u0026`).replace(/\u2028/g,`\\u2028`).replace(/\u2029/g,`\\u2029`)}function ie(e,t){let n=null;return Promise.race([Promise.resolve(e).finally(()=>clearTimeout(n)),new Promise((e,r)=>{n=setTimeout(()=>r(Error(`timeout`)),t)})])}function ae(){let e=(0,I.useRef)(null),{user:t,token:n}=s(),[r,i]=(0,I.useState)(null),m=t?.name||t?.fullName||t?.username||`Bạn`;(0,I.useEffect)(()=>{let e=!1;return(async()=>{let t=typeof navigator>`u`||navigator.onLine!==!1,r=null;if(n&&t)try{r=(await ie(a.getGame(q),2500))?.gameState||null}catch{}e||i({savedState:r,playerName:m})})(),()=>{e=!0}},[n,m]),(0,I.useEffect)(()=>{if(n)return u()},[n]),(0,I.useEffect)(()=>{let t=t=>{if(t.source!==e.current?.contentWindow)return;let r=t.data;if(!(!r||typeof r!=`object`)){if(r.type===`quit`)c(`/`);else if(r.type===`school-save`)n&&f(r.data);else if(r.type===`school-ready`)n&&d();else if(r.type===`school-exam-result`)n&&r.data&&o.create({gameId:q,...r.data}).catch(()=>{});else if(r.type===`school-coin`)U(r.data?.amount,r.data?.reason).then(t=>{e.current?.contentWindow?.postMessage({type:`school-coin-result`,data:t},`*`)});else if(r.type===`gq:walletDelta`){let e=Number(r.data?.amount)||0;e!==0&&l(e)}else if(r.type===`gq:walletGet`){let t=p();e.current?.contentWindow?.postMessage({type:`gq:wallet`,coins:t.coins},`*`)}}};return window.addEventListener(`message`,t),()=>window.removeEventListener(`message`,t)},[n]);let h=(0,I.useMemo)(()=>{if(!r)return``;let e=W,t=ne[`css/style.css`]||``;t&&(e=e.replace(/<link[^>]*href=["']css\/style\.css["'][^>]*>/i,()=>`<style>\n${t}\n</style>`));let n=`<script>window.__SCHOOL_INIT__=${$(r)};<\/script>`;e=e.replace(/<head[^>]*>/i,e=>`${e}<base href="/educational-games/">`),e=e.replace(/<script\s+src=["']js\/core\.js["']\s*><\/script>/i,e=>`${n}\n${e}`);for(let t of J){let n=Q[t];if(!n)continue;let r=t===`js/schedule.js`?`<script>window.__SCHOOL_CONFIG__=${$(G)};<\/script>\n`:``,i=RegExp(`<script\\s+src=["']${re(t)}["']\\s*><\\/script>`,`i`);e=e.replace(i,()=>`${r}<script>\n${n}\n<\/script>`)}return e},[r]);return h?(0,K.jsxs)(`div`,{className:`fixed inset-0 bg-[#7ccf6b]`,children:[(0,K.jsx)(`button`,{type:`button`,onClick:()=>c(`/`),className:`absolute top-3 left-3 z-20 rounded-full bg-white/90 px-3 py-1.5 text-sm font-extrabold text-slate-700 shadow hover:bg-white`,"aria-label":`Về trang chủ`,children:`← Trang chủ`}),(0,K.jsx)(`iframe`,{ref:e,title:`Trường Vui Vẻ`,srcDoc:h,sandbox:`allow-scripts allow-same-origin`,className:`h-full w-full border-0`})]}):(0,K.jsx)(`div`,{className:`fixed inset-0 grid place-items-center bg-[#7ccf6b]`,children:(0,K.jsx)(`p`,{className:`rounded-full bg-white/90 px-5 py-2 text-sm font-extrabold text-slate-700 shadow`,children:`Đang tải Trường Vui Vẻ...`})})}export{ae as default};