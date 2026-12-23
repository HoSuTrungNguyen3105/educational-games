import { useEffect, useState } from "react";
import { API_BASE } from "../services/api";
import { useSiteConfig } from "../hooks/useSiteConfig.js";
import { getCachedAnimeTheme } from "../lib/siteConfig.js";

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

/** Vòng triệu hồi Anime Theme (SummonLoader) cho màn hình loading ban đầu.
 * Màu/tốc độ đọc biến --edu-anime-* trên <html> (script <head> đặt từ cache
 * trước khi vẽ) thay vì inline style theo state, để SSR + khung đầu đã đúng
 * theme và không lệch hydration. */
function SummonLoader() {
    return (
        <div className="wake-summon wake-loader wake-loader--summon" role="img" aria-label="Vòng triệu hồi đang tải">
            <svg className="wake-summon__runes" viewBox="0 0 150 150" aria-hidden="true">
                <circle cx="75" cy="75" r="70" /><circle cx="75" cy="75" r="52" />
            </svg>
            <span className="wake-summon__arc" aria-hidden="true" />
            <span className="wake-summon__arc wake-summon__arc--rev" aria-hidden="true" />
            <span className="wake-summon__core" aria-hidden="true" />
            {Array.from({ length: 14 }, (_, i) => (
                <span key={i} className="wake-summon__star" aria-hidden="true"
                    style={{ left: `${8 + ((i * 53) % 84)}%`, top: `${8 + ((i * 71) % 84)}%`, animationDelay: `${(i % 7) * 0.35}s` }} />
            ))}
            <span className="wake-summon__label">ĐANG TRIỆU HỒI</span>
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
    const siteCfg = useSiteConfig();
    const [cachedTheme] = useState(() => getCachedAnimeTheme());
    // Lần mở sau: cache cho loading đúng ngay khung đầu; public-config về
    // thì bản mới nhất thắng. Lần đầu chưa có cache sẽ chuyển khi API trả.
    const animeTheme = siteCfg.loaded ? siteCfg.animeTheme : cachedTheme;
    const summon = animeTheme?.loadingStyle === "summon";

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
            className={`wake-screen wake-screen--${summon ? "summon" : "current"}${phase === "completing" ? " wake-screen--completing" : ""}`}
            data-testid="server-wake-progress"
            data-phase={phase}
            role="status"
            aria-live="polite"
        >
            <div className="wake-card">
                {/* Nhân vật pixel Sao Vàng (star_mascot của agent-sprite-forge)
                  * chạy clip walk. metadata.json + sheet nay nằm ngay trong app
                  * (public/sprites/characters/star_mascot/) — repo forge
                  * là private nên link raw GitHub bị chặn, nhân vật biến
                  * mất khỏi màn hình loading (Nguyên bắt lỗi 21/12); index.html
                  * preload sẵn cả metadata lẫn sheet nên hiện gần như tức
                  * thì; trong tích tắc chờ sheet thì hiện KHUNG HÌNH PIXEL
                  * THẬT đầu tiên của clip walk làm fallback — vẫn là ảnh
                  * pixel, không phải SVG vẽ tay (bản SVG cũ đã bỏ hẳn ở
                  * #262). */}
                {/* Chạy bằng CSS steps() ngay từ khung đầu tiên — bản cũ
                    chờ nạp metadata + sheet rồi mới chuyển động nên nhân
                    vật đứng yên một lúc (Nguyên bắt lỗi 21/12). Sheet nội
                    bộ đã preload trong index.html. */}
                {/* Render CẢ HAI loader trong SSR: script <head> đã đặt
                    html[data-anime-loading] từ cache trước khi body vẽ và
                    CSS ẩn loader còn lại, nên chọn Vòng triệu hồi thì khung
                    đầu chỉ có vòng, không flash Sao pixel chờ hydrate/API.
                    Sau khi public-config về, cờ trên <html> + class
                    wake-screen--* cùng cập nhật theo cấu hình mới nhất. */}
                <SummonLoader />
                <div
                    className="wake-mascot wake-loader wake-loader--current"
                    role="img"
                    aria-label="Sao Vàng đang chạy"
                    style={{ backgroundImage: `url(${import.meta.env.BASE_URL}sprites/characters/star_mascot/sheets/walk_sheet.svg)` }}
                />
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
                            <span className="wake-loading__summon">Đang triệu hồi</span>
                            <span className="wake-loading__current">Loading</span>
                            <span className="wake-dots"><span>.</span><span>.</span><span>.</span></span>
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
