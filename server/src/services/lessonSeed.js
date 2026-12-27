import { nameKey } from "../utils/textFold.js";
// Seed 27 bài học Toán/Tiếng Việt/Tiếng Anh lớp 1–3 (Nguyên yêu cầu 16/12/2026).
// Nguyên chốt 16/12/2026: tự động seed ĐÚNG MỘT LẦN cho mỗi phiên bản seed
// (cờ `seed_flags` trong DB, heavy-init thấy cờ thì bỏ qua hẳn, không quét
// lại mỗi lần deploy). Muốn nạp lại/thêm bài mới trong file này thì admin
// bấm nút "Seed bài học từ seed.js" ở trang Tạo bài học
// (POST /api/lessons/seed-from-file). Cả hai đường đều idempotent theo
// seedKey + tiêu đề: không nhân bản, không ghi đè bài giáo viên đã sửa.
// Bài xuất bản sẵn; chưa có admin/môn thì bỏ qua êm và KHÔNG ghi cờ để
// lần khởi động sau thử lại.
const CORE_LESSONS = [
 [
  "math1-count-compare",
  "Toán",
  1,
  "🔢",
  "Toán lớp 1: Đếm và so sánh các số từ 0 đến 10",
  "Đếm xuôi, đếm ngược và so sánh hai số trong phạm vi 10 bằng dấu >, <, =.",
  [
   "Dãy số từ 0 đến 10: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.",
   "Số đứng sau lớn hơn số đứng trước. Ví dụ: 7 > 5.",
   "Hai số bằng nhau dùng dấu =. Ví dụ: 6 = 6."
  ],
  "So sánh 8 và 6: khi đếm, 8 đứng sau 6 nên 8 lớn hơn 6. Ta viết 8 > 6.",
  [
   [
    "Số nào còn thiếu trong dãy 4, 5, …, 7?",
    [
     "6",
     "8",
     "3"
    ],
    0,
    "Đếm xuôi: 4, 5, 6, 7."
   ],
   [
    "Số nào lớn hơn 8?",
    [
     "7",
     "9",
     "8"
    ],
    1,
    "9 đứng sau 8 nên 9 > 8."
   ],
   [
    "Điền dấu đúng: 3 … 5",
    [
     " >",
     "<",
     "="
    ],
    1,
    "3 bé hơn 5 nên dùng dấu <."
   ]
  ]
 ],
 [
  "math1-shapes",
  "Toán",
  1,
  "🔷",
  "Toán lớp 1: Hình vuông, hình tròn, hình tam giác, hình chữ nhật",
  "Nhận biết bốn hình phẳng quen thuộc qua đồ vật quanh em.",
  [
   "Hình tròn không có cạnh, lăn được như bánh xe.",
   "Hình tam giác có 3 cạnh và 3 góc.",
   "Hình vuông có 4 cạnh bằng nhau; hình chữ nhật có hai cạnh dài, hai cạnh ngắn."
  ],
  "Mặt đồng hồ thường là hình tròn. Quyển sách thường có dạng hình chữ nhật.",
  [
   [
    "Bánh xe đạp có dạng hình gì?",
    [
     "Hình vuông",
     "Hình tròn",
     "Hình tam giác"
    ],
    1,
    "Bánh xe tròn nên lăn được."
   ],
   [
    "Hình nào có 3 cạnh?",
    [
     "Hình tam giác",
     "Hình vuông",
     "Hình tròn"
    ],
    0,
    "Tam giác có đúng 3 cạnh."
   ],
   [
    "Quyển vở của em thường có dạng hình gì?",
    [
     "Hình tròn",
     "Hình tam giác",
     "Hình chữ nhật"
    ],
    2,
    "Quyển vở có cạnh dài và cạnh ngắn."
   ]
  ]
 ],
 [
  "math1-add-sub-20",
  "Toán",
  1,
  "➕",
  "Toán lớp 1: Cộng, trừ không nhớ trong phạm vi 20",
  "Cộng, trừ các số đến 20 bằng cách tách chục và đơn vị.",
  [
   "Số 15 gồm 1 chục và 5 đơn vị.",
   "Khi cộng, cộng đơn vị với đơn vị, chục giữ nguyên nếu không nhớ.",
   "Khi trừ, trừ đơn vị trước rồi giữ nguyên số chục."
  ],
  "12 + 5: 2 + 5 = 7, giữ 1 chục nên kết quả là 17.",
  [
   [
    "12 + 5 = ?",
    [
     "16",
     "17",
     "18"
    ],
    1,
    "2 + 5 = 7, thêm 1 chục được 17."
   ],
   [
    "18 − 6 = ?",
    [
     "12",
     "11",
     "13"
    ],
    0,
    "8 − 6 = 2, giữ 1 chục được 12."
   ],
   [
    "10 + 7 − 3 = ?",
    [
     "13",
     "15",
     "14"
    ],
    2,
    "10 + 7 = 17; 17 − 3 = 14."
   ]
  ]
 ],
 [
  "math2-numbers-1000",
  "Toán",
  2,
  "💯",
  "Toán lớp 2: Đọc, viết các số trong phạm vi 1 000",
  "Đọc, viết và phân tích số có ba chữ số theo trăm, chục, đơn vị.",
  [
   "Số có ba chữ số gồm hàng trăm, hàng chục, hàng đơn vị.",
   "345 đọc là ba trăm bốn mươi lăm.",
   "Số liền sau hơn số đã cho 1 đơn vị."
  ],
  "Số 608 gồm 6 trăm, 0 chục và 8 đơn vị, đọc là sáu trăm linh tám.",
  [
   [
    "Số 345 đọc là gì?",
    [
     "Ba trăm bốn mươi lăm",
     "Ba bốn năm",
     "Ba trăm năm mươi bốn"
    ],
    0,
    "3 trăm, 4 chục, 5 đơn vị."
   ],
   [
    "Số gồm 6 trăm, 0 chục, 8 đơn vị là số nào?",
    [
     "680",
     "608",
     "806"
    ],
    1,
    "6 trăm, 0 chục, 8 đơn vị viết là 608."
   ],
   [
    "Số liền sau của 899 là số nào?",
    [
     "900",
     "898",
     "990"
    ],
    0,
    "899 + 1 = 900."
   ]
  ]
 ],
 [
  "math2-clock-calendar",
  "Toán",
  2,
  "🕐",
  "Toán lớp 2: Xem giờ đúng, ngày, tuần lễ, tháng, năm",
  "Xem giờ đúng trên đồng hồ và nhớ các đơn vị thời gian quen thuộc.",
  [
   "Kim dài chỉ số 12, kim ngắn chỉ số nào thì là giờ đúng số đó.",
   "Một tuần lễ có 7 ngày.",
   "Một năm có 12 tháng."
  ],
  "Kim ngắn chỉ số 7, kim dài chỉ số 12: đồng hồ chỉ 7 giờ đúng.",
  [
   [
    "Kim ngắn chỉ số 7, kim dài chỉ số 12. Đồng hồ chỉ mấy giờ?",
    [
     "12 giờ",
     "7 giờ",
     "5 giờ"
    ],
    1,
    "Kim ngắn chỉ giờ: 7 giờ đúng."
   ],
   [
    "Một tuần lễ có bao nhiêu ngày?",
    [
     "5 ngày",
     "6 ngày",
     "7 ngày"
    ],
    2,
    "Thứ hai đến chủ nhật là 7 ngày."
   ],
   [
    "Một năm có bao nhiêu tháng?",
    [
     "10 tháng",
     "12 tháng",
     "24 tháng"
    ],
    1,
    "Từ tháng 1 đến tháng 12."
   ]
  ]
 ],
 [
  "math2-measure",
  "Toán",
  2,
  "📏",
  "Toán lớp 2: Đo độ dài, khối lượng và dung tích",
  "Dùng xăng-ti-mét, mét, ki-lô-gam và lít đúng lúc.",
  [
   "1 m = 100 cm. Đo vật ngắn dùng cm, đo vật dài dùng m.",
   "Cân nặng đo bằng ki-lô-gam (kg).",
   "Lượng nước trong chai đo bằng lít (l)."
  ],
  "Chiếc bút dài khoảng 15 cm. Bao gạo nặng 10 kg. Chai nước chứa 1 lít.",
  [
   [
    "1 m bằng bao nhiêu xăng-ti-mét?",
    [
     "10 cm",
     "100 cm",
     "1 000 cm"
    ],
    1,
    "1 m = 100 cm."
   ],
   [
    "Để biết em nặng bao nhiêu, ta dùng đơn vị nào?",
    [
     "Ki-lô-gam",
     "Lít",
     "Mét"
    ],
    0,
    "Cân nặng đo bằng kg."
   ],
   [
    "Chai nước chứa nhiều hay ít được đo bằng đơn vị nào?",
    [
     "Xăng-ti-mét",
     "Ki-lô-gam",
     "Lít"
    ],
    2,
    "Dung tích đo bằng lít."
   ]
  ]
 ],
 [
  "math3-times-6789",
  "Toán",
  3,
  "✖️",
  "Toán lớp 3: Bảng nhân 6, 7, 8, 9",
  "Thuộc và vận dụng bảng nhân 6, 7, 8, 9 qua các nhóm bằng nhau.",
  [
   "Nhân là cộng các số bằng nhau: 7 × 3 = 7 + 7 + 7 = 21.",
   "Đổi chỗ hai thừa số, tích không đổi: 6 × 9 = 9 × 6.",
   "Mẹo bảng 9: chữ số hàng chục và hàng đơn vị cộng lại bằng 9."
  ],
  "Có 8 hộp, mỗi hộp 7 chiếc bút: 7 × 8 = 56 chiếc bút.",
  [
   [
    "7 × 8 = ?",
    [
     "54",
     "56",
     "63"
    ],
    1,
    "Bảng nhân 7: 7 × 8 = 56."
   ],
   [
    "9 × 6 = ?",
    [
     "54",
     "56",
     "45"
    ],
    0,
    "Bảng nhân 9: 9 × 6 = 54."
   ],
   [
    "8 × 4 = ?",
    [
     "36",
     "24",
     "32"
    ],
    2,
    "Bảng nhân 8: 8 × 4 = 32."
   ]
  ]
 ],
 [
  "math3-divide-2digit",
  "Toán",
  3,
  "➗",
  "Toán lớp 3: Chia số có hai chữ số cho số có một chữ số",
  "Chia lần lượt từ hàng chục đến hàng đơn vị và kiểm tra bằng phép nhân.",
  [
   "Chia từ trái sang phải: chia hàng chục trước, hàng đơn vị sau.",
   "Thương nhân với số chia phải bằng số bị chia.",
   "Chia đều giúp mỗi phần bằng nhau."
  ],
  "84 : 4 — 8 : 4 = 2, viết 2; 4 : 4 = 1, viết 1. Vậy 84 : 4 = 21.",
  [
   [
    "84 : 4 = ?",
    [
     "21",
     "24",
     "20"
    ],
    0,
    "8 : 4 = 2; 4 : 4 = 1 nên được 21."
   ],
   [
    "96 : 3 = ?",
    [
     "33",
     "32",
     "36"
    ],
    1,
    "9 : 3 = 3; 6 : 3 = 2 nên được 32."
   ],
   [
    "75 : 5 = ?",
    [
     "14",
     "16",
     "15"
    ],
    2,
    "7 : 5 được 1 dư 2; 25 : 5 = 5 nên được 15."
   ]
  ]
 ],
 [
  "math3-perimeter",
  "Toán",
  3,
  "⬛",
  "Toán lớp 3: Chu vi hình vuông và hình chữ nhật",
  "Tính độ dài đường bao quanh hình vuông, hình chữ nhật.",
  [
   "Chu vi là tổng độ dài các cạnh của hình.",
   "Chu vi hình vuông = cạnh × 4.",
   "Chu vi hình chữ nhật = (chiều dài + chiều rộng) × 2."
  ],
  "Hình chữ nhật dài 8 cm, rộng 3 cm: chu vi = (8 + 3) × 2 = 22 cm.",
  [
   [
    "Hình vuông cạnh 5 cm có chu vi là bao nhiêu?",
    [
     "20 cm",
     "25 cm",
     "10 cm"
    ],
    0,
    "5 × 4 = 20 cm."
   ],
   [
    "Hình chữ nhật dài 8 cm, rộng 3 cm có chu vi là bao nhiêu?",
    [
     "11 cm",
     "22 cm",
     "24 cm"
    ],
    1,
    "(8 + 3) × 2 = 22 cm."
   ],
   [
    "Hình vuông có chu vi 24 cm thì cạnh dài bao nhiêu?",
    [
     "4 cm",
     "8 cm",
     "6 cm"
    ],
    2,
    "24 : 4 = 6 cm."
   ]
  ]
 ],
 [
  "tv1-thanh",
  "Tiếng Việt",
  1,
  "🎵",
  "Tiếng Việt lớp 1: Dấu thanh",
  "Nhận biết dấu huyền, dấu sắc, dấu hỏi, dấu ngã, dấu nặng và đọc đúng tiếng.",
  [
   "Tiếng Việt có 5 dấu thanh: huyền, sắc, hỏi, ngã, nặng.",
   "Dấu thanh đặt trên nguyên âm chính của tiếng.",
   "Đổi dấu thanh, tiếng đổi nghĩa: ba, bà, bá, bả, bạ."
  ],
  "Tiếng “cá” mang dấu sắc. Tiếng “mẹ” mang dấu nặng.",
  [
   [
    "Tiếng “bà” mang dấu thanh nào?",
    [
     "Dấu huyền",
     "Dấu sắc",
     "Dấu nặng"
    ],
    0,
    "Dấu trên chữ a trong “bà” là dấu huyền."
   ],
   [
    "Tiếng nào mang dấu sắc?",
    [
     "Cà",
     "Cá",
     "Cả"
    ],
    1,
    "“Cá” mang dấu sắc."
   ],
   [
    "Tiếng “mẹ” mang dấu thanh nào?",
    [
     "Dấu hỏi",
     "Dấu ngã",
     "Dấu nặng"
    ],
    2,
    "Dấu dưới chữ e là dấu nặng."
   ]
  ]
 ],
 [
  "tv1-van",
  "Tiếng Việt",
  1,
  "🔤",
  "Tiếng Việt lớp 1: Vần an, at, ach và tiếng chứa vần",
  "Nhận diện vần trong tiếng và tìm tiếng chứa vần đã học.",
  [
   "Mỗi tiếng gồm âm đầu, vần và dấu thanh.",
   "Tiếng “bàn” có vần an.",
   "Tiếng “hát” có vần at; tiếng “sách” có vần ach."
  ],
  "Trong tiếng “bàn”: b là âm đầu, an là vần, dấu huyền là dấu thanh.",
  [
   [
    "Tiếng “bàn” có vần nào?",
    [
     "An",
     "At",
     "Ach"
    ],
    0,
    "B + an + dấu huyền thành “bàn”."
   ],
   [
    "Tiếng nào chứa vần at?",
    [
     "Bàn",
     "Hát",
     "Sách"
    ],
    1,
    "H + at + dấu sắc thành “hát”."
   ],
   [
    "Tiếng “sách” có vần nào?",
    [
     "An",
     "At",
     "Ach"
    ],
    2,
    "S + ach + dấu sắc thành “sách”."
   ]
  ]
 ],
 [
  "tv1-tu-su-vat",
  "Tiếng Việt",
  1,
  "🧸",
  "Tiếng Việt lớp 1: Từ chỉ sự vật",
  "Tìm từ chỉ người, con vật, đồ vật, cây cối quanh em.",
  [
   "Từ chỉ sự vật là từ gọi tên người, con vật, đồ vật, cây cối.",
   "Ví dụ chỉ người: cô giáo, bạn bè.",
   "Ví dụ chỉ đồ vật: quyển vở, chiếc bút."
  ],
  "Trong câu “Con mèo nằm trên ghế”, từ chỉ con vật là “con mèo”, từ chỉ đồ vật là “ghế”.",
  [
   [
    "Từ nào chỉ người?",
    [
     "Cô giáo",
     "Quyển vở",
     "Chạy nhanh"
    ],
    0,
    "“Cô giáo” gọi tên người."
   ],
   [
    "Từ nào chỉ đồ vật?",
    [
     "Con mèo",
     "Quyển vở",
     "Hát hay"
    ],
    1,
    "“Quyển vở” gọi tên đồ vật."
   ],
   [
    "Từ nào chỉ con vật?",
    [
     "Cây bàng",
     "Chiếc ghế",
     "Con mèo"
    ],
    2,
    "“Con mèo” gọi tên con vật."
   ]
  ]
 ],
 [
  "tv2-tu-hoat-dong",
  "Tiếng Việt",
  2,
  "🏃",
  "Tiếng Việt lớp 2: Từ chỉ hoạt động",
  "Nhận biết từ chỉ hoạt động của người và con vật.",
  [
   "Từ chỉ hoạt động cho biết người hoặc vật đang làm gì.",
   "Ví dụ: chạy, đọc, viết, bơi, bay.",
   "Đặt câu với từ chỉ hoạt động giúp câu rõ ý."
  ],
  "Câu “Bạn Lan đọc sách”: từ chỉ hoạt động là “đọc”.",
  [
   [
    "Từ nào chỉ hoạt động?",
    [
     "Chạy",
     "Đỏ",
     "Quyển sách"
    ],
    0,
    "“Chạy” cho biết việc đang làm."
   ],
   [
    "Trong câu “Chim bay trên trời”, từ chỉ hoạt động là từ nào?",
    [
     "Chim",
     "Bay",
     "Trời"
    ],
    1,
    "Chim đang “bay”."
   ],
   [
    "Câu nào có từ chỉ hoạt động?",
    [
     "Bầu trời xanh.",
     "Em viết bài.",
     "Cái bàn gỗ."
    ],
    1,
    "“Viết” là từ chỉ hoạt động."
   ]
  ]
 ],
 [
  "tv2-ai-lam-gi",
  "Tiếng Việt",
  2,
  "💬",
  "Tiếng Việt lớp 2: Câu kiểu Ai làm gì?",
  "Nhận biết và đặt câu theo mẫu Ai làm gì?.",
  [
   "Câu Ai làm gì? gồm bộ phận trả lời câu hỏi Ai? và bộ phận trả lời Làm gì?.",
   "Ví dụ: “Mẹ nấu cơm” — Ai? Mẹ. Làm gì? Nấu cơm.",
   "Mẫu câu này kể hoạt động của người hoặc con vật."
  ],
  "Câu “Các bạn học sinh trồng cây”: Ai? Các bạn học sinh. Làm gì? Trồng cây.",
  [
   [
    "Trong câu “Mẹ nấu cơm”, bộ phận trả lời câu hỏi Ai? là gì?",
    [
     "Mẹ",
     "Nấu cơm",
     "Cơm"
    ],
    0,
    "Ai nấu cơm? Mẹ."
   ],
   [
    "Câu nào thuộc kiểu Ai làm gì??",
    [
     "Bông hoa rất đẹp.",
     "Em bé đang ngủ.",
     "Quyển sách mới."
    ],
    1,
    "Ai? Em bé. Làm gì? Đang ngủ."
   ],
   [
    "Bộ phận “đang đọc sách” trả lời câu hỏi nào?",
    [
     "Ai?",
     "Làm gì?",
     "Ở đâu?"
    ],
    1,
    "Đó là hoạt động của chủ thể."
   ]
  ]
 ],
 [
  "tv2-dau-cau",
  "Tiếng Việt",
  2,
  "❓",
  "Tiếng Việt lớp 2: Dấu chấm và dấu chấm hỏi",
  "Dùng đúng dấu chấm cuối câu kể và dấu chấm hỏi cuối câu hỏi.",
  [
   "Cuối câu kể đặt dấu chấm.",
   "Cuối câu hỏi đặt dấu chấm hỏi.",
   "Sau dấu chấm, chữ đầu câu viết hoa."
  ],
  "“Em đi học.” là câu kể. “Em đi học chưa?” là câu hỏi.",
  [
   [
    "Cuối câu hỏi đặt dấu gì?",
    [
     "Dấu chấm",
     "Dấu chấm hỏi",
     "Dấu phẩy"
    ],
    1,
    "Câu hỏi kết thúc bằng dấu chấm hỏi."
   ],
   [
    "Câu nào viết đúng dấu câu?",
    [
     "Bạn tên là gì.",
     "Bạn tên là gì?",
     "Bạn tên là gì,"
    ],
    1,
    "Đây là câu hỏi nên dùng dấu chấm hỏi."
   ],
   [
    "Câu kể “Trời hôm nay nắng đẹp” cần dấu gì ở cuối?",
    [
     "Dấu chấm",
     "Dấu chấm hỏi",
     "Không cần dấu"
    ],
    0,
    "Câu kể kết thúc bằng dấu chấm."
   ]
  ]
 ],
 [
  "tv3-so-sanh",
  "Tiếng Việt",
  3,
  "🌙",
  "Tiếng Việt lớp 3: So sánh",
  "Nhận biết hình ảnh so sánh và từ so sánh như, là, tựa.",
  [
   "So sánh là đối chiếu hai sự vật có nét giống nhau.",
   "Từ so sánh thường gặp: như, là, tựa, giống.",
   "So sánh giúp câu văn sinh động, dễ hình dung."
  ],
  "“Mặt trăng tròn như chiếc đĩa”: mặt trăng được so sánh với chiếc đĩa qua từ “như”.",
  [
   [
    "Câu nào có hình ảnh so sánh?",
    [
     "Mặt trăng tròn như chiếc đĩa.",
     "Mặt trăng ở trên trời.",
     "Đêm nay trăng sáng."
    ],
    0,
    "Trăng được so sánh với chiếc đĩa."
   ],
   [
    "Trong câu “Tiếng suối trong như tiếng hát xa”, từ so sánh là từ nào?",
    [
     "Trong",
     "Như",
     "Xa"
    ],
    1,
    "Từ “như” nối hai sự vật so sánh."
   ],
   [
    "Câu so sánh nào hợp lí?",
    [
     "Mắt em sáng như sao.",
     "Mắt em sáng như cái bàn.",
     "Mắt em sáng như hòn đá."
    ],
    0,
    "Mắt sáng được so với sao sáng."
   ]
  ]
 ],
 [
  "tv3-nhan-hoa",
  "Tiếng Việt",
  3,
  "🌸",
  "Tiếng Việt lớp 3: Nhân hoá",
  "Gọi hoặc tả con vật, cây cối, đồ vật như con người.",
  [
   "Nhân hoá là gọi, tả sự vật bằng từ ngữ của con người.",
   "Ví dụ: “Ông mặt trời thức dậy”.",
   "Nhân hoá làm sự vật trở nên gần gũi, sinh động."
  ],
  "Câu “Hoa mỉm cười trong nắng”: hoa được tả như người biết mỉm cười.",
  [
   [
    "Câu nào dùng biện pháp nhân hoá?",
    [
     "Ông mặt trời thức dậy.",
     "Mặt trời mọc ở đằng đông.",
     "Nắng rất chói."
    ],
    0,
    "Mặt trời được gọi là “ông” và biết “thức dậy”."
   ],
   [
    "Trong câu “Chị gió hát ru”, sự vật được nhân hoá là gì?",
    [
     "Chị",
     "Gió",
     "Ru"
    ],
    1,
    "Gió được gọi là “chị” và biết hát ru."
   ],
   [
    "Từ nào nhân hoá hoa trong câu “Hoa mỉm cười trong nắng”?",
    [
     "Hoa",
     "Mỉm cười",
     "Nắng"
    ],
    1,
    "“Mỉm cười” là hoạt động của người."
   ]
  ]
 ],
 [
  "tv3-dau-phay",
  "Tiếng Việt",
  3,
  "✏️",
  "Tiếng Việt lớp 3: Dấu phẩy",
  "Dùng dấu phẩy để ngăn cách các bộ phận cùng loại trong câu.",
  [
   "Dấu phẩy ngăn cách các từ, cụm từ cùng loại.",
   "Ví dụ liệt kê: “Em mua bút, vở, thước và tẩy.”",
   "Không đặt dấu phẩy tuỳ tiện giữa chủ ngữ và vị ngữ."
  ],
  "Câu “Vườn nhà em trồng cam, bưởi, mít và xoài” dùng dấu phẩy để ngăn cách các loại cây.",
  [
   [
    "Câu nào dùng dấu phẩy đúng?",
    [
     "Em mua bút, vở và thước.",
     "Em, mua bút vở và thước.",
     "Em mua, bút vở và thước."
    ],
    0,
    "Dấu phẩy ngăn cách các đồ vật được liệt kê."
   ],
   [
    "Dấu phẩy trong câu liệt kê có tác dụng gì?",
    [
     "Kết thúc câu",
     "Ngăn cách các bộ phận cùng loại",
     "Hỏi điều chưa biết"
    ],
    1,
    "Dấu phẩy tách các mục liệt kê."
   ],
   [
    "Câu nào viết đúng?",
    [
     "Sáng nay, em dậy sớm tập thể dục.",
     "Sáng, nay em dậy sớm, tập thể dục.",
     "Sáng nay em, dậy sớm tập thể dục."
    ],
    0,
    "Dấu phẩy sau bộ phận chỉ thời gian."
   ]
  ]
 ],
 [
  "en1-numbers",
  "Tiếng Anh",
  1,
  "🔢",
  "English Grade 1: Numbers 1–10 — Số đếm từ 1 đến 10",
  "Count from one to ten and say how many things there are.",
  [
   "One, two, three, four, five.",
   "Six, seven, eight, nine, ten.",
   "How many? — Three apples."
  ],
  "Count the stars: one, two, three. There are three stars.",
  [
   [
    "“Five” là số mấy?",
    [
     "4",
     "5",
     "6"
    ],
    1,
    "Five = 5."
   ],
   [
    "Số nào đứng sau “seven”?",
    [
     "Six",
     "Eight",
     "Ten"
    ],
    1,
    "Seven, eight, nine, ten."
   ],
   [
    "🍎🍎🍎 How many apples?",
    [
     "Two",
     "Three",
     "Four"
    ],
    1,
    "Có ba quả táo: three apples."
   ]
  ]
 ],
 [
  "en1-school-things",
  "Tiếng Anh",
  1,
  "🎒",
  "English Grade 1: School Things — Đồ dùng học tập",
  "Name school things: book, pencil, bag, ruler, eraser.",
  [
   "A book — quyển sách.",
   "A pencil — chiếc bút chì.",
   "A bag — chiếc cặp; a ruler — chiếc thước."
  ],
  "This is my bag. I have a book and a pencil.",
  [
   [
    "Em viết bằng gì? I write with a …",
    [
     "Pencil",
     "Book",
     "Bag"
    ],
    0,
    "Pencil là bút chì."
   ],
   [
    "“Book” nghĩa là gì?",
    [
     "Cặp sách",
     "Quyển sách",
     "Thước kẻ"
    ],
    1,
    "Book = quyển sách."
   ],
   [
    "Đồ nào đựng sách vở khi đi học?",
    [
     "Ruler",
     "Eraser",
     "Bag"
    ],
    2,
    "Bag là cặp sách."
   ]
  ]
 ],
 [
  "en1-pets",
  "Tiếng Anh",
  1,
  "🐶",
  "English Grade 1: Pets — Thú cưng",
  "Talk about pets: dog, cat, fish, bird.",
  [
   "A dog — con chó. A cat — con mèo.",
   "A fish can swim. A bird can fly.",
   "I have a cat. It is small."
  ],
  "I have a dog. It can run fast.",
  [
   [
    "“Dog” là con gì?",
    [
     "Con mèo",
     "Con chó",
     "Con cá"
    ],
    1,
    "Dog = con chó."
   ],
   [
    "Con vật nào bơi được? It can swim.",
    [
     "Fish",
     "Cat",
     "Dog"
    ],
    0,
    "Fish là cá, bơi được."
   ],
   [
    "“Cat” nghĩa là gì?",
    [
     "Con chim",
     "Con cá",
     "Con mèo"
    ],
    2,
    "Cat = con mèo."
   ]
  ]
 ],
 [
  "en2-days",
  "Tiếng Anh",
  2,
  "📅",
  "English Grade 2: Days of the Week — Các ngày trong tuần",
  "Say the days from Monday to Sunday.",
  [
   "Monday, Tuesday, Wednesday, Thursday.",
   "Friday, Saturday, Sunday.",
   "Today is Monday. Tomorrow is Tuesday."
  ],
  "We go to school from Monday to Friday. Saturday and Sunday are the weekend.",
  [
   [
    "Ngày nào đứng sau Monday?",
    [
     "Tuesday",
     "Friday",
     "Sunday"
    ],
    0,
    "Monday rồi đến Tuesday."
   ],
   [
    "Ngày nào thuộc cuối tuần (weekend)?",
    [
     "Monday",
     "Wednesday",
     "Saturday"
    ],
    2,
    "Saturday và Sunday là cuối tuần."
   ],
   [
    "“Sunday” là ngày nào?",
    [
     "Thứ hai",
     "Chủ nhật",
     "Thứ bảy"
    ],
    1,
    "Sunday = chủ nhật."
   ]
  ]
 ],
 [
  "en2-food-drink",
  "Tiếng Anh",
  2,
  "🍚",
  "English Grade 2: Food and Drink — Đồ ăn, thức uống",
  "Say what you eat and drink: rice, bread, apple, milk, water.",
  [
   "I am hungry. I eat rice.",
   "I am thirsty. I drink water.",
   "An apple is a fruit."
  ],
  "For breakfast, I eat bread and drink milk.",
  [
   [
    "Đói bụng thì em nói gì?",
    [
     "I am hungry.",
     "I am thirsty.",
     "I am happy."
    ],
    0,
    "Hungry là đói."
   ],
   [
    "Khát nước, em uống gì? I drink …",
    [
     "Rice",
     "Water",
     "Bread"
    ],
    1,
    "Water là nước."
   ],
   [
    "“Apple” là loại gì?",
    [
     "A drink",
     "A fruit",
     "A vegetable"
    ],
    1,
    "Apple là quả táo, một loại trái cây."
   ]
  ]
 ],
 [
  "en2-clothes",
  "Tiếng Anh",
  2,
  "👕",
  "English Grade 2: Clothes — Quần áo",
  "Name clothes: shirt, dress, hat, shoes, coat.",
  [
   "A hat is on my head.",
   "Shoes are on my feet.",
   "I wear a coat when it is cold."
  ],
  "Today I wear a blue shirt and black shoes.",
  [
   [
    "Em đội gì trên đầu? I wear a … on my head.",
    [
     "Hat",
     "Shoe",
     "Coat"
    ],
    0,
    "Hat là mũ."
   ],
   [
    "“Shoes” em mang ở đâu?",
    [
     "On my head",
     "On my feet",
     "On my hands"
    ],
    1,
    "Shoes là giày, mang ở chân."
   ],
   [
    "Trời lạnh, em mặc gì?",
    [
     "A coat",
     "A hat only",
     "Shorts"
    ],
    0,
    "Coat là áo khoác ấm."
   ]
  ]
 ],
 [
  "en3-routines",
  "Tiếng Anh",
  3,
  "⏰",
  "English Grade 3: Daily Routines — Sinh hoạt hằng ngày",
  "Talk about your day: get up, brush teeth, go to school, go to bed.",
  [
   "I get up at six o'clock.",
   "I brush my teeth and have breakfast.",
   "I go to school in the morning."
  ],
  "In the evening, I do my homework and go to bed at nine.",
  [
   [
    "Buổi sáng em thức dậy: I …",
    [
     "Get up",
     "Go to bed",
     "Have lunch"
    ],
    0,
    "Get up là thức dậy."
   ],
   [
    "Em đánh răng: I brush my …",
    [
     "Hair",
     "Teeth",
     "Hands"
    ],
    1,
    "Brush my teeth là đánh răng."
   ],
   [
    "Em đi học vào buổi sáng: I go to …",
    [
     "Bed",
     "School",
     "The park"
    ],
    1,
    "Go to school là đi học."
   ]
  ]
 ],
 [
  "en3-rooms",
  "Tiếng Anh",
  3,
  "🏠",
  "English Grade 3: Rooms in the House — Các phòng trong nhà",
  "Name rooms: kitchen, bedroom, bathroom, living room.",
  [
   "We cook in the kitchen.",
   "I sleep in the bedroom.",
   "We watch TV in the living room."
  ],
  "My house has a kitchen, two bedrooms and a bathroom.",
  [
   [
    "Mẹ nấu ăn ở đâu? In the …",
    [
     "Kitchen",
     "Bedroom",
     "Bathroom"
    ],
    0,
    "Kitchen là nhà bếp."
   ],
   [
    "Em ngủ ở phòng nào?",
    [
     "Living room",
     "Bedroom",
     "Kitchen"
    ],
    1,
    "Bedroom là phòng ngủ."
   ],
   [
    "“Bathroom” là phòng nào?",
    [
     "Phòng khách",
     "Phòng tắm",
     "Phòng ngủ"
    ],
    1,
    "Bathroom = phòng tắm."
   ]
  ]
 ],
 [
  "en3-sports-hobbies",
  "Tiếng Anh",
  3,
  "⚽",
  "English Grade 3: Sports and Hobbies — Thể thao và sở thích",
  "Say what you like: play football, swim, sing, draw, read.",
  [
   "I can play football.",
   "She likes swimming in the pool.",
   "He likes reading books."
  ],
  "My hobby is drawing. I draw animals and flowers.",
  [
   [
    "Em đá bóng: I play …",
    [
     "Football",
     "Swimming",
     "Singing"
    ],
    0,
    "Play football là đá bóng."
   ],
   [
    "Bạn bơi ở đâu? She swims in the …",
    [
     "Park",
     "Pool",
     "Library"
    ],
    1,
    "Pool là hồ bơi."
   ],
   [
    "“I like reading books” nghĩa là gì?",
    [
     "Em thích hát.",
     "Em thích đọc sách.",
     "Em thích vẽ tranh."
    ],
    1,
    "Reading books là đọc sách."
   ]
  ]
 ]
];
function el(id,type,x,y,w,h,props){return{id,type,x,y,w,h,props};}
function buildPages(l){
 const [slug,,grade,emoji,title,desc,learn,example,qs]=l;
 const q=(i)=>{const [prompt,opts,ci,ex]=qs[i];return el(`${slug}-q${i+1}`,"question",140,190,1000,400,{prompt,qtype:"single",options:opts.map((c,j)=>({id:`o${j+1}`,content:c.trim()})),correctAnswer:`o${ci+1}`,explanation:ex,points:10});};
 return [
  {id:`${slug}-p1`,title:"Giới thiệu",background:{type:"color",value:"#fff7e6"},elements:[
   el(`${slug}-t1`,"title",90,70,1100,110,{text:title,fontSize:44,align:"center"}),
   el(`${slug}-d1`,"text",190,220,900,150,{text:desc,fontSize:30,align:"center"}),
   el(`${slug}-e1`,"decor",590,400,100,100,{emoji}),
   el(`${slug}-n1`,"note",290,540,700,90,{text:`Lớp ${grade} · Học xong em trả lời 3 câu hỏi để kiểm tra nhé!`,fontSize:24,align:"center"})]},
  {id:`${slug}-p2`,title:"Khám phá kiến thức",elements:[
   el(`${slug}-t2`,"title",90,60,1100,90,{text:"Khám phá kiến thức",fontSize:40,align:"center"}),
   el(`${slug}-x2`,"text",140,190,1000,330,{text:learn.map(s=>"• "+s).join("\n\n"),fontSize:30}),
   el(`${slug}-n2`,"note",240,560,800,80,{text:"Đọc chậm từng ý, thử nói lại bằng lời của em.",fontSize:24,align:"center"})]},
  {id:`${slug}-p3`,title:"Ví dụ mẫu",elements:[
   el(`${slug}-t3`,"title",90,60,1100,90,{text:"Ví dụ mẫu",fontSize:40,align:"center"}),
   el(`${slug}-x3`,"text",140,190,1000,220,{text:example,fontSize:32}),
   el(`${slug}-s3`,"simulation",240,450,800,200,{title:"Nhớ lại 3 ý chính",steps:learn})]},
  {id:`${slug}-p4`,title:"Câu hỏi 1",elements:[el(`${slug}-t4`,"title",90,60,1100,80,{text:"Câu hỏi 1",fontSize:38,align:"center"}),q(0)]},
  {id:`${slug}-p5`,title:"Câu hỏi 2",elements:[el(`${slug}-t5`,"title",90,60,1100,80,{text:"Câu hỏi 2",fontSize:38,align:"center"}),q(1)]},
  {id:`${slug}-p6`,title:"Câu hỏi 3 và tổng kết",elements:[
   el(`${slug}-t6`,"title",90,50,1100,80,{text:"Câu hỏi 3",fontSize:38,align:"center"}),q(2),
   el(`${slug}-n6`,"note",240,620,800,70,{text:"Hoàn thành! Em đã học xong bài này rồi.",fontSize:24,align:"center"})]},
 ];
}
export function buildCoreLessonDocs({ownerId,subjectIdByName,now}){
 return CORE_LESSONS.filter(l=>subjectIdByName.get(l[1])).map(l=>({
  id:`lesson-seed-${l[0]}`,seedKey:`core-lesson-${l[0]}`,ownerId,
  title:l[4],subjectId:subjectIdByName.get(l[1]),grade:l[2],description:l[5],
  objectives:l[6],schemaVersion:2,assets:[],coverImage:"",status:"published",pages:buildPages(l),
  publishedAt:now,createdAt:now,updatedAt:now}));
}
export { CORE_LESSONS };
// Phiên bản đợt seed này. Thêm bài mới vào file thì tăng số này để
// heavy-init tự seed thêm đúng một lần nữa; không tăng thì chỉ nút bấm
// thủ công mới nạp bài mới.
export const CORE_LESSON_SEED_VERSION = 1;
const seedFlagId = () => `core-lessons-v${CORE_LESSON_SEED_VERSION}`;

