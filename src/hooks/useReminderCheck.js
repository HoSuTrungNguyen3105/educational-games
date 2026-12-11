import { useEffect, useState, useCallback } from "react";
import { reminderService } from "../services/api.js";

/**
 * useReminderCheck — Polls for due reminders every 30s and shows an alert.
 * Returns { dueReminder, dismissDue }.
 */
export default function useReminderCheck(authToken, seedDue) {
  // seedDue !== undefined: nhắc tới hạn đã có từ API gộp /api/home →
  // hiện ngay, bỏ lượt check đầu; polling 30s giữ nguyên.
  const [dueReminder, setDueReminder] = useState(null);

  const dismissDue = useCallback(async () => {
    if (!dueReminder) return;
    try {
      await reminderService.trigger(dueReminder.id);
    } catch { /* ignore */ }
    setDueReminder(null);
  }, [dueReminder]);

  useEffect(() => {
    if (!authToken) return;

    let active = true;
    const check = async () => {
      try {
        const due = await reminderService.getDue();
        if (active && due && due.length > 0) {
          setDueReminder((prev) => prev || due[0]);
        }
      } catch { /* ignore */ }
    };

    if (seedDue === "__pending__") {
      // chờ API gộp, polling 30s vẫn chạy
    } else if (seedDue !== undefined) {
      if (seedDue && seedDue.length > 0) setDueReminder((prev) => prev || seedDue[0]);
    } else {
      check();
    }
    const interval = setInterval(check, 30000);
    return () => { active = false; clearInterval(interval); };
  }, [authToken, seedDue]);

  return { dueReminder, dismissDue };
}
