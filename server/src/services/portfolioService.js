// services/portfolioService.js
//
// Mục 8 — PORTFOLIO CỦA BÉ + COMMENT (phụ huynh/giáo viên nhận xét).
//
// Portfolio gom HAI nguồn, không nhân bản dữ liệu học tập:
//   1. Mục TỰ ĐỘNG từ dữ liệu thật đã có: bài tập đã nộp (submissions),
//      ván chơi điểm cao đã chấm (results verified), bài học hoàn thành
//      (lessonProgress), thành tựu đã nhận (users.achievements).
//   2. Mục BÉ TỰ THÊM (portfolio_entries): sản phẩm/bài vẽ/dự án bé muốn
//      khoe — tiêu đề, mô tả, link/ảnh (chỉ http/https).
// Bé GHIM mục nổi bật / ẨN mục không muốn khoe (portfolio_state:
// pinnedKeys/hiddenKeys theo `key` ổn định của từng mục).
//
// Comment (portfolio_comments) gắn theo portfolio của MỘT học sinh, tuỳ
// chọn gắn vào một mục cụ thể (entryKey). QUYỀN chốt ở Backend từng
// request, cùng nguyên tắc phụ huynh-chỉ-xem-con-đã-liên-kết:
//   - học sinh: chỉ portfolio của CHÍNH MÌNH (thêm/ghim/ẩn/xoá mục của
//     mình, trả lời comment);
//   - phụ huynh: chỉ con ĐÃ LIÊN KẾT (parentService.isLinked);
//   - giáo viên: chỉ học sinh thuộc lớp mình dạy (teacherCanManageStudent);
//   - admin: tất cả.
// Học sinh khác KHÔNG xem/comment được portfolio của bạn — không có
// đường công khai. Xoá comment: tác giả hoặc admin. Xoá hàng loạt theo
// đúng luật một request { ids: [...] } (utils/bulkDelete ở tầng route).

import { ObjectId } from "mongodb";
import { getCollection } from "../db.js";
import { httpError } from "../utils/response.js";
import { uid } from "../utils/id.js";
import { isLinked, teacherCanManageStudent } from "./parentService.js";
import { createNotification } from "./notificationService.js";
import { ACHIEVEMENT_DEFS } from "../../../src/data/achievements.js";

const ENTRIES = "portfolio_entries";
const COMMENTS = "portfolio_comments";
const STATE = "portfolio_state";

export {
  ENTRY_KINDS, safeHttpUrl, normalizeEntryInput, normalizeCommentInput, normalizeKeyList,
} from "./portfolioLogic.js";
import {
  normalizeEntryInput, normalizeCommentInput, normalizeKeyList, KIND_LABEL,
} from "./portfolioLogic.js";

async function findStudent(studentId) {
  const raw = String(studentId || "").trim();
  const or = [{ id: raw }];
  if (/^[0-9a-f]{24}$/i.test(raw)) or.push({ _id: new ObjectId(raw) });
  const student = await getCollection("users").findOne({ $or: or });
  if (!student || student.role !== "student") {
    throw httpError("Không tìm thấy học sinh", 404);
  }
  return student;
}

/**
 * Chốt quyền xem/comment portfolio của `studentId` cho người đang đăng
 * nhập. Trả { student, isSelf } hoặc ném 403 — không lộ học sinh khác.
 */
export async function assertCanViewPortfolio(user, studentId) {
  const student = await findStudent(studentId);
  const me = String(user?.sub || "");
  if (user?.role === "admin") return { student, isSelf: false };
  if (user?.role === "student" && me === String(student.id)) {
    return { student, isSelf: true };
  }
  if (user?.role === "parent" && (await isLinked(me, student.id))) {
    return { student, isSelf: false };
  }
  if (user?.role === "teacher" && (await teacherCanManageStudent(user, student.id))) {
    return { student, isSelf: false };
  }
  throw httpError("Bạn không có quyền xem portfolio của học sinh này", 403);
}

const item = (key, kind, title, detail, at, extra = {}) => ({
  key, kind, kindLabel: KIND_LABEL[kind] || kind,
  title: title || "Chưa có tiêu đề", detail: detail || "",
  at: at || null, source: "auto", ...extra,
});

