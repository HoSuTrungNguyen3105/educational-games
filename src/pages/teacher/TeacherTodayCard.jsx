import { useEffect, useState } from "react";
import { Button } from "../../components/ui";
import { hubService } from "../../services/api.js";
import { navigate } from "../../lib/router.js";

// GV3 Việc hôm nay của cô + PH6 nhắc phụ huynh chưa xác nhận
export default function TeacherTodayCard() {
  const [data, setData] = useState(null);
  const [unacked, setUnacked] = useState([]);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    hubService.teacherToday().then(setData).catch(() => {});
    hubService.unacked().then(setUnacked).catch(() => {});
  }, []);
  if (!data) return null;
  const c = data.counts || {};
  const tiles = [
    ["Bài quá hạn chưa nộp đủ", c.overdue, "/dashboard/assignments"],
    ["Bài sắp hạn 48 giờ", c.dueSoon, "/dashboard/assignments"],
    ["Đơn xin nghỉ chờ duyệt", c.leavePending, "/dashboard/contact-book"],
    ["Thông báo chưa đọc", c.unread, "/dashboard/notifications"],
    ["Học sinh cần chú ý", c.weak, "/dashboard/heatmap"],
    ["Chưa xác nhận thông báo", unacked.length, "/dashboard/communication"],
  ];
  async function remind() {
    try { const r = await hubService.remindUnacked(unacked.map((u) => u.id));
      setMsg(`Đã nhắc ${r.reminded} phụ huynh${r.skippedCooldown ? `, bỏ qua ${r.skippedCooldown} người vừa nhắc trong 6 giờ` : ""}.`);
    } catch (e) { setMsg(e.message || "Nhắc thất bại"); }
  }
  return (
    <section className="teacher-today">
      <h2 className="teacher-today__title">Việc hôm nay của cô</h2>
      <div className="teacher-today__grid">
        {tiles.map(([label, n, link]) => (
          <Button key={label} className="teacher-today__tile" onClick={() => navigate(link)}>
            <b className="teacher-today__number">{n ?? 0}</b><span>{label}</span>
          </Button>
        ))}
      </div>
      {data.overdue?.length > 0 && <p className="teacher-today__text">Quá hạn: {data.overdue.map((a) => `${a.title} (thiếu ${a.missing}/${a.total})`).join(" · ")}</p>}
      {data.weakStudents?.length > 0 && <p className="teacher-today__text">Cần chú ý: {data.weakStudents.map((s) => `${s.name} (${s.wrongCount} câu sai)`).join(" · ")}</p>}
      {unacked.length > 0 && (
        <div className="teacher-today__text">
          Chưa xác nhận: {unacked.slice(0, 6).map((u) => u.toName).join(", ")}{unacked.length > 6 ? "…" : ""}{" "}
          <Button className="teacher-today__remind" onClick={remind}>Nhắc đúng người chưa xác nhận</Button>
        </div>
      )}
      {msg && <p className="teacher-today__text">{msg}</p>}
    </section>
  );
}
