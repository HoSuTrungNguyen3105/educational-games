/**
 * DonateModal.jsx — modal Ủng hộ cho web, mở từ khối "Ủng hộ cho web"
 * ở cuối footer trang chủ (chuyển từ Cài đặt hồ sơ ngày 2026-12-20).
 *
 *   Bước 1  Giải câu đố phép tính — sai thì báo và không qua được
 *           (Nguyên chốt giữ lại bước này 2026-12-09).
 *   Bước 2  Giải đúng hết → modal Donate: 4 mức ủng hộ chọn một ở
 *           cột trái, mã QR trong thẻ trắng ở cột phải, dưới là
 *           bảng thông tin ngân hàng có nút sao chép. Chọn mức nào
 *           QR đổi sang mã VietQR động của mức đó (nhúng sẵn số
 *           tiền + nội dung). Bố cục theo modal mẫu Nguyên gửi,
 *           THEME HỒNG TRẮNG giống thẻ câu đố (Nguyên chốt 2026-12-09).
 *
 * Thông tin tài khoản + các mức nằm ở `src/config/donation.js`, ảnh
 * QR ở `src/assets/donate/`.
 *
 * Căn giữa + phủ kín màn hình: modal render qua createPortal ra
 * document.body và tự dựng lớp phủ fixed inset-0. Trước đây nó mượn
 * class `gq-scrim` (không có rule CSS nền ở đâu cả) nên hiện thành
 * khối thường trong trang; bản fixed đầu tiên vẫn bị một khoảng
 * trắng ở mép trên vì trang Hồ sơ có khung bọc tạo containing block
 * cho phần tử fixed — portal ra body thoát hẳn khung đó.
 */

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { Check, Coffee, Copy, Heart, Soup, UtensilsCrossed, X } from "lucide-react";
import { DONATION, formatVnd } from "../../config/donation.js";
import { useMathQuestions } from "../../lib/mathGate.js";
import { Input } from "../ui";
import { IconCheck } from "../ui/index.js";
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
  const [step, setStep] = useState("quiz"); // quiz | done

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{ background: "rgba(12,12,18,.62)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
    >
      {step === "quiz" ? (
        <QuizCard onSolved={() => setStep("done")} onClose={onClose} />
      ) : (
        <DonateCard onClose={onClose} />
      )}
    </div>,
    document.body,
  );
}

