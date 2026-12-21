/**
 * weeklyReportDigestService.js — báo cáo tuần TỰ ĐỘNG cho phụ huynh.
 *
 * Mỗi tuần (tuần tính từ thứ Hai giờ Việt Nam) gửi 1 lần cho mỗi phụ
 * huynh đang bật nhận (mặc định BẬT, tắt ở mục Báo cáo tuần; lưu
 * `weeklyReportEnabled` trên user). Nội dung từng con tái dùng
 * parentService.getChildWeeklyReport (bài đã nộp, điểm TB, phút chơi,
 * nhiệm vụ, chủ đề yếu/mạnh). Gửi qua thông báo trong app (kèm push
 * nếu có) + email nếu phụ huynh có email và máy chủ đã cấu hình mail.
 *
 * Chống gửi trùng: đánh dấu `weeklyReportLastWeek` (ngày thứ Hai của
 * tuần, giờ VN) trên user sau khi gửi; scheduler quét mỗi giờ nhưng
 * mỗi phụ huynh chỉ nhận 1 lần/tuần. Server tắt đúng sáng thứ Hai thì
 * lượt quét sau (cùng tuần) vẫn gửi bù.
 */
import { getCollection } from "../db.js";
import * as parentService from "./parentService.js";
import * as notificationService from "./notificationService.js";
import { isMailConfigured, sendMail } from "./mailService.js";

const VN_OFFSET_MS = 7 * 3600 * 1000;

/** Ngày thứ Hai (YYYY-MM-DD, giờ VN) của tuần chứa `date` — khoá chống trùng. */
export function weekKeyVn(date = new Date()) {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const dow = vn.getUTCDay(); // 0=CN … 6=T7 (đã dịch sang giờ VN)
  const monday = new Date(vn.getTime() - ((dow + 6) % 7) * 24 * 3600 * 1000);
  return monday.toISOString().slice(0, 10);
}

/** Đã tới giờ gửi của tuần này chưa: từ 07:00 thứ Hai giờ VN trở đi. */
export function isDigestDue(date = new Date()) {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const dow = vn.getUTCDay();
  if (dow === 1 && vn.getUTCHours() < 7) return false; // sáng thứ Hai trước 7h
  if (dow === 0) return true; // chủ nhật: gửi bù tuần đang chạy nếu chưa gửi
  return true;
}

export async function getWeeklyReportPreference(parentId) {
  const user = await getCollection("users").findOne({ id: parentId });
  return {
    enabled: user?.weeklyReportEnabled !== false,
    email: user?.email || null,
    lastWeekSent: user?.weeklyReportLastWeek || null,
  };
}

export async function setWeeklyReportPreference(parentId, enabled) {
  await getCollection("users").updateOne(
    { id: parentId },
    { $set: { weeklyReportEnabled: !!enabled } },
  );
  return getWeeklyReportPreference(parentId);
}

function childLines(child, report) {
  const w = report.thisWeek;
  const lines = [
    `• ${child.name}: nộp ${w.assignmentsSubmitted} bài` +
      (w.avgScore != null ? `, điểm TB ${w.avgScore}` : "") +
      ` · chơi ${w.plays} ván (${w.playMinutes} phút)` +
      (w.accuracy != null ? `, đúng ${w.accuracy}%` : "") +
      ` · ${w.tasksClaimed} nhiệm vụ đã nhận thưởng · +${w.xpGained} XP`,
  ];
  if (w.assignmentsDue > 0) {
    lines.push(`  Bài tới hạn tuần này: đã nộp ${w.assignmentsDone}/${w.assignmentsDue}.`);
  }
  if (report.weakest?.length) {
    lines.push(`  Cần ôn thêm: ${report.weakest.map((t) => `${t.label} (${t.accuracy}%)`).join(", ")}.`);
  }
  if (report.strongest?.length) {
    lines.push(`  Làm tốt: ${report.strongest.map((t) => `${t.label} (${t.accuracy}%)`).join(", ")}.`);
  }
  return lines;
}

/**
 * Quét và gửi báo cáo tuần cho phụ huynh đến hạn.
 * opts.force: bỏ qua giờ gửi + dấu đã gửi (admin bấm chạy tay / cron).
 * Trả { week, parents, sent, emails, skipped }.
 */
export async function processWeeklyReportDigests({ force = false } = {}) {
  const week = weekKeyVn();
  const result = { week, parents: 0, sent: 0, emails: 0, skipped: 0 };
  if (!force && !isDigestDue()) return result;

  const parents = await getCollection("users")
    .find({ role: "parent", weeklyReportEnabled: { $ne: false } })
    .toArray();
  result.parents = parents.length;

  for (const parent of parents) {
    if (!force && parent.weeklyReportLastWeek === week) { result.skipped += 1; continue; }
    try {
      const children = await parentService.listChildren(parent.id);
      if (!children.length) {
        // Chưa liên kết con: đánh dấu tuần này để khỏi quét lại mỗi giờ.
        await getCollection("users").updateOne(
          { id: parent.id }, { $set: { weeklyReportLastWeek: week } },
        );
        result.skipped += 1;
        continue;
      }
      const blocks = [];
      for (const child of children) {
        const report = await parentService.getChildWeeklyReport(parent.id, child.id);
        blocks.push(childLines(child, report).join("\n"));
      }
      const message = blocks.join("\n");
      await notificationService.createNotification({
        toUserId: parent.id,
        fromUserId: "",
        fromUsername: "",
        fromName: "EduPlay",
        type: "WEEKLY_REPORT",
        title: "📊 Báo cáo tuần của con",
        message,
        link: "#/parent/weekly-report",
      });
      result.sent += 1;
      if (parent.email && isMailConfigured()) {
        await sendMail({
          to: parent.email,
          subject: "EduPlay — Báo cáo tuần của con",
          fromName: "EduPlay",
          text: [
            `Xin chào ${parent.name || "phụ huynh"},`,
            "",
            "Báo cáo học tập 7 ngày gần nhất của con:",
            "",
            message,
            "",
            "Xem chi tiết (biểu đồ từng ngày, chủ đề yếu/mạnh) ở mục Báo cáo tuần trong trang Phụ huynh.",
            "Không muốn nhận nữa: tắt công tắc trong mục Báo cáo tuần.",
          ].join("\n"),
        }).then(() => { result.emails += 1; })
          .catch((e) => console.error("[WeeklyReport] Gửi email thất bại:", e.message));
      }
      await getCollection("users").updateOne(
        { id: parent.id },
        { $set: { weeklyReportLastWeek: week, weeklyReportLastSentAt: new Date().toISOString() } },
      );
    } catch (e) {
      console.error(`[WeeklyReport] Phụ huynh ${parent.id}:`, e.message);
      result.skipped += 1;
    }
  }
  return result;
}
