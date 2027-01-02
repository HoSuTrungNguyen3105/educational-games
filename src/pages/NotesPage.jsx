import { useEffect, useRef, useState } from "react";
import { navigate } from "../lib/router.js";
import { Loader } from "../components/ui";
import StudentPageHeader from "../components/student/StudentPageHeader.jsx";
import { apiFetch } from "../services/api.js";

// Trang Sổ ghi chú — route #/ghi-chu. Nội dung là file HTML tĩnh
// `public/soghichu.html` (giữ nguyên giao diện của Nguyên) render qua
// srcDoc. Đồng bộ theo tài khoản: trước khi hiện iframe, tải ghi chú
// từ GET /api/notes/me và merge theo id (bản updatedAt mới hơn thắng)
// vào localStorage `snr_notes_v1` mà file HTML đọc; sau đó theo dõi
// localStorage thay đổi và PUT /api/notes/me. Chưa đăng nhập (401)
// thì giữ nguyên hành vi local như cũ.
const NOTES_URL = `${import.meta.env.BASE_URL || "/"}soghichu.html`;
const LOCAL_KEY = "snr_notes_v1";

function readLocal() {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function mergeNotes(local, server) {
  const byId = new Map();
  for (const n of [...server, ...local]) {
    if (!n?.id) continue;
    const cur = byId.get(n.id);
    if (!cur || String(n.updatedAt || "") >= String(cur.updatedAt || "")) byId.set(n.id, n);
  }
  return [...byId.values()];
}

export default function NotesPage() {
  const [html, setHtml] = useState("");
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [synced, setSynced] = useState(false);
  const lastSentRef = useRef("");

  useEffect(() => {
    let active = true;
    setFailed(false);
    (async () => {
      // Đồng bộ từ server trước khi iframe đọc localStorage.
      try {
        const data = await apiFetch("/notes/me", { _noCache: true });
        const serverNotes = Array.isArray(data?.notes) ? data.notes : [];
        const merged = mergeNotes(readLocal(), serverNotes);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(merged)); } catch { /* bỏ qua */ }
        lastSentRef.current = JSON.stringify(merged);
        if (active) setSynced(true);
        if (JSON.stringify(merged) !== JSON.stringify(serverNotes)) {
          apiFetch("/notes/me", { method: "PUT", body: { notes: merged } }).catch(() => {});
        }
      } catch { /* chưa đăng nhập/mạng lỗi: dùng bản local */ }
      try {
        const res = await fetch(NOTES_URL);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (active) setHtml(text || "");
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => { active = false; };
  }, [reloadKey]);

  // Đẩy thay đổi local lên tài khoản (kiểm tra mỗi 2 giây + khi ẩn tab).
  useEffect(() => {
    if (!synced) return undefined;
    const push = () => {
      const current = localStorage.getItem(LOCAL_KEY) || "[]";
      if (current === lastSentRef.current) return;
      lastSentRef.current = current;
      let notes = [];
      try { notes = JSON.parse(current); } catch { return; }
      apiFetch("/notes/me", { method: "PUT", body: { notes } }).catch(() => {
        lastSentRef.current = "";
      });
    };
    const t = setInterval(push, 2000);
    document.addEventListener("visibilitychange", push);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", push); push(); };
  }, [synced]);

  return (
    <div className="fixed inset-0 flex flex-col bg-paper">
      <div className="shrink-0 border-b-2 border-ink/10 bg-paper2 px-4 pt-5 sm:px-6">
        <StudentPageHeader title="📒 Sổ ghi chú" subtitle={synced ? "Ghi chú của bé · đã đồng bộ theo tài khoản" : "Ghi chú của bé"} onBack={() => navigate("/")} className="mb-3" />
      </div>
      <div className="relative flex-1">
        {failed ? (
          <div className="absolute inset-0 grid place-items-center px-5">
            <div className="text-center max-w-md">
              <p className="font-display text-lg font-bold text-ink">Chưa mở được sổ ghi chú</p>
              <p className="mt-1 text-sm text-ink/60">File ghi chú chưa tải về được. Hãy thử lại nhé.</p>
              <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="mt-4 rounded-full border-2 border-ink bg-paper2 px-4 py-2 text-sm font-extrabold text-ink shadow-sm hover:bg-white">Thử lại</button>
            </div>
          </div>
        ) : html ? (
          <iframe title="Sổ ghi chú" srcDoc={html} sandbox="allow-scripts allow-same-origin allow-modals" className="absolute inset-0 h-full w-full border-0" />
        ) : (
          <div className="absolute inset-0 grid place-items-center"><Loader label="Đang mở sổ ghi chú..." /></div>
        )}
      </div>
    </div>
  );
}
