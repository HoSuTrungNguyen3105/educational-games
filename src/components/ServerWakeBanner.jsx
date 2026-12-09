import { useEffect, useState } from "react";
import { API_BASE } from "../services/api";
import PixelSprite from "./avatar/PixelSprite.jsx";

/**
 * ServerWakeBanner — màn hình Loading TOÀN MÀN HÌNH lúc mở app, theo mẫu
 * thẻ tối: nhân vật Sao chạy ở trên, câu khích lệ ở giữa, vòng tròn tiến
 * trình % ở dưới. Đồng thời làm nhiệm vụ "đánh thức" backend (Render gói
 * free ngủ sau một lúc không dùng, cần 30–60 giây để dậy).
 *
 * Cơ chế: lúc mở app, gọi GET {API_BASE}/api/health.
 *   · Màn hình hiện ngay từ lúc vào (vai trò splash) — tiến trình tự chạy
 *     dần về ~90% theo thời gian chờ thật, KHÔNG tự chạm 100%.
 *   · Máy chủ trả lời OK → vòng chạy nốt tới 100% rồi màn hình mờ dần đi.
 *   · Quá GIVE_UP_MS vẫn không được → hiện thông báo lỗi + nút Thử lại.
 *   · Nút "Chơi offline trong lúc chờ" luôn có để bé không bị chặn:
 *     tắt màn hình và vào app (đăng nhập/xu có thể chưa dùng được cho
 *     tới khi máy chủ dậy; game offline chơi bình thường).
 *
 * Các props slowMs/retryMs/giveUpMs/requestTimeoutMs chỉ để harness kiểm
 * chứng rút ngắn ngưỡng; App dùng component không props nên luôn chạy
 * đúng các hằng số production bên dưới.
 */
const SLOW_MS = 3000;
const RETRY_MS = 4000;
const GIVE_UP_MS = 90000;
const REQUEST_TIMEOUT_MS = 8000;

const QUOTES = [
    "Mỗi ngày mới là một cuộc phiêu lưu mới!",
    "Học hôm nay, tỏa sáng ngày mai.",
    "Chạy nhanh tới tri thức nào!",
    "Mỗi câu hỏi là một ngôi sao chờ bé khám phá.",
    "Cố lên nào, bé sắp tới đích rồi!",
];

