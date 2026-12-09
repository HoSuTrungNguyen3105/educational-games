/**
 * donation.js — thông tin ủng hộ cho web (modal Donate ở Cài đặt hồ sơ).
 *
 * Thông tin THẬT của Nguyên (cập nhật 2026-12-09 từ chính mã QR Cake
 * anh gửi): Cake by VPBank, STK = số điện thoại 0905413169.
 *
 * Mỗi mức ủng hộ (tier) có một mã QR VietQR ĐỘNG riêng trong
 * `src/assets/donate/` (qr-<số tiền>.svg): QR đã nhúng sẵn số tiền +
 * nội dung chuyển khoản của mức đó, sinh từ đúng payload của QR gốc
 * (merchant 546034 = Cake, STK 0905413169) và đã giải mã ngược để
 * kiểm chứng khớp từng ký tự trước khi đưa vào web. Đổi mức trong
 * modal là QR + dòng "Nội dung" đổi theo.
 */

export const DONATION = {
  bank: "Cake by VPBank",
  holder: "HO SU TRUNG NGUYEN",
  accountNo: "0905413169",
  /** Số câu đố toán phải giải đúng trước khi hiện QR (cổng chống bấm
   * nhầm của bản modal gốc — Nguyên chốt giữ lại 2026-12-09). */
  questionCount: 2,
  /** Lời nhắn hiện dưới cùng của modal. */
  note: "Cảm ơn bạn! Mọi khoản ủng hộ đều giúp EduPlay có thêm trò chơi và bài học mới cho các bé.",
  /** Các mức ủng hộ — `content` là nội dung chuyển khoản (không dấu,
   * đúng chuỗi đã nhúng trong QR của mức đó). */
  tiers: [
    { id: "my-tom", label: "Tặng gói mỳ tôm", amount: 10000, content: "Tang ban goi my tom" },
    { id: "ca-phe", label: "Tặng ly cà phê", amount: 50000, content: "Tang ban ly ca phe" },
    { id: "bat-pho", label: "Tặng bát phở", amount: 100000, content: "Tang ban bat pho" },
    { id: "buffet", label: "Tặng bữa buffet", amount: 500000, content: "Tang ban bua buffet" },
  ],
};

/** 10000 → "10.000đ" (đúng kiểu hiện trong modal mẫu). */
export const formatVnd = (n) => `${Number(n).toLocaleString("vi-VN")}đ`;