/* ── Bước 1: câu đố toán (giữ nguyên bản gốc) ─────────────────────── */
function QuizCard({ onSolved, onClose }) {
  const questions = useMathQuestions(DONATION.questionCount);
  const [answers, setAnswers] = useState([]);
  const [errors, setErrors] = useState([]);
  const [shaking, setShaking] = useState(false);

  function submit(e) {
    e.preventDefault();
    const wrong = questions.map((q, i) => Number(answers[i]) !== q.a);
    setErrors(wrong);
    if (wrong.some(Boolean)) {
      setShaking(true);
      setTimeout(() => setShaking(false), 400);
      return;
    }
    onSolved();
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden ${
        shaking ? "animate-[popIn_.35s_ease]" : ""
      }`}
    >
      <div className="flex items-center justify-between px-5 py-4"
        style={{ background: "linear-gradient(120deg,#ff6fb5,#ff9ec7)" }}>
        <div className="flex items-center gap-2 text-white">
          <Heart className="w-5 h-5" fill="currentColor" />
          <div>
            <p className="font-display font-extrabold leading-tight">Ủng hộ cho web</p>
            <p className="text-[11px] opacity-90">Giải đúng để xem mã QR nhé bé!</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Đóng"
          className="text-white/90 hover:text-white"><X className="w-5 h-5" /></button>
      </div>

      <form onSubmit={submit} className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
        <p className="text-sm text-ink/70 leading-relaxed">
          Bé giải giúp các phép tính sau đây nhé. Sai thì làm lại nha!
        </p>

        {questions.map((q, i) => (
          <div key={i}>
            <label className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-3">
              <span className="min-w-0 whitespace-nowrap rounded-xl px-3 py-2.5 font-mono text-[15px] font-bold"
                style={{ background: "var(--bg)" }}>
                {i + 1}. {q.q} =
              </span>
              <Input
                type="number"
                inputMode="numeric"
                value={answers[i] ?? ""}
                onChange={(val) => setAnswers((prev) => {
                  const next = [...prev];
                  next[i] = val;
                  return next;
                })}
                aria-invalid={errors[i] ? "true" : undefined}
                className="min-w-0 rounded-xl border-2 px-3 py-2.5 text-center font-mono text-[15px] font-bold focus:outline-none"
                style={{
                  borderColor: errors[i] ? "#e8443c" : "var(--line)",
                  background: errors[i] ? "#fff1f1" : "var(--card)",
                  color: "var(--ink)",
                }}
                variant="default"
              />
            </label>
            {errors[i] && <p className="mt-1 text-xs font-semibold text-red-500">Chưa đúng, thử lại nha!</p>}
          </div>
        ))}

        <button type="submit"
          className="w-full rounded-2xl bg-gold text-white py-3 font-display font-extrabold shadow hover:brightness-105 active:scale-[.98] transition">
          Kiểm tra đáp án
        </button>
      </form>
    </div>
  );
}

/* ── Bước 2: modal Donate (theme HỒNG TRẮNG như thẻ câu đố) ──────── */
function DonateCard({ onClose }) {
  const [tierId, setTierId] = useState(DONATION.tiers[0].id);
  const [copied, setCopied] = useState("");
  const tier = DONATION.tiers.find((t) => t.id === tierId) || DONATION.tiers[0];

  async function copy(text, key) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
    }
    setCopied(ok ? key : `${key}-fail`);
    setTimeout(() => setCopied(""), 1600);
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="Ủng hộ cho web"
      className="w-full max-w-[680px] rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
      style={{ color: "var(--ink)" }}
    >
      {/* đầu — dải hồng như thẻ câu đố */}
      <div className="flex items-center justify-between px-5 py-4"
        style={{ background: "linear-gradient(120deg,#ff6fb5,#ff9ec7)" }}>
        <div className="flex items-center gap-2 text-white">
          <Heart className="w-5 h-5" fill="currentColor" />
          <div>
            <p className="font-display font-extrabold leading-tight">Donate</p>
            <p className="text-[11px] opacity-90">Cảm ơn bạn đã ủng hộ EduPlay!</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Đóng"
          className="text-white/90 hover:text-white"><X className="w-5 h-5" /></button>
      </div>

      <div className="p-5">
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
                    border: `1.5px solid ${active ? "#ff6fb5" : "var(--line)"}`,
                    background: active ? "#fff0f6" : "#fff",
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0" style={{ color: active ? "#f43f8e" : "rgba(30,27,40,.38)" }} />
                  <span className="flex-1 min-w-0 font-bold text-[15px]">{t.label}</span>
                  <span className="shrink-0 text-sm font-semibold text-ink/50">
                    {formatVnd(t.amount)}
                  </span>
                  <span
                    className="shrink-0 grid place-items-center w-[22px] h-[22px] rounded-full"
                    style={{
                      border: `2px solid ${active ? "#ff6fb5" : "rgba(30,27,40,.25)"}`,
                      background: active ? "#ff6fb5" : "transparent",
                    }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3.5} />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* QR của mức đang chọn */}
          <div className="relative self-start rounded-3xl bg-white p-3.5"
            style={{ border: "2px solid var(--line)" }}>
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
          style={{ border: "1px solid var(--line)", background: "var(--bg)" }}
        >
          <Row first label="Ngân hàng" value={DONATION.bank} />
          <Row label="Số tài khoản" value={DONATION.accountNo} onCopy={copy} copyKey="stk" copied={copied} />
          <Row label="Chủ tài khoản" value={DONATION.holder} />
          <Row label="Nội dung" value={tier.content} onCopy={copy} copyKey="nd" copied={copied} />
        </dl>

        <p className="mt-4 text-xs leading-relaxed text-ink/55">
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
      style={first ? undefined : { borderTop: "1px solid var(--line)" }}
    >
      <dt className="w-28 shrink-0 text-[13px] font-bold text-ink/50">{label}</dt>
      <dd className="flex-1 min-w-0 font-bold text-[15px] break-all">{value}</dd>
      {onCopy && (
        <button
          onClick={() => onCopy(value, copyKey)}
          aria-label={`Sao chép ${label}`}
          className="shrink-0 rounded-lg p-1.5 transition hover:bg-ink/5"
          style={{ color: copied === copyKey ? "#059669" : "rgba(30,27,40,.4)" }}
        >
          {copied === copyKey ? <IconCheck className="w-4 h-4" /> : copied === `${copyKey}-fail` ? <span className="text-xs font-bold text-red-500">Chưa chép được</span> : <Copy className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}
