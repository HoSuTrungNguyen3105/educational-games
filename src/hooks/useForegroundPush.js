import { useEffect } from "react";
import { onForegroundMessage } from "../firebase/messaging.js";
import { navigate } from "../lib/router.js";

export default function useForegroundPush(userAuth, setNotifications) {
  // Listen for foreground push messages
  useEffect(() => {
    if (!userAuth?.user) return;
    const unsubscribe = onForegroundMessage((payload) => {
      const data = payload.data || {};
      const title = data.title || payload.notification?.title || "Thông báo";
      // Backend lưu nội dung ở field "message"; payload push có thể gửi kèm "body" — lấy cả hai
      const body = data.message || data.body || payload.notification?.body || "";
      setNotifications(prev => [{
        id: `fg-${Date.now()}`,
        title,
        message: body,
        type: data.type || "SYSTEM",
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }, ...prev]);

      try {
        if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          const notif = new Notification(title, {
            body,
            icon: "/educational-games/eduplay-icon-192x192.png",
            badge: "/educational-games/eduplay-icon-192x192.png",
            tag: data.type || "eduplay-fg",
          });
          notif.onclick = () => {
            window.focus();
            if (data.type === "chat_message" || data.type === "CHAT" || data.conversationId?.startsWith?.("dm:")) {
              navigate("/chat");
            } else if (data.link) {
              navigate(data.link);
            }
            notif.close();
          };
        }
      } catch { /* ignore */ }

      // Play sound for reminder notifications
      if (data.sound !== "false" && (data.type === "REMINDER" || data.type === "REMINDER_CREATED")) {
        try {
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.type = "sine";
          osc.frequency.setValueAtTime(880, audioCtx.currentTime);
          osc.frequency.setValueAtTime(1100, audioCtx.currentTime + 0.1);
          osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2);
          gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
          osc.start(audioCtx.currentTime);
          osc.stop(audioCtx.currentTime + 0.5);
        } catch { /* ignore */ }
      }

      // Vibrate device with custom pattern
      if (data.vibrate !== "false" && navigator.vibrate) {
        function parseVibratePattern(str) {
          if (!str) return [200, 100, 200];
          if (str === "repeat") return "repeat";
          const nums = str.split(",").map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n >= 0);
          return nums.length > 0 ? nums : [200, 100, 200];
        }
        const vp = parseVibratePattern(data.vibratePattern);
        if (vp === "repeat") {
          function vibrateLoop() {
            navigator.vibrate([300, 100, 300, 100, 300]);
            window._fgVibrateInterval = setInterval(() => {
              navigator.vibrate([300, 100, 300, 100, 300]);
            }, 800);
          }
          vibrateLoop();
          setTimeout(() => { if (window._fgVibrateInterval) { clearInterval(window._fgVibrateInterval); window._fgVibrateInterval = null; } }, 30000);
        } else {
          navigator.vibrate(vp);
        }
      }
    });
    return unsubscribe;
  }, [userAuth?.user]);
}
