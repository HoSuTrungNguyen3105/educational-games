import { useState, useEffect, useRef } from "react";
import { Smartphone } from "lucide-react";

function getIsInstalled() {
  if (typeof window === "undefined") return false; // SSR
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
}

function getWasDismissed() {
  if (typeof localStorage === "undefined") return false; // SSR
  return localStorage.getItem("pwa-install-dismissed") === "1";
}

function setDismissed() {
  localStorage.setItem("pwa-install-dismissed", "1");
}

function clearDismissed() {
  localStorage.removeItem("pwa-install-dismissed");
}

export default function PWAInstallPrompt({ enabled = true }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const enabledRef = useRef(enabled);

  // Popup chỉ thuộc trang chủ. Rời home là ẩn ngay; sự kiện cài đặt vẫn
  // được giữ lại để khi quay về home mới hiện, không bật ở trang khác.
  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      setShowInstall(false);
    } else if (deferredPrompt && !getIsInstalled() && !getWasDismissed()) {
      setShowInstall(true);
    }
  }, [enabled, deferredPrompt]);

  useEffect(() => {
    if (getIsInstalled()) return;

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (enabledRef.current && !getWasDismissed()) setShowInstall(true);
    };

    const installedHandler = () => {
      setShowInstall(false);
      setDeferredPrompt(null);
      clearDismissed();
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", installedHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  // Fallback chỉ đếm khi đang ở home. Cleanup khi đổi route nên timer
  // không thể bật popup sau khi người dùng đã sang trang khác.
  useEffect(() => {
    if (!enabled || deferredPrompt || getIsInstalled() || getWasDismissed()) return;
    const fallbackTimer = setTimeout(() => {
      if (enabledRef.current && !getIsInstalled() && !getWasDismissed()) {
        setShowInstall(true);
      }
    }, 3000);
    return () => clearTimeout(fallbackTimer);
  }, [enabled, deferredPrompt]);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      // Fallback: hướng dẫn user manually install
      setShowHelp(true);
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowInstall(false);
      clearDismissed();
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowInstall(false);
    setDismissed();
  };

  if (!enabled || getIsInstalled() || !showInstall) {
    return null;
  }

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 animate-slide-up"
      style={{
        background: "var(--card, #fff)",
        border: "1px solid var(--line, #e5e7eb)",
        borderRadius: "1rem",
        boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
        padding: "16px 20px",
      }}
    >
      <div className="flex items-start gap-3">
        <div className="shrink-0 text-ink/50"><Smartphone className="w-7 h-7" /></div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-sm font-bold text-ink mb-0.5">Cài đặt ứng dụng</h3>
          <p className="text-xs mb-3" style={{ color: "var(--muted, #8A7C63)" }}>
            Thêm EduPlay vào màn hình chính để truy cập nhanh hơn!
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="px-4 py-1.5 rounded-xl text-xs font-bold text-white transition hover:opacity-90"
              style={{ background: "linear-gradient(135deg, var(--accent, #6C3BF5), var(--purple, #8b5cf6))" }}
            >
              Cài đặt
            </button>
            <button
              onClick={handleDismiss}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold transition hover:opacity-70"
              style={{ color: "var(--muted, #8A7C63)" }}
            >
              Để sau
            </button>
          </div>
          {showHelp && (
            <p className="text-xs mt-2" role="status" style={{ color: "var(--muted, #8A7C63)" }}>
              Mở menu trình duyệt rồi chọn “Thêm vào màn hình chính” nhé.
            </p>
          )}
        </div>
        <button
          onClick={handleDismiss}
          aria-label="Đóng thông báo cài đặt"
          className="text-lg shrink-0 leading-none opacity-40 hover:opacity-100 transition"
          style={{ color: "var(--ink, #1D2E4A)" }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