async function ping(requestTimeoutMs = REQUEST_TIMEOUT_MS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), requestTimeoutMs);
    try {
        const res = await fetch(`${API_BASE}/api/health`, {
            cache: "no-store",
            signal: ctrl.signal,
        });
        return res.ok;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

/** Nhân vật Sao vàng đang chạy — SVG thuần + CSS animation (xem index.css). */
function RunningStar() {
    return (
        <svg className="wake-star" viewBox="0 0 200 170" aria-hidden="true" focusable="false">
            {/* vệt trang trí bay quanh, kiểu các dấu nhỏ trong ảnh mẫu */}
            <circle cx="34" cy="52" r="5" fill="none" stroke="#38e1c6" strokeWidth="3" />
            <circle cx="168" cy="30" r="6" fill="none" stroke="#ffd23e" strokeWidth="3" />
            <path d="M172 96 l10 10 M182 96 l-10 10" stroke="#ff6f91" strokeWidth="3" strokeLinecap="round" />
            <path d="M18 108 q6 -6 12 0" fill="none" stroke="#8ea2ff" strokeWidth="3" strokeLinecap="round" />
            <g className="wake-star__body">
                {/* chân sau + tay sau (mờ hơn, ở lớp dưới) */}
                <g className="wake-limb wake-limb--back-l">
                    <path d="M92 118 l-16 22" stroke="#e8a13a" strokeWidth="9" strokeLinecap="round" />
                </g>
                <g className="wake-limb wake-limb--back-r">
                    <path d="M64 84 l-24 10" stroke="#e8a13a" strokeWidth="8" strokeLinecap="round" />
                </g>
                {/* thân sao */}
                <path
                    d="M100 22 l13.5 27.4 30.2 4.4 -21.9 21.3 5.2 30.1 -27 -14.2 -27 14.2 5.2 -30.1 -21.9 -21.3 30.2 -4.4 Z"
                    fill="#ffd23e"
                    stroke="#f5a623"
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
                {/* mặt cười */}
                <circle cx="90" cy="66" r="4" fill="#26324d" />
                <circle cx="112" cy="66" r="4" fill="#26324d" />
                <path d="M92 80 q9 8 18 0" fill="none" stroke="#26324d" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="80" cy="76" r="4.5" fill="#ffb3c1" opacity="0.8" />
                <circle cx="122" cy="76" r="4.5" fill="#ffb3c1" opacity="0.8" />
                {/* chân trước + tay trước */}
                <g className="wake-limb wake-limb--front-l">
                    <path d="M108 118 l18 20" stroke="#f5a623" strokeWidth="9" strokeLinecap="round" />
                </g>
                <g className="wake-limb wake-limb--front-r">
                    <path d="M128 82 l24 -8" stroke="#f5a623" strokeWidth="8" strokeLinecap="round" />
                </g>
            </g>
            {/* bóng dưới chân */}
            <ellipse className="wake-star__shadow" cx="100" cy="156" rx="42" ry="6" fill="#000" opacity="0.35" />
        </svg>
    );
}

/** Vòng tròn tiến trình % — kiểu vòng ở cuối ảnh mẫu. */
function ProgressRing({ progress, failed }) {
    const R = 40;
    const C = 2 * Math.PI * R;
    const pct = Math.max(0, Math.min(100, progress));
    return (
        <div className="wake-ring" data-testid="server-wake-ring">
            <svg viewBox="0 0 100 100" className="wake-ring__svg" aria-hidden="true">
                <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="7" />
                <circle
                    cx="50"
                    cy="50"
                    r={R}
                    fill="none"
                    stroke={failed ? "#e5484d" : "#ffd23e"}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - pct / 100)}
                    transform="rotate(-90 50 50)"
                    className="wake-ring__value"
                />
            </svg>
            <span className="wake-ring__pct">{Math.round(pct)}%</span>
        </div>
    );
}