/** Các mục tự động từ dữ liệu học tập thật của bé (mới nhất trước). */
async function autoItems(student) {
  const studentId = student.id;
  const [subs, results, lessonsDone] = await Promise.all([
    getCollection("submissions")
      .find({ studentId, status: "SUBMITTED" })
      .sort({ submittedAt: -1 }).limit(20).toArray().catch(() => []),
    getCollection("results")
      .find({ userId: studentId, verified: true, accuracy: { $gte: 70 } })
      .sort({ createdAt: -1 }).limit(20).toArray().catch(() => []),
    getCollection("lessonProgress")
      .find({ userId: studentId, completedAt: { $ne: null } })
      .sort({ completedAt: -1 }).limit(20).toArray().catch(() => []),
  ]);

  const asgnIds = [...new Set(subs.map((s) => s.assignmentId).filter(Boolean))];
  const asgns = asgnIds.length
    ? await getCollection("assignments").find({ id: { $in: asgnIds } })
      .project({ id: 1, title: 1 }).toArray().catch(() => [])
    : [];
  const asgnTitle = new Map(asgns.map((a) => [a.id, a.title]));

  const gameIds = [...new Set(results.map((r) => String(r.gameId || "")).filter(Boolean))];
  const oids = gameIds.filter((id) => /^[0-9a-f]{24}$/i.test(id)).map((id) => new ObjectId(id));
  const games = gameIds.length
    ? await getCollection("games")
      .find({ $or: [{ _id: { $in: oids } }, { id: { $in: gameIds } }, { code: { $in: gameIds } }] })
      .project({ _id: 1, id: 1, code: 1, name: 1 }).toArray().catch(() => [])
    : [];
  const gameName = new Map();
  for (const g of games) {
    for (const k of [g._id, g.id, g.code]) if (k != null) gameName.set(String(k), g.name);
  }

  const lessonIds = [...new Set(lessonsDone.map((l) => l.lessonId).filter(Boolean))];
  const lessons = lessonIds.length
    ? await getCollection("lessons").find({ id: { $in: lessonIds } })
      .project({ id: 1, title: 1 }).toArray().catch(() => [])
    : [];
  const lessonTitle = new Map(lessons.map((l) => [l.id, l.title]));
  const achTitle = new Map(ACHIEVEMENT_DEFS.map((d) => [d.id, `${d.icon} ${d.title}`]));

  return [
    ...subs.map((s) => item(
      `submission:${s.id}`, "assignment",
      asgnTitle.get(s.assignmentId) || "Bài tập",
      `Đúng ${s.correctCount || 0}/${s.totalQuestions || 0} câu${s.score != null ? ` · ${s.score} điểm` : ""}`,
      s.submittedAt,
    )),
    ...results.map((r) => item(
      `result:${r.id}`, "game",
      gameName.get(String(r.gameId)) || r.gameName || "Trò chơi học tập",
      `Đúng ${r.correctAnswers ?? "?"}/${r.totalQuestions ?? "?"} câu · ${Math.round(r.accuracy || 0)}%`,
      r.createdAt,
    )),
    ...lessonsDone.map((l) => item(
      `lesson:${l.lessonId}`, "lesson",
      lessonTitle.get(l.lessonId) || "Bài học",
      "Đã hoàn thành bài học",
      l.completedAt,
    )),
    ...(Array.isArray(student.achievements) ? student.achievements : []).map((a) => item(
      `achievement:${a.id}`, "achievement",
      achTitle.get(a.id) || "Thành tựu",
      "Đã nhận thành tựu",
      a.at || null,
    )),
  ];
}

/** Toàn bộ portfolio của một học sinh cho người xem đã qua chốt quyền. */
export async function getPortfolio(user, studentId) {
  const { student, isSelf } = await assertCanViewPortfolio(user, studentId);
  const [auto, custom, state, comments] = await Promise.all([
    autoItems(student),
    getCollection(ENTRIES).find({ studentId: student.id })
      .sort({ createdAt: -1 }).limit(100).toArray().catch(() => []),
    getCollection(STATE).findOne({ studentId: student.id }).catch(() => null),
    getCollection(COMMENTS).find({ studentId: student.id })
      .sort({ createdAt: 1 }).limit(200).toArray().catch(() => []),
  ]);
  const pinned = new Set(normalizeKeyList(state?.pinnedKeys));
  const hidden = new Set(normalizeKeyList(state?.hiddenKeys));

  const customItems = custom.map((e) => ({
    key: `custom:${e.id}`, id: e.id, kind: e.kind,
    kindLabel: KIND_LABEL[e.kind] || e.kind,
    title: e.title, detail: e.description || "",
    at: e.createdAt, source: "custom",
    linkUrl: e.linkUrl || null, imageUrl: e.imageUrl || null,
  }));

  let items = [...customItems, ...auto].map((it) => ({
    ...it, pinned: pinned.has(it.key), hidden: hidden.has(it.key),
  }));
  // Người xem khác không thấy mục bé đã ẩn; chính bé vẫn thấy (để bỏ ẩn).
  if (!isSelf) items = items.filter((it) => !it.hidden);
  items.sort((a, b) =>
    Number(b.pinned) - Number(a.pinned)
    || String(b.at || "").localeCompare(String(a.at || "")));

  const visibleKeys = new Set(items.map((it) => it.key));
  const visibleComments = comments
    .filter((c) => isSelf || !c.entryKey || visibleKeys.has(c.entryKey))
    .map((c) => ({
      id: c.id, entryKey: c.entryKey || null, body: c.body,
      authorId: c.authorId, authorRole: c.authorRole,
      authorName: c.authorName || "Người dùng",
      mine: String(c.authorId) === String(user?.sub || ""),
      createdAt: c.createdAt,
    }));

  return {
    student: {
      id: student.id, name: student.name || student.username,
      classId: student.classId || null,
    },
    viewer: {
      role: user?.role || null, isSelf,
      canEdit: isSelf, canComment: true,
    },
    items,
    comments: visibleComments,
    summary: {
      totalItems: items.length,
      pinned: items.filter((it) => it.pinned).length,
      custom: customItems.length,
      comments: visibleComments.length,
    },
  };
}

