/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useCallback, useMemo } from "react";
import { CalendarCheck, Check, X, Clock, FileSpreadsheet, Users } from "lucide-react";
import { classService, userService } from "../../services/api.js";
import { gradeForAgeCode } from "../../lib/ageCodes.js";
import { attendanceService } from "../../services/attendanceService.js";
import { Loader, EmptyState, ErrorState } from "../../components/ui";

// Điểm danh lớp cho giáo viên/admin (Nguyên giao 2026-12-11): dùng API
// chấm công sẵn có (server/src/routes/attendance.js — giáo viên chấm cho
// học sinh lớp mình, sửa được ngày quá khứ). Kèm tổng kết tháng của lớp và
// xuất Excel (danh sách điểm danh tháng + bảng điểm danh theo ngày).

const STATUSES = [
  { id: "present", label: "Có mặt", icon: Check, activeCls: "edu-bg-emerald-500 edu-text-white edu-border-emerald-500" },
  { id: "late", label: "Đi muộn", icon: Clock, activeCls: "edu-bg-amber-500 edu-text-white edu-border-amber-500" },
  { id: "absent", label: "Vắng", icon: X, activeCls: "edu-bg-red-500 edu-text-white edu-border-red-500" },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.id, s.label]));

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const inputCls = "edu-px-3-5 edu-py-2-5 edu-rounded-xl edu-border edu-border-slate-200 edu-bg-white edu-text-sm edu-outline-none edu-focus-border-3b82f6 edu-transition-colors";
const cardCls = "edu-bg-white edu-rounded-2xl edu-border edu-border-slate-200 edu-shadow-sm";