export default function ServerWakeBanner({
    slowMs = SLOW_MS,
    retryMs = RETRY_MS,
    giveUpMs = GIVE_UP_MS,
    requestTimeoutMs = REQUEST_TIMEOUT_MS,
} = {}) {
    // "ok" | "waking" | "failed" — trạng thái kết nối.
    const [status, setStatus] = useState("ok");
    // Đã có ít nhất một lần ping OK (kể cả lần đầu trả lời nhanh).
    const [booted, setBooted] = useState(false);
    const [attempt, setAttempt] = useState(0);
    // "active" | "completing" | "failed" | "hidden" — pha hiển thị.
    // Màn hình hiện ngay từ lúc vào app (active) thay vì chỉ hiện khi chậm.
    const [phase, setPhase] = useState("active");
    const [progress, setProgress] = useState(0);
    // Người dùng bấm "Chơi offline trong lúc chờ" → tắt hẳn màn hình.
    const [dismissed, setDismissed] = useState(false);
    const [quoteIdx, setQuoteIdx] = useState(0);
    const [prevStatus, setPrevStatus] = useState(status);
    const [prevBooted, setPrevBooted] = useState(booted);

    useEffect(() => {
        let cancelled = false;
        let slowTimer = null;
        let retryTimer = null;
        const startedAt = Date.now();

        // Quá slowMs mà chưa xong → chuyển nhãn sang "đang khởi động".
        slowTimer = setTimeout(() => {
            if (!cancelled) setStatus((s) => (s === "ok" ? "waking" : s));
        }, slowMs);

        const tryOnce = async () => {
            const ok = await ping(requestTimeoutMs);
            if (cancelled) return;
            if (ok) {
                clearTimeout(slowTimer);
                setBooted(true);
                setStatus("ok");
                return;
            }
            if (Date.now() - startedAt >= giveUpMs) {
                clearTimeout(slowTimer);
                setStatus("failed");
                return;
            }
            retryTimer = setTimeout(tryOnce, retryMs);
        };
        tryOnce();

        return () => {
            cancelled = true;
            clearTimeout(slowTimer);
            clearTimeout(retryTimer);
        };
    }, [attempt, slowMs, retryMs, giveUpMs, requestTimeoutMs]);

    // Ánh xạ trạng thái → pha hiển thị, theo pattern "điều chỉnh state
    // khi render" của React (không qua effect).
    if (status !== prevStatus) {
        setPrevStatus(status);
        if (status === "failed") {
            setPhase("failed");
        } else if (status === "ok" && phase === "failed") {
            setPhase("completing");
            setProgress(100);
        }
    }
    if (booted !== prevBooted) {
        setPrevBooted(booted);
        if (booted && phase === "active") {
            // Máy chủ đã trả lời: chạy nốt vòng tới 100% rồi mờ dần.
            setPhase("completing");
            setProgress(100);
        }
    }

    // Pha completing: chờ vòng đầy + mờ xong thì ẩn hẳn và reset.
    useEffect(() => {
        if (phase !== "completing") return;
        const t = setTimeout(() => {
            setPhase("hidden");
            setProgress(0);
        }, 850);
        return () => clearTimeout(t);
    }, [phase]);

    // Trong lúc chờ: tiến trình tiến dần về 90% theo thời gian chờ thật,
    // càng gần 90% càng chậm lại — không bao giờ tự chạm 100% khi chưa OK.
    useEffect(() => {
        if (phase !== "active") return;
        const startedAt = Date.now();
        const id = setInterval(() => {
            const elapsed = Date.now() - startedAt;
            setProgress(90 * (1 - Math.exp(-elapsed / 10000)));
        }, 100);
        return () => clearInterval(id);
    }, [phase, attempt]);

    // Xoay câu khích lệ trong lúc chờ.
    useEffect(() => {
        if (phase !== "active") return;
        const id = setInterval(() => setQuoteIdx((i) => (i + 1) % QUOTES.length), 4000);
        return () => clearInterval(id);
    }, [phase]);

    if (phase === "hidden" || dismissed) return null;

    const failed = phase === "failed";
    return (
        <div
            className={`wake-screen${phase === "completing" ? " wake-screen--completing" : ""}`}
            data-testid="server-wake-progress"
            data-phase={phase}
            role="status"
            aria-live="polite"
        >
            <div className="wake-card">
                {/* Nhân vật pixel Sao Vàng (star_mascot của agent-sprite-forge)
                  * chạy clip walk — nạp lỗi thì rơi về SVG vẽ tay bên dưới. */}
                <PixelSprite character="star_mascot" clip="walk" height={140} fallback={<RunningStar />} />
                {failed ? (
                    <>
                        <p className="wake-quote">Chưa kết nối được máy chủ.</p>
                        <p className="wake-hint">
                            Đăng nhập, xu và tiến độ có thể chưa dùng được; các game offline vẫn chơi bình thường.
                        </p>
                    </>
                ) : (
                    <>
                        <p className="wake-quote">&ldquo;{QUOTES[quoteIdx]}&rdquo;</p>
                        <p className="wake-quote-by">— EduPlay</p>
                        <p className="wake-loading" aria-label="Loading">
                            Loading<span className="wake-dots"><span>.</span><span>.</span><span>.</span></span>
                        </p>
                        {/* <p className="wake-hint">
                            {status === "waking"
                                ? "Máy chủ đang khởi động… có thể mất tới 1 phút ở lần mở đầu tiên."
                                : "Đang chuẩn bị lớp học cho bé…"}
                        </p> */}
                    </>
                )}
                <div
                    role="progressbar"
                    aria-label="Đang kết nối máy chủ"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress)}
                >
                    <ProgressRing progress={progress} failed={failed} />
                </div>
                <div className="wake-actions">
                    {failed && (
                        <button
                            type="button"
                            className="wake-btn wake-btn--primary"
                            onClick={() => {
                                setStatus("waking");
                                setPhase("active");
                                setProgress(0);
                                setAttempt((n) => n + 1);
                            }}
                        >
                            Thử lại
                        </button>
                    )}
                    {/* <button
                        type="button"
                        className="wake-btn"
                        onClick={() => setDismissed(true)}
                    >
                        Chơi offline trong lúc chờ
                    </button> */}
                </div>
            </div>
        </div>
    );
}
