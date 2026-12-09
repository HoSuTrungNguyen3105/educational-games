/**
 * DonateModal.jsx — modal Ủng hộ cho web, mở từ thẻ "Ủng hộ cho web"
 * trong Cài đặt hồ sơ (#/profile?panel=sec-settings).
 *
 * Giao diện theo đúng modal mẫu Nguyên gửi 2026-12-09 (app Kleaner):
 * modal TỐI, cột trái là các mức ủng hộ chọn một (radio), cột phải là
 * mã QR trong thẻ trắng, dưới là bảng thông tin ngân hàng có nút sao
 * chép ở dòng Số tài khoản + Nội dung. Chọn mức nào thì QR đổi sang
 * mã VietQR động của mức đó (đã nhúng sẵn số tiền + nội dung) và
 * dòng Nội dung đổi theo.
 *
 * Thông tin tài khoản + các mức nằm ở `src/config/donation.js`, ảnh
 * QR ở `src/assets/donate/`. (Bản cũ có cổng câu đố toán trước khi
 * hiện QR — Nguyên chốt bỏ khi đổi sang giao diện mẫu này.)
 */

import { useEffect, useState } from "react";
import { Check, Coffee, Copy, Heart, Soup, UtensilsCrossed, X } from "lucide-react";
import { DONATION, formatVnd } from "../../config/donation.js";
import qrMyTom from "../../assets/donate/qr-10000.svg";
import qrCaPhe from "../../assets/donate/qr-50000.svg";
import qrBatPho from "../../assets/donate/qr-100000.svg";
import qrBuffet from "../../assets/donate/qr-500000.svg";

const TIER_ICONS = {
  "my-tom": Soup,
  "ca-phe": Coffee,
  "bat-pho": Soup,
  buffet: UtensilsCrossed,
};

const TIER_QR = {
  "my-tom": qrMyTom,
  "ca-phe": qrCaPhe,
  "bat-pho": qrBatPho,
  buffet: qrBuffet,
};

export default function DonateModal({ onClose }) {
  const [tierId, setTierId] = useState(DONATION.tiers[0].id);
  const [copied, setCopied] = useState("");
  const tier = DONATION.tiers.find((t) => t.id === tierId) || DONATION.tiers[0];

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
    } catch { /* trình duyệt chặn clipboard */ }
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  }

  return (
    <div className="gq-scrim items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Ủng hộ cho web"
        className="w-full max-w-[680px] rounded-[28px] p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{ background: "#17171c", color: "#f4f4f5", border: "1px solid rgba(255,255,255,.08)" }}
      >
        {/* đầu */}
        <div className="flex items-center justify-between mb-5">
          <p className="font-display text-xl font-extrabold">Donate</p>
          <button onClick={onClose} aria-label="Đóng"
            className="rounded-full p-1.5 text-white/50 hover:text-white hover:bg-white/10 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-[1fr_232px]">
          {/* các mức ủng hộ */}
          <div className="space-y-2.5" role="radiogroup" aria-label="Mức ủng hộ">
            {DONATION.tiers.map((t) => {
              const Icon = TIER_ICONS[t.id] || Soup;
              const active = t.id === tierId;
              return (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTierId(t.id)}
                  className="w-full flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition active:scale-[.99]"
                  style={{
                    border: `1.5px solid ${active ? "#8b5cf6" : "rgba(255,255,255,.09)"}`,
                    background: active ? "rgba(139,92,246,.13)" : "rgba(255,255,255,.02)",
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0" style={{ color: active ? "#a78bfa" : "rgba(255,255,255,.45)" }} />
                  <span className="flex-1 min-w-0 font-bold text-[15px]">{t.label}</span>
                  <span className="shrink-0 text-sm font-semibold" style={{ color: "rgba(255,255,255,.55)" }}>
                    {formatVnd(t.amount)}
                  </span>
                  <span
                    className="shrink-0 grid place-items-center w-[22px] h-[22px] rounded-full"
                    style={{
                      border: `2px solid ${active ? "#8b5cf6" : "rgba(255,255,255,.25)"}`,
                      background: active ? "#8b5cf6" : "transparent",
                    }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* QR của mức đang chọn */}
          <div className="relative self-start rounded-3xl bg-white p-3.5 shadow-lg">
            <img
              src={TIER_QR[tier.id]}
              alt={`Mã QR ủng hộ ${formatVnd(tier.amount)}`}
              className="w-full h-auto block"
              draggable={false}
            />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full bg-white shadow-md">
              <Heart className="w-5 h-5" style={{ color: "#ff4d6d" }} fill="currentColor" />
            </span>
          </div>
        </div>

        {/* thông tin chuyển khoản */}
        <dl
          className="mt-5 rounded-2xl overflow-hidden"
          style={{ border: "1px solid rgba(255,255,255,.09)", background: "rgba(255,255,255,.02)" }}
        >
          <Row first label="Ngân hàng" value={DONATION.bank} />
          <Row label="Số tài khoản" value={DONATION.accountNo} onCopy={copy} copyKey="stk" copied={copied} />
          <Row label="Chủ tài khoản" value={DONATION.holder} />
          <Row label="Nội dung" value={tier.content} onCopy={copy} copyKey="nd" copied={copied} />
        </dl>

        <p className="mt-4 text-xs leading-relaxed" style={{ color: "rgba(255,255,255,.4)" }}>
          {DONATION.note}
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, onCopy, copyKey, copied, first }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3"
      style={first ? undefined : { borderTop: "1px solid rgba(255,255,255,.06)" }}
    >
      <dt className="w-28 shrink-0 text-[13px]" style={{ color: "rgba(255,255,255,.45)" }}>{label}</dt>
      <dd className="flex-1 min-w-0 font-bold text-[15px] break-all">{value}</dd>
      {onCopy && (
        <button
          onClick={() => onCopy(value, copyKey)}
          aria-label={`Sao chép ${label}`}
          className="shrink-0 rounded-lg p-1.5 transition hover:bg-white/10"
          style={{ color: copied === copyKey ? "#34d399" : "rgba(255,255,255,.4)" }}
        >
          {copied === copyKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}