// Nạp bài từ file seed vào DB. Trả { created, skipped, total }:
// skipped = bài đã có (trùng seedKey/tiêu đề) hoặc thiếu môn tương ứng.
export async function seedCoreLessons(database, { ownerId } = {}) {
 const owner = ownerId
  || (await database.collection("users").findOne({ role: "admin" }))?.id;
 if (!owner) return { created: 0, skipped: CORE_LESSONS.length, total: CORE_LESSONS.length, ready: false };
 const subjects = await database.collection("subjects").find({}).toArray();
 // Môn trong DB khác dấu ("Toan") vẫn khớp môn seed ("Toán") qua khoá
 // chuẩn hoá — không bỏ bài, không tạo môn chồng.
 const subjectIdByName = new Map();
 for (const x of subjects) {
  subjectIdByName.set(x.name, x._id.toString());
  const k = nameKey(x.name);
  const seedName = CORE_LESSONS.map((l) => l[1]).find((n) => nameKey(n) === k);
  if (seedName && !subjectIdByName.has(seedName)) subjectIdByName.set(seedName, x._id.toString());
 }
 const coll = database.collection("lessons");
 const existing = await coll.find({}, { projection: { seedKey: 1, title: 1 } }).toArray();
 const seenKeys = new Set(existing.map((d) => d.seedKey).filter(Boolean));
 const seenTitles = new Set(existing.map((d) => nameKey(d.title))); // trùng cả khi khác dấu
 const now = new Date().toISOString();
 const built = buildCoreLessonDocs({ ownerId: owner, subjectIdByName, now });
 const docs = built.filter((d) => !seenKeys.has(d.seedKey) && !seenTitles.has(nameKey(d.title)));
 let created = 0;
 if (docs.length) {
  const r = await coll.insertMany(docs, { ordered: false });
  created = r.insertedCount;
 }
 // ready=false khi còn môn chưa có trong DB: chưa ghi cờ, lần sau thử lại.
 const ready = built.length === CORE_LESSONS.length;
 if (ready) {
  await database.collection("seed_flags").updateOne(
   { _id: seedFlagId() },
   { $set: { version: CORE_LESSON_SEED_VERSION, ranAt: now, created } },
   { upsert: true },
  );
 }
 return { created, skipped: CORE_LESSONS.length - created, total: CORE_LESSONS.length, ready };
}

// Đường tự động lúc khởi động: cờ đã ghi thì bỏ qua hẳn (seed 1 lần thôi).
export async function ensureCoreLessons(database) {
 const flag = await database.collection("seed_flags").findOne({ _id: seedFlagId() });
 if (flag) return 0;
 const { created } = await seedCoreLessons(database);
 return created;
}
