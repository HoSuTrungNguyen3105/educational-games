// services/dataQualityService.js — Báo cáo dữ liệu trùng / mồ côi (phần 11).
//
// CHỈ ĐỌC, chỉ admin (route GET /api/system/data-quality gác requireRoles
// "admin" + quyền settings.view): liệt kê để admin tự quyết định xử lý,
// TUYỆT ĐỐI không tự gộp/xoá/sửa bản ghi cũ ở đây. Phụ huynh/giáo viên
// không gọi được — phụ huynh chỉ xem dữ liệu con liên kết ở khu phụ huynh.
//
// Các nhóm báo cáo:
//   · templatesMissingThumbnail — mẫu trò chơi chưa có ảnh đại diện
//   · duplicateTemplates        — mẫu trùng tên chuẩn hoá không dấu
//   · duplicateDocuments        — tài liệu cùng chủ + trùng tên không dấu
//   · overlappingSubjects       — môn trùng không dấu + môn tên chứa nhau
//   · studentsWithoutClass      — học sinh chưa lớp / classId trỏ lớp đã mất
//   · unusedBankQuestions       — câu ngân hàng chưa game nào dùng
//                                 (kèm số bộ đề đang dùng để khỏi xoá nhầm)
//   · duplicateClasses          — lớp trùng mã (hoa-thường) / trùng tên+năm
// Mỗi danh sách cắt tối đa LIMIT mục kèm tổng thật + cờ truncated.

import { nameKey, groupNameDuplicates } from "../utils/textFold.js";

export const DATA_QUALITY_LIMIT = 100;

const cap = (items) => ({
  total: items.length,
  truncated: items.length > DATA_QUALITY_LIMIT,
  items: items.slice(0, DATA_QUALITY_LIMIT),
});
const sid = (v) => (v == null ? null : String(v));

/**
 * Dựng báo cáo từ dữ liệu thô (hàm thuần, harness tĩnh kiểm chứng được
 * không cần DB). Đầu vào là mảng document các collection liên quan.
 */
