import { Bell } from "lucide-react";

export default function ReminderToast({ reminder, onDismiss }) {
  if (!reminder) return null;
  return (
    <div className="gq-reminder">
      <div className="w-10 h-10 rounded-full bg-amber-100 grid place-items-center flex-shrink-0"><Bell className="w-5 h-5 text-amber-700" /></div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm">Nhắc nhở!</p>
        <p className="font-semibold text-sm">{reminder.title}</p>
        {reminder.message && <p className="text-xs text-slate-500 mt-0.5">{reminder.message}</p>}
      </div>
      <button onClick={onDismiss}
        className="text-xs bg-amber-500 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-amber-600 transition flex-shrink-0">
        OK
      </button>
    </div>
  );
}