/** Bé tự thêm một mục vào portfolio của mình. */
export async function createEntry(user, body) {
  if (user?.role !== "student") {
    throw httpError("Chỉ học sinh mới thêm mục vào portfolio của mình", 403);
  }
  const input = normalizeEntryInput(body);
  const count = await getCollection(ENTRIES).countDocuments({ studentId: user.sub });
  if (count >= 100) throw httpError("Portfolio đã đủ 100 mục tự thêm", 400);
  const now = new Date().toISOString();
  const doc = { id: uid("pf"), studentId: user.sub, ...input, createdAt: now, updatedAt: now };
  await getCollection(ENTRIES).insertOne(doc);
  return doc;
}

/** Xoá một mục tự thêm — chỉ chính bé (chủ) hoặc admin. */
export async function deleteEntry(user, entryId) {
  const doc = await getCollection(ENTRIES).findOne({ id: entryId });
  if (!doc) throw httpError("Không tìm thấy mục portfolio", 404);
  if (user?.role !== "admin" && String(doc.studentId) !== String(user?.sub || "")) {
    throw httpError("Bạn không có quyền xoá mục này", 403);
  }
  await getCollection(ENTRIES).deleteOne({ id: entryId });
  // Comment gắn vào mục đã xoá đi theo mục (không để comment mồ côi).
  await getCollection(COMMENTS).deleteMany({ entryKey: `custom:${entryId}` }).catch(() => {});
  return { deleted: entryId };
}

/** Bé ghim/ẩn mục trong portfolio của mình. */
export async function saveState(user, body = {}) {
  if (user?.role !== "student") {
    throw httpError("Chỉ học sinh mới sắp xếp portfolio của mình", 403);
  }
  const pinnedKeys = normalizeKeyList(body.pinnedKeys);
  const hiddenKeys = normalizeKeyList(body.hiddenKeys);
  await getCollection(STATE).updateOne(
    { studentId: user.sub },
    { $set: { studentId: user.sub, pinnedKeys, hiddenKeys, updatedAt: new Date().toISOString() } },
    { upsert: true },
  );
  return { pinnedKeys, hiddenKeys };
}

/** Nhận xét vào portfolio (phụ huynh đã liên kết / giáo viên của lớp / bé trả lời / admin). */
export async function createComment(user, studentId, body) {
  const { student, isSelf } = await assertCanViewPortfolio(user, studentId);
  const input = normalizeCommentInput(body);
  const doc = {
    id: uid("pfc"), studentId: student.id, entryKey: input.entryKey,
    authorId: user.sub, authorRole: user.role,
    authorName: user.name || user.username || "Người dùng",
    body: input.body, createdAt: new Date().toISOString(),
  };
  await getCollection(COMMENTS).insertOne(doc);
  // Báo cho bé khi phụ huynh/giáo viên nhận xét (lỗi thông báo không hỏng comment).
  if (!isSelf) {
    try {
      await createNotification({
        toUserId: student.id,
        fromUserId: user.sub, fromUsername: user.username || "",
        fromName: doc.authorName, type: "SYSTEM",
        title: "Nhận xét mới trong portfolio của bé",
        message: input.body.slice(0, 120),
        link: "#/portfolio",
        data: { portfolioStudentId: student.id, entryKey: input.entryKey },
      });
    } catch (e) {
      console.warn("[portfolio] Gửi thông báo nhận xét thất bại:", e?.message || e);
    }
  }
  return { ...doc, mine: true };
}

/** Xoá một comment — chỉ tác giả hoặc admin. */
export async function deleteComment(user, commentId) {
  const doc = await getCollection(COMMENTS).findOne({ id: commentId });
  if (!doc) throw httpError("Không tìm thấy nhận xét", 404);
  if (user?.role !== "admin" && String(doc.authorId) !== String(user?.sub || "")) {
    throw httpError("Bạn chỉ xoá được nhận xét của chính mình", 403);
  }
  await getCollection(COMMENTS).deleteOne({ id: commentId });
  return { deleted: commentId };
}
