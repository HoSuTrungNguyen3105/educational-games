// Avatar danh sách theo giới tính thật: dùng 2 ảnh SVG chuẩn của dự án,
// không vẽ avatar SVG ghép lớp ở các danh sách học sinh nữa.
const SRC = {
  boy: "avatars/gender-boy.svg?v=20261229",
  girl: "avatars/gender-girl.svg?v=20261229",
};
export function normalizeGender(gender) {
  const g = String(gender || "").toLowerCase();
  if (["boy", "male", "nam", "m"].includes(g)) return "boy";
  if (["girl", "female", "nu", "nữ", "f"].includes(g)) return "girl";
  return null;
}
export default function GenderAvatar({ gender, name = "", size = 36, className = "" }) {
  const g = normalizeGender(gender);
  if (!g) {
    const initials = String(name || "?").trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase() || "?";
    return (
      <span className={className} aria-hidden="true" style={{ width: size, height: size, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#eef2ff", color: "#475569", fontWeight: 700, fontSize: Math.round(size * 0.36), flexShrink: 0 }}>{initials}</span>
    );
  }
  return (
    <img
      src={`${import.meta.env.BASE_URL}${SRC[g]}`}
      alt={name ? `Avatar ${name}` : g === "girl" ? "Bạn gái" : "Bạn trai"}
      width={size} height={size} loading="lazy" className={className}
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "contain", background: g === "girl" ? "#fff1f2" : "#eff6ff", flexShrink: 0 }}
    />
  );
}
