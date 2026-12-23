import { useEffect, useState } from "react";
import useReminderCheck from "./useReminderCheck.js";
import { playVibration, playReminderSound, stopVibrationLoop } from "../lib/reminderUtils.js";

export default function useReminderAlert(userId, seed) {
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem('gq_sound') !== '0'; } catch { return true; }
  });
  const { dueReminder, dismissDue } = useReminderCheck(userId, seed);

  const toggleSound = () => {
    setSoundOn((v) => {
      try { localStorage.setItem('gq_sound', v ? '0' : '1'); } catch { /* ignore */ }
      return !v;
    });
  };

  // Khi nhắc nhở tới giờ: rung + phát chuông theo đúng cấu hình của reminder đó.
  // (Trước đây modal hiện lên im lặng — đây chính là bug "cấu hình rung không có tác dụng".)
  useEffect(() => {
    if (!dueReminder) return;
    playVibration(dueReminder.vibratePattern, dueReminder.vibrate);
    // Nút 🔊 trên header tắt/bật chuông báo nhắc nhở.
    if (dueReminder.sound !== false && soundOn) playReminderSound();
    return () => stopVibrationLoop();
  }, [dueReminder, soundOn]);

  const handleDismissDue = () => {
    stopVibrationLoop();
    dismissDue();
  };

  return { dueReminder, handleDismissDue, soundOn, toggleSound };
}
