import { Star } from "lucide-react";
import { Select } from "../../../components/ui";
import { AVATAR_COLORS, GENDER_BADGE, GENDER_LABEL, ROLE_BY_ID, initialsOf } from "./shared.js";

/**
 * shared.jsx — component nhỏ DÙNG CHUNG cho mọi tab của bộ Công cụ lớp
 * học (badge giới tính, avatar chữ cái đầu, badge vai trò, bộ chọn lớp).
 * Hằng số/palette nằm ở shared.js cùng thư mục.
 */

export function GenderBadge({ gender }) {
  if (!gender || !GENDER_BADGE[gender]) return null;
  return (
    <span className={`class-tools-shared__text admin-pill ${GENDER_BADGE[gender]}`}>
      {GENDER_LABEL[gender]}
    </span>
  );
}

export function InitialAvatar({ name, size = 32 }) {
  let hash = 0;
  const text = String(name ?? "");
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return (
    <span
      className="class-tools-shared__text--2 admin-pill"
      style={{ width: size, height: size, background: color.bg, color: color.text, fontSize: Math.round(size * 0.38) }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

/** Tên kèm sao vàng nếu là học sinh "đặc biệt". */
export function StudentName({ student, className = "" }) {
  return (
    <span className={`class-tools-shared__text--3 admin-min-width-zero ${className}`}>
      <span className="class-tools-shared__text--4">{student.name}</span>
      {student.star && <Star className="class-tools-shared__star" />}
    </span>
  );
}

export function RoleBadge({ roleId }) {
  const role = ROLE_BY_ID[roleId];
  if (!role) return null;
  return (
    <span className={`class-tools-shared__text admin-pill ${role.badge}`}>
      {role.label}
    </span>
  );
}

/**
 * Bộ chọn lớp gọn cho các tab không có RosterPanel (Chia nhóm, Bảng điểm).
 * apiOnly (Chia nhóm/Chỗ ngồi): chỉ lớp THẬT từ hệ thống — bỏ lớp local
 * "chưa đặt tên" khỏi select vì nhóm/chỗ phải lưu theo lớp thật học sinh
 * mới nhận được. Chưa nạp lớp hệ thống nào thì báo rõ cách nạp.
 */
export function ClassPicker({ roster, className = "", apiOnly = false }) {
  const { classes, activeClass } = roster;
  const options = (apiOnly ? classes.filter((c) => c.source === "api" && c.apiClassId) : classes)
    .map((c) => ({ value: c.id, label: c.name || "Lớp hệ thống" }));
  if (!options.length) {
    return (
      <p className={`class-tools-shared__text--5 admin-muted-text ${className}`}>
        Chưa có lớp hệ thống nào — nạp lớp ở tab “Gọi tên” (khu Lớp từ hệ thống EduPlay) rồi quay lại.
      </p>
    );
  }
  const value = options.some((o) => o.value === activeClass?.id) ? activeClass.id : options[0].value;
  return (
    <div className={`class-tools-shared__layout admin-flex-row admin-min-width-zero ${className}`}>
      <span className="class-tools-shared__text--5 admin-muted-text">Lớp:</span>
      <div className="class-tools-shared__block admin-min-width-zero">
        <Select
          value={value}
          onChange={(id) => roster.setActiveClass(id)}
          options={options}
        />
      </div>
    </div>
  );
}

/** Trạng thái đồng bộ nhóm/chỗ ngồi lên hệ thống (useClassOrganizationSync). */
export function OrganizationSyncStatus({ sync }) {
  if (!sync?.isApiClass) {
    return (
      <p className="class-tools-shared__text--5 admin-muted-text">
        Chọn một lớp hệ thống để chia nhóm/xếp chỗ — kết quả lưu lên hệ thống, học sinh xem được ở Trang của bé → Lớp học.
      </p>
    );
  }
  const { status } = sync;
  if (!status?.message) return null;
  const time = status.at
    ? new Date(status.at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : "";
  return (
    <p className="class-tools-shared__text--5 admin-muted-text" role="status">
      {status.message}{status.state === "saved" && time ? ` (${time})` : ""}
    </p>
  );
}
