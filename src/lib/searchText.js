/**
 * searchText — so khớp tìm kiếm không phân biệt hoa thường và dấu tiếng Việt,
 * dùng chung cho các ô tìm kiếm ở trang quản lý và trang chủ học sinh.
 *
 * matchesQuery("thiep cuoi", item.label, item.id) → true với "Thiệp cưới".
 *
 * Khớp theo TỪNG TỪ (mọi từ trong câu tìm đều phải xuất hiện, không bắt
 * buộc đúng thứ tự/cụm liên tục) thay vì nguyên cụm: tìm "Giải Mã Mật
 * Thư Đồng Đội" vẫn ra thẻ "Giải Mã Mật Thư" — "đồng đội"/"cùng nhau"/
 * "coop" là hậu tố chế độ chơi, bé hay gõ thêm dù tên thẻ không có.
 * Chỉ bỏ hậu tố alias khi phần còn lại vẫn khớp; tìm riêng "đồng đội"
 * thì vẫn khớp theo nghĩa đen (trang chủ gắn alias này vào haystack
 * của thẻ coop nên tìm vậy ra đúng các game chơi cùng nhau).
 */
export function foldText(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/** Chuẩn hoá về các từ [a-z0-9] đã bỏ dấu: "Co-op!" → ["co", "op"]. */
function tokensOf(s) {
  return foldText(s).split(/[^a-z0-9]+/).filter(Boolean);
}

// Hậu tố chế độ chơi 2 người — các cách gọi tương đương của cùng một ý.
const COOP_ALIAS_TOKENS = new Set(["dong", "doi", "cung", "nhau", "coop", "co", "op", "team"]);

export function matchesQuery(query, ...texts) {
  const qTokens = tokensOf(query);
  if (qTokens.length === 0) return true;
  // Gộp mọi trường đem so khớp thành một haystack: từ khoá có thể nằm
  // rải ở tên + môn + mô tả, không nhất thiết cùng một trường.
  const haystack = tokensOf(texts.join(" ")).join(" ");
  if (!haystack) return false;
  const allPresent = (tokens) => tokens.every((t) => haystack.includes(t));
  if (allPresent(qTokens)) return true;
  // Bỏ hậu tố alias coop rồi khớp lại phần lõi (vd "... Đồng Đội").
  const core = qTokens.filter((t) => !COOP_ALIAS_TOKENS.has(t));
  return core.length > 0 && core.length < qTokens.length && allPresent(core);
}
