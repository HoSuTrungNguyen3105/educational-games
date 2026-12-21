// kurodaStories.js — cốt truyện game Vụ Án Trang Viên Kuroda dạng JSON.
// Admin sửa/thêm ở trang "Cốt truyện Kuroda" (lưu /api/game-configs/
// kuroda-stories); game nạp bản trên máy chủ khi có mạng, cache offline.
// DEFAULT_KURODA_STORIES là bản gốc nhúng trong game để chơi không cần mạng.

export const KURODA_STORIES_KEY = "kuroda-stories";

export const DEFAULT_KURODA_STORIES = [
  {
    "id": "kuroda",
    "title": "Trang Viên Kuroda",
    "intro": "Trang viên Kuroda nằm sâu trong núi tuyết Nagano vừa chứng kiến cái chết của chủ nhân, giữa trận bão lớn nhất thập kỷ cô lập hoàn toàn ngọn núi. Là tân binh vừa tốt nghiệp, đây là hồ sơ đầu tiên cậu được giao — hãy chứng minh mình xứng đáng trước khi cơn bão tan và hung thủ kịp xóa sạch dấu vết.",
    "victim": "ông Kuroda Genzo, chủ nhân trang viên",
    "alibiQuestion": "Lúc án mạng xảy ra, anh/chị ở đâu?",
    "suspects": [
      {
        "name": "Ông Sato",
        "role": "Quản gia trung thành",
        "color": "#5a6bf0",
        "bio": "Phục vụ gia tộc Kuroda hơn ba mươi năm, thuộc lòng từng hành lang trong trang viên."
      },
      {
        "name": "Bà Yuki",
        "role": "Người giúp việc",
        "color": "#ea63a6",
        "bio": "Mới vào làm chưa đầy một năm, luôn cúi thấp mắt mỗi khi bị hỏi chuyện."
      },
      {
        "name": "Luật sư Tanaka",
        "role": "Cố vấn pháp lý gia tộc",
        "color": "#3f7fe0",
        "bio": "Người duy nhất biết rõ nội dung bản di chúc mới mà ông Kuroda chưa kịp công bố."
      },
      {
        "name": "Cô Hana",
        "role": "Thư ký riêng",
        "color": "#45b45e",
        "bio": "Luôn mang theo cuốn sổ tay, kể cả khi đang bị thẩm vấn."
      },
      {
        "name": "Anh Kenji",
        "role": "Người làm vườn",
        "color": "#f3b63d",
        "bio": "Người duy nhất còn ở ngoài sân khi trận bão tuyết ập tới."
      },
      {
        "name": "Bà Michiko",
        "role": "Chị gái nạn nhân",
        "color": "#9169e0",
        "bio": "Từ lâu đã bất hòa với em trai về quyền thừa kế trang viên."
      }
    ],
    "weapons": [
      "Đoản kiếm tanto cổ",
      "Dây đai obi",
      "Rượu sake tẩm độc",
      "Đèn lồng đồng cổ",
      "Búa gỗ nhỏ",
      "Dao rọc giấy washi"
    ],
    "rooms": [
      "thư phòng",
      "phòng trà đạo",
      "khu vườn Nhật phủ tuyết",
      "phòng ngủ chính",
      "hầm rượu sake",
      "phòng làm việc"
    ],
    "evidences": [
      "Mảnh vải kimono rách",
      "Dấu giày in trên tuyết",
      "Dấu tay mờ trên khung cửa",
      "Mùi trầm hương lạ",
      "Vết trầy trên sàn gỗ sồi",
      "Bức thư viết bằng mực tàu"
    ],
    "timePhrases": [
      "ngay trước khi cơn bão tuyết ập tới",
      "suốt buổi tối hôm đó trong phòng trà đạo",
      "lúc đèn lồng hành lang phía đông phụt tắt",
      "chỉ vài phút trước khi có tiếng động từ thư phòng"
    ],
    "evasivePhrases": [
      "Tôi... không nhớ rõ mình đã ở đâu lúc đó.",
      "Chuyện đó không liên quan gì đến tôi cả, thám tử à.",
      "Xin thám tử đừng hỏi thêm, tôi mệt rồi.",
      "Tôi cần thời gian suy nghĩ trước khi trả lời câu này."
    ],
    "deadendPhrases": [
      "Dấu vết đã bị tuyết phủ kín, không thể xác định.",
      "Mẫu vật lẫn quá nhiều bụi gỗ cũ, phòng xét nghiệm bó tay.",
      "Có quá nhiều người qua lại hành lang này nên manh mối vô giá trị."
    ],
    "flavorQA": [
      {
        "q": "Anh/chị biết gì về mối quan hệ giữa ông Kuroda và người thân trong nhà?",
        "a": "Gia tộc này... có nhiều chuyện không nói ra thì hơn, thám tử à."
      },
      {
        "q": "Đêm đó, trang viên có gì khác thường không?",
        "a": "Tuyết rơi dày hơn mọi khi, và đèn hành lang phía đông cứ chập chờn."
      },
      {
        "q": "Anh/chị nghĩ ai được lợi nhất từ cái chết của ông Kuroda?",
        "a": "Tôi không tiện nói, nhưng nghe đâu di chúc sắp được công bố lại."
      },
      {
        "q": "Anh/chị có nghe thấy âm thanh gì bất thường không?",
        "a": "Hình như có tiếng bước chân trên hành lang gỗ, nhưng tôi tưởng đó là gió."
      },
      {
        "q": "Cảm giác của anh/chị khi nghe tin dữ là gì?",
        "a": "Lạnh toát người. Giống như tuyết ngoài kia vậy."
      },
      {
        "q": "Anh/chị có mâu thuẫn gì với ông Kuroda gần đây không?",
        "a": "Chuyện đó... không liên quan đến vụ án đâu, thám tử à."
      },
      {
        "q": "Anh/chị có thấy ai rời khỏi phòng mình đêm đó không?",
        "a": "Trang viên này rộng lắm, tôi không để ý hết được."
      },
      {
        "q": "Trước khi mất, ông Kuroda có vẻ lo lắng điều gì không?",
        "a": "Ông ấy có nhận vài cuộc gọi lạ trong tuần qua, tôi chỉ biết vậy thôi."
      }
    ],
    "prolog": [
      "Mùa đông, năm hai mươi hai tuổi.\n\nCậu vừa tốt nghiệp Khoa Tội phạm học của Đại học Tổng hợp Tokyo với tấm bằng loại ưu, mang theo trong ba lô một cuốn sổ tay còn thơm mùi giấy mới và một niềm tin ngây ngô rằng công lý luôn có lời giải.",
      "Buổi sáng đầu tiên ở Sở Cảnh sát Quận Nagano, cậu được xếp vào phòng của Thanh tra Saeki Ren — người đàn ông trầm lặng với vết sẹo mờ nơi thái dương, chưa từng để lọt một vụ án nào trong hai mươi năm công tác.\n\n\"Tân binh,\" ông ta nói, không ngẩng đầu khỏi tách trà, \"hồ sơ đầu tiên của cậu đang đợi trên bàn.\"",
      "Đó là một cuộc gọi khẩn từ vùng núi: Trang viên Kuroda — dinh thự cổ của một trong những gia tộc giàu có và bí ẩn nhất Nagano — vừa báo mất liên lạc ngay giữa trận bão tuyết lớn nhất thập kỷ.\n\nChủ nhân trang viên, ông Kuroda Genzo, được tìm thấy đã chết ngay trong chính ngôi nhà của mình.",
      "Tuyết đã chặn mọi con đường xuống núi. Không xe nào vào được, không ai rời đi được. Tất cả những người có mặt trong trang viên đêm hôm trước — giờ đều là nghi phạm.\n\n\"Một vụ án kín trên núi tuyết,\" Saeki nói, kéo cao cổ áo khoác. \"Đúng kiểu cậu học trong sách, phải không?\"",
      "Cậu bước vào trang viên Kuroda lúc trời vừa tắt nắng. Đèn lồng giấy washi hắt bóng run rẩy lên những hành lang gỗ sồi cũ kỹ. Đâu đó trong ngôi nhà này, có một người vẫn đang mỉm cười như chưa từng có chuyện gì xảy ra.\n\nSaeki đặt tay lên vai cậu. \"Tôi sẽ không can thiệp. Đây là hồ sơ của cậu, tân binh. Chứng minh cho tôi thấy tấm bằng đó không chỉ để trưng bày.\"",
      "Trước khi bước vào, cậu lật lại hồ sơ vụ án một lần cuối.\n\nĐộ phức tạp của nó sẽ quyết định cậu phải thận trọng đến mức nào trong từng câu hỏi, từng lượt lục soát — vì ngoài kia, tuyết vẫn đang rơi, và hung thủ chỉ còn chờ cơn bão tan."
    ],
    "diffs": [
      {
        "id": "easy",
        "label": "Dễ",
        "n": 4,
        "strikes": 4,
        "budgetAdj": 0,
        "desc": "4 nghi phạm · thong thả điều tra"
      },
      {
        "id": "medium",
        "label": "Trung bình",
        "n": 5,
        "strikes": 3,
        "budgetAdj": -1,
        "desc": "5 nghi phạm · phải tính toán"
      },
      {
        "id": "hard",
        "label": "Khó",
        "n": 6,
        "strikes": 2,
        "budgetAdj": -2,
        "desc": "6 nghi phạm · không được phí một lượt nào"
      }
    ]
  }
];

