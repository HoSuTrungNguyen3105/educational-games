import { useEffect, useState } from "react";

/**
 * Ảnh QR sinh NGAY TẠI CLIENT bằng thư viện `qrcode` (dynamic import,
 * chỉ tải khi cần hiện mã) — mã truy cập không gửi qua dịch vụ QR bên
 * ngoài. Dùng chung cho trang quản trị, góc học sinh và phụ huynh nên
 * chỉ dùng inline style, không phụ thuộc CSS của từng bề mặt.
 */
export default function QrCodeImage({ value, size = 220, alt = "Mã QR" }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset ảnh cũ trước khi vẽ QR bất đồng bộ theo value mới
    setSrc("");
    setFailed(false);
    if (!value) return undefined;
    import("qrcode")
      .then((mod) => (mod.default || mod).toDataURL(value, {
        width: size * 2,
        margin: 2,
        errorCorrectionLevel: "M",
      }))
      .then((url) => { if (alive) setSrc(url); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [value, size]);

  if (failed) {
    return (
      <div style={{
        width: size, height: size, display: "flex", alignItems: "center",
        justifyContent: "center", textAlign: "center", padding: 16,
        border: "2px dashed #cbd5e1", borderRadius: 16, color: "#64748b",
        fontSize: 13, boxSizing: "border-box",
      }}>
        Không vẽ được QR — dùng mã chữ bên dưới
      </div>
    );
  }
  if (!src) {
    return (
      <div style={{
        width: size, height: size, display: "flex", alignItems: "center",
        justifyContent: "center", borderRadius: 16, background: "#f1f5f9",
        color: "#64748b", fontSize: 13,
      }}>
        Đang vẽ QR…
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      style={{ display: "block", borderRadius: 16, background: "#fff" }}
    />
  );
}
