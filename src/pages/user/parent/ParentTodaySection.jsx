import { useCallback, useEffect, useState } from "react";
import { Button, Input, Select } from "../../../components/ui";
import { hubService } from "../../../services/api.js";
import { navigate } from "../../../lib/router.js";
import SectionState from "./SectionState.jsx";
import { btnPrimary, cardCls } from "./parentStyles.js";

// PH5 tổng quan tất cả con + PH3 kèm 10 phút + PH8 lịch + PH1 kênh gửi + PH7 cỡ chữ/FAQ
export default function ParentTodaySection({ showToast, onPickChild }) {
  const [data, setData] = useState(null);
  const [prefs, setPrefs] = useState(null);
  const [channels, setChannels] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [hub, p] = await Promise.all([hubService.parentToday(), hubService.parentPrefs()]);
      setData(hub); setPrefs(p.prefs); setChannels(p.channels || {});
    } catch (e) { setError(e.message || "Không tải được hôm nay của các con."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function savePrefs(next) {
    setPrefs(next);
    try { const r = await hubService.saveParentPrefs(next); setPrefs(r.prefs);
      document.documentElement.style.setProperty("--parent-font-scale", r.prefs.fontScale);
      showToast?.("Đã lưu cài đặt phụ huynh", "success");
    } catch (e) { showToast?.(e.message || "Lưu thất bại", "error"); }
  }
  async function sendDigest() {
    try { const r = await hubService.sendDigest();
      const label = { sent: "đã gửi", not_configured: "chưa cấu hình", quiet_hours: "đang giờ yên lặng", already_sent_today: "đã gửi hôm nay", disabled: "đang tắt" };
      showToast?.(`Email: ${label[r.results.email] || r.results.email} · Push: ${label[r.results.push] || r.results.push} · Zalo: ${label[r.results.zalo] || r.results.zalo}`, "success");
    } catch (e) { showToast?.(e.message || "Gửi thất bại", "error"); }
  }
  async function downloadIcs() {
    try { const blob = await hubService.calendarIcs();
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = "eduplay-lich-cua-con.ics"; a.click(); URL.revokeObjectURL(url);
    } catch (e) { showToast?.(e.message || "Không tải được lịch", "error"); }
  }

  return (
    <SectionState loading={loading} error={error} onRetry={load}>
      <div className="parent-hub">
        <h1 className="parent-hub__title">Hôm nay của các con</h1>
        {!data?.children?.length && <p className="parent-hub__text">Chưa liên kết con nào. Vào mục Quản lí con để liên kết bằng mã của con.</p>}
        <div className="parent-hub__grid">
          {(data?.children || []).map(({ child, overdue, dueSoon, tonight }) => (
            <article key={child.id} className={`${cardCls} parent-hub__card`}>
              <h2 className="parent-hub__card-title">{child.name}</h2>
              <p className="parent-hub__text">{overdue.length} bài quá hạn · {dueSoon.length} bài sắp hạn</p>
              <h3 className="parent-hub__subtitle">Tối nay kèm con 10 phút</h3>
              <ol className="parent-hub__steps">
                {tonight.steps.map((s, i) => <li key={i}><b>{s.minutes} phút — {s.title}</b><br />{s.detail}</li>)}
              </ol>
              <p className="parent-hub__note">{tonight.dont}</p>
              <Button className={btnPrimary} onClick={() => { onPickChild?.(child.id); navigate("/parent/assignments"); }}>Xem bài của {child.name}</Button>
            </article>
          ))}
        </div>

        <section className={`${cardCls} parent-hub__card`}>
          <h2 className="parent-hub__card-title">Lịch của con</h2>
          <p className="parent-hub__text">Tải file lịch (.ics) cho Apple Calendar/điện thoại, hoặc thêm từng lịch vào Google Calendar.</p>
          <Button className={btnPrimary} onClick={downloadIcs}>Tải lịch .ics</Button>
          <ul className="parent-hub__steps">
            {(data?.events || []).slice(0, 8).map((e) => (
              <li key={e.id}>{new Date(e.start).toLocaleString("vi-VN")} — {e.title}{" "}
                <a href={e.googleUrl} target="_blank" rel="noreferrer">Thêm vào Google Calendar</a></li>
            ))}
          </ul>
        </section>

        {prefs && (
          <section className={`${cardCls} parent-hub__card`}>
            <h2 className="parent-hub__card-title">Cỡ chữ & nhận tóm tắt</h2>
            <label className="parent-hub__label">Cỡ chữ (mặc định lớn)
              <Select variant="plain" eventChange value={String(prefs.fontScale)}
                onChange={(e) => savePrefs({ ...prefs, fontScale: Number(e.target.value) })}>
                <option value="1">Thường</option><option value="1.15">Lớn</option>
                <option value="1.3">Rất lớn</option><option value="1.45">Cực lớn</option>
              </Select>
            </label>
            {["email", "push", "zalo"].map((c) => (
              <label key={c} className="parent-hub__label">
                <Input variant="plain" eventChange type="checkbox" checked={Boolean(prefs.channels[c])}
                  onChange={(e) => savePrefs({ ...prefs, channels: { ...prefs.channels, [c]: e.target.checked } })} />
                {" "}{c === "email" ? "Email" : c === "push" ? "Thông báo đẩy" : "Zalo"} — {channels[c]?.note || ""}
              </label>
            ))}
            <p className="parent-hub__text">Giờ yên lặng {prefs.quietStart}h–{prefs.quietEnd}h, mỗi kênh tối đa 1 tóm tắt/ngày để tránh spam.</p>
            <Button className={btnPrimary} onClick={sendDigest}>Gửi tóm tắt hôm nay</Button>
          </section>
        )}

        <section className={`${cardCls} parent-hub__card`}>
          <h2 className="parent-hub__card-title">Hỏi đáp nhanh</h2>
          <details><summary>Con chưa làm bài thì xem ở đâu?</summary><p>Vào Bài tập đã giao, bài quá hạn hiện trước. Bấm Nhắc con để gửi thông báo cho con.</p></details>
          <details><summary>Chữ vẫn nhỏ thì làm sao?</summary><p>Chọn Cỡ chữ Rất lớn/Cực lớn ở trên, cài đặt lưu riêng cho tài khoản của bố/mẹ.</p></details>
          <details><summary>Nhiều con thì chuyển thế nào?</summary><p>Trang này xem tất cả các con cùng lúc; các mục khác có nút chọn con ở trên cùng.</p></details>
          <details><summary>Thông báo cô gửi, xác nhận ở đâu?</summary><p>Vào mục Thông báo, bấm Đã đọc/Xác nhận để cô biết bố/mẹ đã nhận.</p></details>
        </section>
      </div>
    </SectionState>
  );
}