export default function AttendanceManagement({ showToast }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(todayKey());
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]); // bản ghi cả tháng của lớp
  // Tách tải danh sách lớp / tải học sinh: dùng chung một `loading` thì
  // effect tải học sinh chạy khi classId còn trống sẽ tắt loading, đua
  // với request danh sách lớp -> thoáng hiện "Chưa có lớp nào".
  const [classesLoaded, setClassesLoaded] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const loading = !classesLoaded || studentsLoading;
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const month = date.slice(0, 7);

  const loadClasses = useCallback(async () => {
    setClassesLoaded(false);
    setError("");
    try {
      // Không nuốt lỗi thành []: lỗi API từng hiện sai "Chưa có lớp nào"
      // trong khi Quản lý lớp vẫn có lớp. Hiện lỗi thật + nút thử lại.
      const [cls, users] = await Promise.all([
        classService.list(),
        userService.list(),
      ]);
      const list = Array.isArray(cls) ? cls : cls?.items || [];
      // Nhóm ảo theo khối lớp cho học sinh chưa xếp lớp học cụ thể
      // (chỉ có ageCode Lớp 2…) + nhóm chưa rõ khối: điểm danh được
      // như lớp thật, không em nào bị mất khỏi danh sách.
      const allUsers = Array.isArray(users) ? users : users?.items || [];
      const unassigned = allUsers.filter((u) => u.role === "student" && !u.classId);
      const byGrade = new Map();
      for (const u of unassigned) {
        const grade = gradeForAgeCode(u.ageCode);
        const key = grade ? `grade:${u.ageCode}` : "unassigned";
        if (!byGrade.has(key)) byGrade.set(key, { id: key, name: grade ? `Chưa xếp lớp · Lớp ${grade}` : "Chưa xếp lớp · chưa rõ khối", virtual: true, students: [] });
        byGrade.get(key).students.push(u);
      }
      const virtual = [...byGrade.values()].sort((a, b) => a.name.localeCompare(b.name, "vi"));
      const merged = [...list, ...virtual];
      setClasses(merged);
      setClassId((cur) => (merged.some((c) => c.id === cur) ? cur : merged[0]?.id || ""));
      // Có lớp thì học sinh sắp tải: giữ loading liền mạch, không chớp
      // trạng thái "Lớp chưa có học sinh" trước khi effect chạy.
      setStudentsLoading(merged.length > 0);
      setClassesLoaded(true);
    } catch (e) {
      setClasses([]);
      setClassId("");
      setStudents([]);
      setRecords([]);
      setError(e.message || "Không tải được danh sách lớp.");
      setStudentsLoading(false);
      setClassesLoaded(true);
    }
  }, []);

  const loadClass = useCallback(async () => {
    if (!classId) { setStudentsLoading(false); return; }
    setStudentsLoading(true);
    setError("");
    try {
      const virtual = classes.find((c) => c.id === classId && c.virtual);
      const [roster, history] = await Promise.all([
        virtual ? Promise.resolve(virtual.students) : classService.getStudents(classId),
        attendanceService.getClassHistory(classId, { month }),
      ]);
      setStudents(Array.isArray(roster) ? roster : roster?.items || []);
      setRecords(Array.isArray(history) ? history : []);
    } catch (e) {
      setError(e.message || "Không tải được dữ liệu điểm danh.");
    } finally {
      setStudentsLoading(false);
    }
  }, [classId, month, classes]);

  useEffect(() => { loadClasses(); }, [loadClasses]);
  useEffect(() => { loadClass(); }, [loadClass]);

  const statusByStudent = useMemo(() => {
    const map = new Map();
    for (const r of records) {
      if (r.date === date) map.set(r.userId, r.status);
    }
    return map;
  }, [records, date]);

  const monthStats = useMemo(() => {
    const map = new Map();
    for (const s of students) map.set(s.id, { present: 0, late: 0, absent: 0 });
    for (const r of records) {
      const entry = map.get(r.userId);
      if (entry && entry[r.status] != null) entry[r.status] += 1;
    }
    return map;
  }, [students, records]);

  const marked = students.filter((s) => statusByStudent.has(s.id)).length;

  async function mark(student, status) {
    setBusyId(student.id);
    try {
      const record = await attendanceService.checkIn(student.id, date, status);
      setRecords((prev) => {
        const rest = prev.filter((r) => !(r.userId === student.id && r.date === date));
        return [...rest, { ...record, userId: student.id, date, status }];
      });
    } catch (e) {
      if (showToast) showToast(e.message || "Điểm danh thất bại", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function markAllPresent() {
    const unmarked = students.filter((s) => statusByStudent.get(s.id) !== "present");
    if (!unmarked.length) return;
    setBusyId("all");
    let ok = 0;
    for (const s of unmarked) {
      try {
        const record = await attendanceService.checkIn(s.id, date, "present");
        setRecords((prev) => {
          const rest = prev.filter((r) => !(r.userId === s.id && r.date === date));
          return [...rest, { ...record, userId: s.id, date, status: "present" }];
        });
        ok += 1;
      } catch { /* học sinh lỗi được bỏ qua, đếm ở cuối */ }
    }
    setBusyId(null);
    if (showToast) showToast(`Đã điểm danh có mặt ${ok}/${unmarked.length} học sinh`, ok === unmarked.length ? "success" : "error");
  }

  async function exportExcel() {
    setExporting(true);
    try {
      const XLSX = await import("xlsx");
      const className = classes.find((c) => c.id === classId)?.name || "Lop";
      const wb = XLSX.utils.book_new();

      // Sheet 1: điểm danh ngày đang chọn.
      const dayRows = students.map((s, i) => ({
        STT: i + 1,
        "Họ tên": s.name || s.username,
        "Tài khoản": s.username,
        Lớp: className,
        Ngày: date,
        "Trạng thái": STATUS_LABEL[statusByStudent.get(s.id)] || "Chưa điểm danh",
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dayRows), "Diem danh ngay");

      // Sheet 2: tổng kết tháng.
      const monthRows = students.map((s, i) => {
        const st = monthStats.get(s.id) || { present: 0, late: 0, absent: 0 };
        const total = st.present + st.late + st.absent;
        return {
          STT: i + 1,
          "Họ tên": s.name || s.username,
          "Tài khoản": s.username,
          Lớp: className,
          Tháng: month,
          "Có mặt": st.present,
          "Đi muộn": st.late,
          Vắng: st.absent,
          "Tỉ lệ chuyên cần (%)": total ? Math.round(((st.present + st.late) / total) * 100) : "",
        };
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthRows), "Tong ket thang");

      XLSX.writeFile(wb, `diem-danh-${className}-${month}.xlsx`);
      if (showToast) showToast("Đã xuất file Excel điểm danh", "success");
    } catch (e) {
      if (showToast) showToast(e.message || "Xuất Excel thất bại", "error");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="edu-space-y-4">
      <div>
        <h1 className="edu-text-xl edu-font-bold edu-text-1e293b edu-flex edu-items-center edu-gap-2">
          <CalendarCheck className="edu-w-5 edu-h-5 edu-text-3b82f6" /> Điểm danh lớp
        </h1>
        <p className="edu-text-sm edu-text-slate-500 edu-mt-0-5-f8e47d">
          Chọn lớp và ngày, bấm trạng thái cho từng học sinh. Bảng tổng kết tính theo tháng của ngày đang chọn.
        </p>
      </div>

      <div className="edu-flex edu-flex-wrap edu-items-center edu-gap-2-5">
        <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={!classesLoaded} className={`${inputCls} edu-disabled-opacity-60`}>
          {!classesLoaded && <option value="">Đang tải lớp…</option>}
          {classesLoaded && classes.length === 0 && <option value="">Chưa có lớp nào</option>}
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.code && c.code !== c.name ? ` · Mã ${c.code}` : ""}{typeof c.studentCount === "number" ? ` · ${c.studentCount} học sinh` : c.virtual ? ` · ${c.students?.length || 0} học sinh` : ""}
            </option>
          ))}
        </select>
        <input type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        <button
          onClick={markAllPresent}
          disabled={!students.length || busyId === "all"}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2-5 edu-bg-emerald-500 edu-text-white edu-text-sm edu-font-bold edu-rounded-full edu-hover-bg-emerald-600 edu-transition-colors edu-disabled-opacity-50"
        >
          <Users className="edu-w-4 edu-h-4" /> {busyId === "all" ? "Đang điểm danh..." : "Tất cả có mặt"}
        </button>
        <button
          onClick={exportExcel}
          disabled={!students.length || exporting}
          className="edu-inline-flex edu-items-center edu-gap-1-5 edu-px-4 edu-py-2-5 edu-bg-white edu-border edu-border-slate-200 edu-text-sm edu-font-bold edu-rounded-full edu-hover-bg-slate-50 edu-transition-colors edu-disabled-opacity-50"
        >
          <FileSpreadsheet className="edu-w-4 edu-h-4 edu-text-emerald-600" /> {exporting ? "Đang xuất..." : "Xuất Excel"}
        </button>
        {students.length > 0 && (
          <span className="edu-text-sm edu-font-semibold edu-text-slate-500">
            Đã điểm danh {marked}/{students.length}
          </span>
        )}
      </div>

      {loading && <div className="edu-py-16 edu-flex edu-justify-center"><Loader label={!classesLoaded ? "Đang tải danh sách lớp..." : "Đang tải học sinh..."} /></div>}
      {!loading && error && <ErrorState subtitle={error} onRetry={classes.length ? loadClass : loadClasses} />}
      {!loading && !error && classes.length === 0 && (
        <div className={`${cardCls} edu-p-5`}>
          <EmptyState title="Chưa có lớp nào" subtitle="Tạo lớp ở trang Lớp học rồi quay lại điểm danh. Nếu Quản lý lớp vẫn hiện lớp, bấm Thử lại để tải lại dữ liệu." />
        </div>
      )}
      {!loading && !error && classes.length > 0 && students.length === 0 && (
        <div className={`${cardCls} edu-p-5`}>
          <EmptyState title="Lớp chưa có học sinh" subtitle="Thêm học sinh vào lớp ở trang Lớp học rồi quay lại điểm danh." />
        </div>
      )}

      {!loading && !error && students.length > 0 && (
        <div className={`${cardCls} edu-overflow-hidden`}>
          <div className="edu-overflow-x-auto">
            <table className="edu-w-full edu-text-sm">
              <thead>
                <tr className="edu-bg-slate-50 edu-text-left edu-text-xs edu-uppercase edu-tracking-wide edu-text-slate-500">
                  <th className="edu-px-4 edu-py-3 edu-font-bold">Học sinh</th>
                  <th className="edu-px-4 edu-py-3 edu-font-bold">Điểm danh {date.split("-").reverse().join("/")}</th>
                  <th className="edu-px-4 edu-py-3 edu-font-bold edu-text-center">Tháng {month.split("-").reverse().join("/")}</th>
                </tr>
              </thead>
              <tbody className="edu-divide-y edu-divide-slate-100">
                {students.map((s) => {
                  const current = statusByStudent.get(s.id);
                  const st = monthStats.get(s.id) || { present: 0, late: 0, absent: 0 };
                  return (
                    <tr key={s.id} className="edu-hover-bg-slate-50-60">
                      <td className="edu-px-4 edu-py-3">
                        <p className="edu-font-semibold edu-text-1e293b">{s.name || s.username}</p>
                        <p className="edu-text-xs edu-text-slate-400">@{s.username}</p>
                      </td>
                      <td className="edu-px-4 edu-py-3">
                        <div className="edu-flex edu-gap-1-5">
                          {STATUSES.map((stt) => {
                            const Icon = stt.icon;
                            const active = current === stt.id;
                            return (
                              <button
                                key={stt.id}
                                onClick={() => mark(s, stt.id)}
                                disabled={busyId === s.id || busyId === "all"}
                                className={`edu-inline-flex edu-items-center edu-gap-1 edu-px-3 edu-py-1-5 edu-rounded-full edu-text-xs edu-font-bold edu-border edu-transition-colors edu-disabled-opacity-50 ${
                                  active ? stt.activeCls : "edu-bg-white edu-text-slate-600 edu-border-slate-200 edu-hover-bg-slate-50"
                                }`}
                              >
                                <Icon className="edu-w-3-5 edu-h-3-5" /> {stt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="edu-px-4 edu-py-3 edu-text-center edu-whitespace-nowrap">
                        <span className="edu-text-emerald-600 edu-font-bold">{st.present} có mặt</span>
                        <span className="edu-text-slate-300 edu-mx-1-5">·</span>
                        <span className="edu-text-amber-600 edu-font-bold">{st.late} muộn</span>
                        <span className="edu-text-slate-300 edu-mx-1-5">·</span>
                        <span className="edu-text-red-500 edu-font-bold">{st.absent} vắng</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
