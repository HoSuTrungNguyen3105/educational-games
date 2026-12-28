// Đọc file nhập danh sách (.xlsx/.xls/.csv) ở client thành mảng dòng JSON
// gửi lên /api/class-access/import/preview — server phân loại ok/trùng/lỗi,
// client không tự quyết định dòng nào tạo được.
//
// Cột nhận diện theo tiêu đề tiếng Việt/Anh (không phân biệt dấu/hoa thường):
// Họ tên (bắt buộc), Họ tên đầy đủ, Số điện thoại, Tên đăng nhập, Email,
// Mật khẩu, Vai trò, Lớp, Giới tính. Dòng trống bị bỏ; giữ số dòng gốc
// (__line) để báo lỗi đúng dòng trong file.

const COLUMN_ALIASES = {
  name: ["ho ten", "ho va ten", "name", "ten", "ten hoc sinh", "hoc sinh"],
  fullName: ["ho ten day du", "fullname", "full name"],
  phone: ["so dien thoai", "dien thoai", "phone", "sdt", "zalo", "so dien thoai phu huynh"],
  username: ["ten dang nhap", "username", "tai khoan"],
  email: ["email", "thu dien tu"],
  password: ["mat khau", "password"],
  role: ["vai tro", "role"],
  classCode: ["lop", "ma lop", "class", "classcode", "ten lop"],
  gender: ["gioi tinh", "gender"],
};

function foldHeader(value) {
  return String(value || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .trim().toLowerCase().replace(/\s+/g, " ");
}

/** Mảng 2 chiều (dòng đầu là tiêu đề) → { rows } hoặc { error }. */
export function rowsFromMatrix(matrix) {
  const lines = (Array.isArray(matrix) ? matrix : [])
    .map((cells, idx) => ({ cells: (cells || []).map((c) => String(c ?? "").trim()), line: idx + 1 }))
    .filter(({ cells }) => cells.some(Boolean));
  if (!lines.length) return { error: "File trống, không có dòng nào." };

  const headers = lines[0].cells.map(foldHeader);
  const colIndex = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const idx = headers.findIndex((h) => aliases.includes(h));
    if (idx >= 0) colIndex[field] = idx;
  }
  if (colIndex.name === undefined) {
    return { error: "File thiếu cột Họ tên. Tải file mẫu để xem đúng định dạng." };
  }
  const rows = lines.slice(1).map(({ cells, line }) => {
    const out = { __line: line };
    for (const [field, idx] of Object.entries(colIndex)) out[field] = cells[idx] || "";
    return out;
  }).filter((r) => r.name || r.username || r.email);
  if (!rows.length) return { error: "File chỉ có tiêu đề, chưa có dòng dữ liệu." };
  return { rows };
}

function parseCsvMatrix(text) {
  const clean = String(text || "").replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/)[0] || "";
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows;
}

/** File → { rows } | { error }. Hỗ trợ .xlsx/.xls (thư viện xlsx sẵn có) + .csv. */
export async function readImportFile(file) {
  const name = String(file?.name || "").toLowerCase();
  try {
    if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buffer), { type: "array" });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) return { error: "File Excel không có trang tính nào." };
      const matrix = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: "" });
      return rowsFromMatrix(matrix);
    }
    if (name.endsWith(".csv") || file.type === "text/csv") {
      return rowsFromMatrix(parseCsvMatrix(await file.text()));
    }
    return { error: "Chỉ nhận file .xlsx, .xls hoặc .csv." };
  } catch {
    return { error: "Không đọc được file. Kiểm tra file có đúng định dạng Excel/CSV không." };
  }
}

/** Tải file mẫu .xlsx đúng cột hệ thống nhận. */
export async function downloadImportTemplate() {
  const XLSX = await import("xlsx");
  const rows = [
    ["Họ tên", "Tên đăng nhập", "Email", "Số điện thoại", "Mật khẩu", "Vai trò", "Lớp", "Giới tính"],
    ["Nguyễn Văn An", "", "", "0901234567", "", "Học sinh", "2A5", "Nam"],
    ["Trần Thị Bình", "binhtt", "", "", "", "Học sinh", "2A5", "Nữ"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = rows[0].map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Danh sach");
  XLSX.writeFile(wb, "mau-nhap-danh-sach.xlsx");
}