export function buildDataQualityReport({
  templates = [], games = [], documents = [], subjects = [],
  users = [], classes = [], bankQuestions = [], gameQuestions = [],
  questionSets = [],
} = {}) {
  const userName = new Map(users.map((u) => [sid(u.id), u.name || u.username || ""]));
  const gamesByTemplate = new Map();
  for (const g of games) {
    if (g.templateId == null) continue;
    const k = sid(g.templateId);
    gamesByTemplate.set(k, (gamesByTemplate.get(k) || 0) + 1);
  }

  const templatesMissingThumbnail = templates
    .filter((t) => !String(t.thumbnail || "").trim())
    .map((t) => ({
      id: sid(t._id), name: t.name || "", status: t.status || "",
      gamesCount: gamesByTemplate.get(sid(t._id)) || 0,
    }));

  const duplicateTemplates = groupNameDuplicates(templates).map((g) => ({
    key: g.key,
    items: g.items.map((t) => ({
      id: sid(t._id), name: t.name || "", status: t.status || "",
      fileName: t.fileName || "", hasThumbnail: Boolean(String(t.thumbnail || "").trim()),
      gamesCount: gamesByTemplate.get(sid(t._id)) || 0,
    })),
  }));

  const duplicateDocuments = groupNameDuplicates(documents, {
    extraKey: (d) => sid(d.ownerId) || "",
  }).map((g) => ({
    key: g.key,
    ownerId: sid(g.items[0].ownerId),
    ownerName: userName.get(sid(g.items[0].ownerId)) || "",
    items: g.items.map((d) => ({
      id: d.id, name: d.name || "", docType: d.docType || "", updatedAt: d.updatedAt || null,
    })),
  }));

  // Môn chồng: (a) trùng hẳn khi bỏ dấu; (b) tên môn này chứa trọn tên
  // môn kia theo từ ("Toán" trong "Toán học") — chỉ cảnh báo, có thể là
  // hai môn thật khác nhau nên admin tự xem, hệ thống không gộp.
  const subjectDupGroups = groupNameDuplicates(subjects).map((g) => ({
    key: g.key,
    items: g.items.map((s) => ({ id: sid(s._id), name: s.name || "" })),
  }));
  const subjectKeys = subjects
    .map((s) => ({ id: sid(s._id), name: s.name || "", key: nameKey(s.name) }))
    .filter((s) => s.key);
  const overlappingPairs = [];
  for (let i = 0; i < subjectKeys.length; i++) {
    for (let j = i + 1; j < subjectKeys.length; j++) {
      const a = subjectKeys[i], b = subjectKeys[j];
      if (a.key === b.key) continue; // đã ở nhóm trùng hẳn
      const [short, long] = a.key.length <= b.key.length ? [a, b] : [b, a];
      if (` ${long.key} `.includes(` ${short.key} `)) {
        overlappingPairs.push({
          shorter: { id: short.id, name: short.name },
          longer: { id: long.id, name: long.name },
        });
      }
    }
  }

  const classIds = new Set(classes.map((c) => sid(c.id)));
  const studentsWithoutClass = users
    .filter((u) => u.role === "student")
    .filter((u) => !u.classId || !classIds.has(sid(u.classId)))
    .map((u) => ({
      id: sid(u.id), name: u.name || "", username: u.username || "",
      classId: u.classId || null,
      reason: u.classId ? "classId trỏ tới lớp không còn tồn tại" : "chưa được xếp lớp",
    }));

  const gameUseByBank = new Map(); // bankId -> { copies, games:Set }
  for (const q of gameQuestions) {
    if (!q.bankId) continue;
    const cur = gameUseByBank.get(q.bankId) || { copies: 0, games: new Set() };
    cur.copies += 1;
    if (q.gameId) cur.games.add(sid(q.gameId));
    gameUseByBank.set(q.bankId, cur);
  }
  const setUseByBank = new Map();
  for (const set of questionSets) {
    for (const qid of set.questionIds || []) {
      setUseByBank.set(qid, (setUseByBank.get(qid) || 0) + 1);
    }
  }
  const unusedBankQuestions = bankQuestions
    .filter((q) => !gameUseByBank.has(q.id))
    .map((q) => ({
      id: q.id,
      content: String(q.content || "").slice(0, 160),
      subject: q.subject || "", grade: q.grade ?? null,
      usedInSets: setUseByBank.get(q.id) || 0,
    }));

  const byCode = new Map();
  for (const c of classes) {
    const code = String(c.code || "").trim().toUpperCase();
    if (!code) continue;
    if (!byCode.has(code)) byCode.set(code, []);
    byCode.get(code).push(c);
  }
  const duplicateClassCodes = [...byCode.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([code, items]) => ({
      code,
      items: items.map((c) => ({ id: sid(c.id), name: c.name || "", schoolYear: c.schoolYear || null })),
    }));
  const duplicateClassNames = groupNameDuplicates(classes, {
    extraKey: (c) => String(c.schoolYear || ""),
  }).map((g) => ({
    key: g.key,
    schoolYear: g.items[0].schoolYear || null,
    items: g.items.map((c) => ({ id: sid(c.id), name: c.name || "", code: c.code || "" })),
  }));

  const sections = {
    templatesMissingThumbnail: cap(templatesMissingThumbnail),
    duplicateTemplates: cap(duplicateTemplates),
    duplicateDocuments: cap(duplicateDocuments),
    overlappingSubjects: {
      duplicateGroups: cap(subjectDupGroups),
      containingPairs: cap(overlappingPairs),
    },
    studentsWithoutClass: cap(studentsWithoutClass),
    unusedBankQuestions: cap(unusedBankQuestions),
    duplicateClasses: {
      byCode: cap(duplicateClassCodes),
      byNameAndYear: cap(duplicateClassNames),
    },
  };
  const issueCount =
    sections.templatesMissingThumbnail.total +
    sections.duplicateTemplates.total +
    sections.duplicateDocuments.total +
    sections.overlappingSubjects.duplicateGroups.total +
    sections.overlappingSubjects.containingPairs.total +
    sections.studentsWithoutClass.total +
    sections.unusedBankQuestions.total +
    sections.duplicateClasses.byCode.total +
    sections.duplicateClasses.byNameAndYear.total;

  return {
    generatedAt: new Date().toISOString(),
    readOnly: true,
    note: "Chỉ báo cáo để admin tự xử lý — hệ thống không tự gộp, xoá hay sửa bản ghi cũ.",
    totals: {
      templates: templates.length, documents: documents.length,
      subjects: subjects.length, classes: classes.length,
      students: users.filter((u) => u.role === "student").length,
      bankQuestions: bankQuestions.length,
      bankQuestionsUsedByGame: bankQuestions.filter((q) => gameUseByBank.has(q.id)).length,
    },
    issueCount,
    sections,
  };
}

/** Đọc các collection cần thiết (chỉ trường dùng cho báo cáo) rồi dựng. */
export async function getDataQualityReport() {
  // Nạp db.js lười để hàm thuần buildDataQualityReport import được trong
  // harness tĩnh không cần kết nối/package Mongo.
  const { getCollection } = await import("../db.js");
  const [templates, games, documents, subjects, users, classes,
    bankQuestions, gameQuestions, questionSets] = await Promise.all([
    getCollection("templates").find({}, {
      projection: { name: 1, status: 1, thumbnail: 1, fileName: 1 },
    }).toArray(),
    getCollection("games").find({}, { projection: { templateId: 1 } }).toArray(),
    getCollection("documents").find({}, {
      projection: { id: 1, ownerId: 1, name: 1, docType: 1, updatedAt: 1 },
    }).toArray(),
    getCollection("subjects").find({}, { projection: { name: 1 } }).toArray(),
    // Chỉ học sinh (chưa lớp) + tên chủ tài liệu; không lấy email/mật khẩu.
    getCollection("users").find({}, {
      projection: { id: 1, name: 1, username: 1, role: 1, classId: 1 },
    }).toArray(),
    getCollection("classes").find({}, {
      projection: { id: 1, name: 1, code: 1, schoolYear: 1 },
    }).toArray(),
    getCollection("question_banks").find({}, {
      projection: { id: 1, content: 1, subject: 1, grade: 1 },
    }).toArray(),
    getCollection("questions").find(
      { bankId: { $exists: true, $ne: null } },
      { projection: { bankId: 1, gameId: 1 } },
    ).toArray(),
    getCollection("question_sets").find({}, {
      projection: { questionIds: 1 },
    }).toArray().catch(() => []),
  ]);
  return buildDataQualityReport({
    templates, games, documents, subjects, users, classes,
    bankQuestions, gameQuestions, questionSets,
  });
}
