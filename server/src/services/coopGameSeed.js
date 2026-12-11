/**
 * Seed game coop (học sinh + phụ huynh chơi cùng nhau trên 2 máy).
 *
 * Trước đây 4 file HTML trong src/games/coop/ không được nối vào hệ
 * thống: không template, không game trong DB nên không xuất hiện ở
 * trang chủ/danh mục. Hàm này chạy trong heavy-init của db.js mỗi lần
 * server khởi động, upsert idempotent:
 *   - template khớp theo fileName "coop/<slug>.html" (playMode "coop",
 *     HTML đóng gói cùng frontend — xem src/games/coop/index.js)
 *   - game khớp theo code "<slug>--coop" (playMode "classroom" để vào
 *     phòng chờ + hiện nút "Mời bố/mẹ chơi cùng", gameMode "custom"
 *     vì game tự sinh nội dung, không dùng ngân hàng câu hỏi)
 * Chỉ tạo khi chưa có; đã có thì chỉ đồng bộ metadata hiển thị, không
 * đụng số lượt chơi/trạng thái admin đã chỉnh (status giữ nguyên).
 */

const COOP_GAMES = [
  {
    slug: "quiz-coop",
    name: "Quiz Co-op — Trả Lời Cùng Nhau",
    description: "Hai người cùng trả lời câu hỏi, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Đố vui cùng nhau",
    category: "quiz",
    ring: "#6C63FF",
  },
  {
    slug: "math-coop",
    name: "Giải Toán Cùng Nhau",
    description: "Cùng nhau giải toán theo lượt, cả hai cùng đúng mới qua câu. Mời bố/mẹ chơi cùng trên máy khác.",
    subject: "Toán",
    topic: "Tính nhẩm cùng nhau",
    category: "math",
    ring: "#1B998B",
  },
  {
    slug: "memory-team",
    name: "Memory Team — Ghi Nhớ Đồng Đội",
    description: "Lật thẻ ghi nhớ theo lượt, tìm đủ các cặp cùng đồng đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Trí nhớ",
    category: "memory",
    ring: "#E4572E",
  },
  {
    slug: "noi-tu-coop",
    name: "Nối Từ Co-op — Thách Thức Từ Vựng",
    description: "Nối từ theo lượt với đồng đội, giữ mạng và tích điểm. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Việt",
    topic: "Từ vựng",
    category: "language",
    ring: "#F4B942",
  },
  {
    slug: "english-coop",
    name: "Đố Vui Tiếng Anh Cùng Nhau",
    description: "Hai người cùng trả lời câu hỏi tiếng Anh, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tiếng Anh",
    topic: "Từ vựng cùng nhau",
    category: "quiz",
    ring: "#3A86FF",
  },
  {
    slug: "count-coop",
    name: "Đếm Số Đồng Đội",
    description: "Cùng nhau đếm đồ vật thật nhanh và đúng, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Đếm số",
    category: "math",
    ring: "#06D6A0",
  },
  {
    slug: "picture-coop",
    name: "Đoán Hình Cùng Nhau",
    description: "Nhìn hình và cùng đoán đó là gì, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Tổng hợp",
    topic: "Đoán hình",
    category: "quiz",
    ring: "#FF70A6",
  },
  {
    slug: "sequence-coop",
    name: "Nối Dãy Đồng Đội",
    description: "Tìm số tiếp theo của dãy số cùng đồng đội, tích điểm cho đội. Mời bố/mẹ chơi cùng trên máy khác hoặc chơi với AI Bot.",
    subject: "Toán",
    topic: "Quy luật dãy số",
    category: "math",
    ring: "#8338EC",
  },
];

export async function ensureCoopGames(database) {
  const templates = database.collection("templates");
  const games = database.collection("games");
  const subjects = database.collection("subjects");
  const now = new Date().toISOString();
  let created = 0;

  for (const g of COOP_GAMES) {
    const fileName = `coop/${g.slug}.html`;
    const tpl = await templates.findOneAndUpdate(
      { fileName },
      {
        $set: {
          name: g.name,
          description: g.description,
          type: "play-to-win",
          category: g.category,
          ring: g.ring,
          fileName,
          htmlUrl: "",
          thumbnail: "",
          playMode: "coop",
          updatedAt: now,
        },
        $setOnInsert: { version: 1, status: "published", createdAt: now },
      },
      { upsert: true, returnDocument: "after" }
    );

    // subjectId suy từ tên môn nếu môn đã có trong DB (giống gameService).
    const subjectDoc = await subjects.findOne({ name: g.subject }).catch(() => null);
    const code = `${g.slug}--coop`;
    const existing = await games.findOne({ code });
    if (!existing) {
      await games.insertOne({
        name: g.name,
        description: g.description,
        subject: g.subject,
        subjectId: subjectDoc ? String(subjectDoc._id) : null,
        topic: g.topic,
        language: "vi",
        templateId: tpl._id,
        type: "play-to-win",
        gameMode: "custom",
        playMode: "classroom",
        deliveryMode: "online",
        status: "published",
        questionsCount: 0,
        playersCount: 0,
        code,
        config: null,
        createdAt: now,
        updatedAt: now,
      });
      created++;
    } else if (String(existing.templateId || "") !== String(tpl._id)) {
      await games.updateOne(
        { _id: existing._id },
        { $set: { templateId: tpl._id, updatedAt: now } }
      );
    }
  }
  return created;
}
