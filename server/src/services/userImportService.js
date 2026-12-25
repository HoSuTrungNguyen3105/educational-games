// services/userImportService.js
//
// Nhập người dùng hàng loạt từ CSV (Nguyên giao 2026-12-20): client đọc file
// CSV (Excel lưu dạng CSV) rồi gửi mảng dòng JSON; server tạo từng tài khoản
// qua createUser (cùng luật kiểm tra với tạo tay), gán lớp theo MÃ lớp hoặc
// TÊN lớp, trả danh sách đã tạo kèm mật khẩu để giáo viên phát cho học sinh.
// Dòng lỗi/trùng chỉ vào `errors`, không làm hỏng cả lượt nhập.

import crypto from "node:crypto";
import { getCollection } from "../db.js";
import { createUser, findByUsername } from "./authService.js";
import { httpError } from "../utils/response.js";

export const IMPORT_MAX_ROWS = 500;
const ROLES = new Set(["student", "teacher", "parent", "admin"]);

/** Họ tên → gốc tên đăng nhập: bỏ dấu, lấy tên + chữ cái đầu họ/đệm. */
export function usernameBase(name) {
  const parts = String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!parts.length) return "user";
  const last = parts[parts.length - 1];
  const initials = parts.slice(0, -1).map((p) => p[0]).join("");
  const base = `${last}${initials}`.slice(0, 24) || "user";
  // Tên quá ngắn (vd họ tên "An") đệm số để đủ tối thiểu 3 ký tự của
  // luật tên đăng nhập chuẩn, tránh dòng CSV tự sinh bị createUser chặn.
  return base.length >= 3 ? base : `${base}123`.slice(0, 3);
}

async function uniqueUsername(base) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = attempt === 0 ? base : `${base}${attempt + 1}`;
    if (!(await findByUsername(candidate))) return candidate;
  }
  return `${base}${crypto.randomInt(1000, 10000)}`;
}

function normalizeGender(value) {
  const v = String(value || "").trim().toLowerCase();
  if (["nam", "boy", "male", "m", "1"].includes(v)) return "boy";
  if (["nữ", "nu", "girl", "female", "f", "0"].includes(v)) return "girl";
  return undefined;
}

/**
 * rows: [{ name, username?, email?, password?, role?, classCode?, gender? }]
 * Mật khẩu trống → "123456" (ghi generatedPassword để giáo viên xem lại).
 * Tên đăng nhập trống → tự sinh từ họ tên, trùng thì thêm số.
 * Lớp: khớp theo mã lớp trước, sau đó theo tên lớp (không phân biệt hoa
 * thường); không tìm thấy lớp thì vẫn tạo tài khoản, báo trong errors dạng
 * cảnh báo kèm dòng.
 */
export async function importUsers(rows, { defaultPassword = "123456" } = {}) {
  if (!Array.isArray(rows) || !rows.length) throw httpError("Không có dòng nào để nhập", 400);
  if (rows.length > IMPORT_MAX_ROWS) {
    throw httpError(`Tối đa ${IMPORT_MAX_ROWS} dòng mỗi lần nhập`, 400);
  }
  const classes = await getCollection("classes").find({}).toArray();
  const classByCode = new Map(classes.map((c) => [String(c.code || "").toLowerCase(), c]));
  const classByName = new Map(classes.map((c) => [String(c.name || "").trim().toLowerCase(), c]));

  const created = [];
  const errors = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] || {};
    const line = i + 2; // dòng 1 là tiêu đề trong file CSV
    const name = String(row.name || "").trim();
    if (!name) { errors.push({ line, name, message: "Thiếu họ tên" }); continue; }
    const role = ROLES.has(String(row.role || "").trim().toLowerCase())
      ? String(row.role).trim().toLowerCase()
      : "student";
    const password = String(row.password || "").trim() || defaultPassword;
    try {
      const username = String(row.username || "").trim().toLowerCase()
        || (await uniqueUsername(usernameBase(name)));
      const user = await createUser({
        username,
        email: String(row.email || "").trim() || undefined,
        password,
        name,
        fullName: String(row.fullName || name).trim() || name,
        phone: String(row.phone || "").trim() || undefined,
        role,
        generatedPassword: password,
        gender: normalizeGender(row.gender),
      });
      let className = "";
      const classKey = String(row.classCode || "").trim().toLowerCase();
      if (classKey) {
        const cls = classByCode.get(classKey) || classByName.get(classKey);
        if (cls) {
          await getCollection("users").updateOne({ id: user.id }, { $set: { classId: cls.id } });
          className = cls.name || cls.code || "";
        } else {
          errors.push({ line, name, message: `Không tìm thấy lớp "${row.classCode}" — tài khoản đã tạo nhưng chưa gán lớp` });
        }
      }
      created.push({ name, fullName: user.fullName, phone: user.phone, username: user.username, password, role, className });
    } catch (e) {
      errors.push({ line, name, message: e.message || "Không tạo được tài khoản" });
    }
  }
  return { created, errors, total: rows.length };
}
