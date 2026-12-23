import { useState } from "react";
import { notificationService } from "../services/api.js";
import { requestNotificationPermission, getPushSupportStatus } from "../firebase/messaging.js";
import { clearAppCaches } from "../lib/appUpdate.js";

/** Thông báo đẩy + nút "Xóa cache" trong sheet menu. */
export default function usePushSettings() {
  const [resettingCache, setResettingCache] = useState(false);
  // Phản hồi riêng của nút "Xóa cache" — hiện ngay dưới nút trong sheet.
  // Trước đây dùng chung pushMessage: thông báo nằm ở mục Thông báo đẩy
  // (phía trên, có thể đã cuộn khuất) hoặc ở banner đầu trang BÊN DƯỚI lớp
  // phủ của sheet → bấm xong không thấy phản hồi gì, nhất là với khách.
  const [cacheMsg, setCacheMsg] = useState("");
  const [pushStatus, setPushStatus] = useState(() => getPushSupportStatus());
  const [testingPush, setTestingPush] = useState(false);
  const [pushMessage, setPushMessage] = useState("");

  const handleEnablePush = async () => {
    try {
      setPushMessage("Đang xin quyền thông báo...");
      const token = await requestNotificationPermission();
      setPushStatus(getPushSupportStatus());
      if (token) {
        await notificationService.registerDevice(token, "WEB");
        setPushMessage("Đã bật thông báo thành công!");
      } else {
        setPushMessage("Chưa thể cấp quyền. Hãy kiểm tra cài đặt trình duyệt hoặc thêm vào Màn hình chính.");
      }
    } catch (err) {
      setPushMessage("Lỗi: " + (err.message || "Không thể bật thông báo"));
    }
  };

  const handleTestPush = async () => {
    try {
      setTestingPush(true);
      setPushMessage("Đang gửi thông báo thử nghiệm...");
      const res = await notificationService.testPush();
      if (res?.sent > 0) {
        setPushMessage(`Đã gửi thông báo thành công tới ${res.sent} thiết bị!`);
      } else if (res?.reason === "no_registered_devices") {
        setPushMessage("Chưa có thiết bị nào được đăng ký. Hãy nhấn 'Bật thông báo đẩy' trước!");
      } else if (res?.reason === "fcm_not_configured") {
        setPushMessage("Backend Render chưa cấu hình FIREBASE_SERVICE_ACCOUNT.");
      } else {
        setPushMessage("Kết quả: " + JSON.stringify(res));
      }
    } catch (err) {
      setPushMessage("Lỗi gửi thông báo: " + (err.message || "Thất bại"));
    } finally {
      setTestingPush(false);
    }
  };

  const handleResetDevices = async () => {
    try {
      setPushMessage("Đang reset device token...");
      await notificationService.resetDevices();
      const token = await requestNotificationPermission();
      if (token) {
        await notificationService.registerDevice(token, "WEB");
        setPushMessage("Đã reset và đăng ký lại device thành công!");
      } else {
        setPushMessage("Đã xóa token cũ. Hãy bật lại thông báo để đăng ký mới.");
      }
      setPushStatus(getPushSupportStatus());
    } catch (err) {
      setPushMessage("Lỗi reset: " + (err.message || "Thất bại"));
    }
  };

  const handleResetCache = async () => {
    setResettingCache(true);
    try {
      // Dọn toàn bộ cache + huỷ đăng ký SW qua helper dùng chung với
      // luồng tự cập nhật bản mới (src/lib/appUpdate.js) — một logic
      // duy nhất cho cả nút thủ công lẫn tự động, không viết trùng.
      await clearAppCaches();

      // Clear localStorage (optional - only specific keys)
      localStorage.removeItem('gq_pwa_closed');
      localStorage.removeItem('gq_sound');

      setCacheMsg("Đã xóa cache thành công! Trang sẽ tự reload...");

      // Reload after 1 second
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err) {
      setCacheMsg("Lỗi xóa cache: " + (err.message || "Thất bại"));
    } finally {
      setResettingCache(false);
    }
  };

  return {
    pushStatus, testingPush, pushMessage, setPushMessage, resettingCache, cacheMsg,
    handleEnablePush, handleTestPush, handleResetDevices, handleResetCache,
  };
}