export function validateKurodaStories(stories) {
  const errors = [];
  if (!Array.isArray(stories) || stories.length === 0) {
    return ["Cần ít nhất 1 cốt truyện"];
  }
  const ids = new Set();
  stories.forEach((s, i) => {
    const at = `Cốt truyện ${i + 1}${s?.title ? ` (${s.title})` : ""}`;
    if (!s || typeof s !== "object") { errors.push(`${at}: không phải object JSON`); return; }
    if (!s.id || typeof s.id !== "string") errors.push(`${at}: thiếu id (chuỗi)`);
    else if (ids.has(s.id)) errors.push(`${at}: id "${s.id}" bị trùng`);
    else ids.add(s.id);
    if (!s.title) errors.push(`${at}: thiếu title`);
    if (!Array.isArray(s.suspects) || s.suspects.length < 2) errors.push(`${at}: suspects cần ít nhất 2 nghi phạm`);
    else s.suspects.forEach((x, j) => { if (!x?.name) errors.push(`${at}: suspects[${j}] thiếu name`); });
    if (!Array.isArray(s.weapons) || s.weapons.length < 2) errors.push(`${at}: weapons cần ít nhất 2 hung khí`);
    if (!Array.isArray(s.rooms) || s.rooms.length < 1) errors.push(`${at}: rooms cần ít nhất 1 phòng`);
    if (!Array.isArray(s.evidences) || s.evidences.length < 1) errors.push(`${at}: evidences cần ít nhất 1 manh mối`);
    if (!Array.isArray(s.prolog) || s.prolog.length < 1) errors.push(`${at}: prolog cần ít nhất 1 đoạn dẫn truyện`);
    if (!Array.isArray(s.diffs) || s.diffs.length < 1) errors.push(`${at}: diffs cần ít nhất 1 mức độ khó`);
    else s.diffs.forEach((d, j) => {
      if (!d?.label || !(Number(d.n) >= 2) || !(Number(d.strikes) >= 1)) {
        errors.push(`${at}: diffs[${j}] cần label, n >= 2, strikes >= 1`);
      }
      if (Number(d.n) > (s.suspects?.length || 0)) {
        errors.push(`${at}: diffs[${j}].n (${d.n}) lớn hơn số nghi phạm (${s.suspects?.length || 0})`);
      }
    });
  });
  return errors;
}

export function blankKurodaStory(existing) {
  const base = JSON.parse(JSON.stringify(DEFAULT_KURODA_STORIES[0]));
  let n = (existing?.length || 0) + 1;
  const ids = new Set((existing || []).map((s) => s.id));
  while (ids.has(`cot-truyen-${n}`)) n += 1;
  base.id = `cot-truyen-${n}`;
  base.title = `Cốt truyện mới ${n}`;
  return base;
}
