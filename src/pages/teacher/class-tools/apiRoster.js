/**
 * apiRoster.js — cầu nối "Lớp từ hệ thống" cho trang Công cụ lớp học.
 *
 * RosterPanel nạp danh sách lớp THẬT từ API /classes và học sinh THẬT
 * của lớp đó từ API /classes/:id/students (classService.getStudents,
 * không phân trang để lấy đủ sĩ số). Không sinh học sinh mẫu/demo:
 * lớp chưa có học sinh trên hệ thống thì danh sách rỗng và giao diện
 * báo rõ.
 *
 * Bản sao local vẫn giữ dữ liệu vận hành tại lớp của giáo viên
 * (điểm thi đua, dấu sao, nhóm, đội, sơ đồ chỗ ngồi) khi đồng bộ lại:
 * học sinh khớp theo id hệ thống (đã mã hoá trong id local) được giữ
 * nguyên điểm/sao và các tham chiếu nhóm/ghế được ánh xạ sang id mới.
 * Dữ liệu mẫu cũ (id dạng "...-hs01" do bản demo trước đây sinh) bị
 * loại bỏ hẳn — điểm/nhóm/ghế của học sinh mẫu không chuyển sang
 * học sinh thật.
 */

/** Id của lớp local tương ứng một lớp hệ thống — ổn định theo apiClassId. */
export function apiLocalClassId(apiClassId) {
  return `api-${String(apiClassId ?? "")}`;
}

/** Id local của một học sinh hệ thống trong lớp đó — ổn định để đồng bộ lại khớp đúng em. */
export function apiLocalStudentId(apiClassId, apiStudentId) {
  return `${apiLocalClassId(apiClassId)}-${String(apiStudentId ?? "")}`;
}

/** Id học sinh mẫu do bản demo cũ sinh ("api-<classId>-hs01"…). */
const MOCK_STUDENT_ID = /-hs\d+$/;

function normalizeGender(raw) {
  const g = String(raw ?? "").trim().toLowerCase();
  if (["male", "boy", "nam", "trai", "m"].includes(g)) return "male";
  if (["female", "girl", "nữ", "nu", "gái", "gai", "f"].includes(g)) return "female";
  return null;
}

/** Chuẩn hoá một học sinh từ API về shape roster local (chưa gồm điểm/sao). */
export function normalizeApiStudent(apiClassId, raw) {
  const apiStudentId = String(raw?.id ?? raw?.uid ?? "").trim();
  const name = String(raw?.displayName || raw?.name || raw?.username || "").trim();
  if (!apiStudentId || !name) return null;
  return {
    id: apiLocalStudentId(apiClassId, apiStudentId),
    studentId: apiStudentId,
    name,
    gender: normalizeGender(raw?.gender),
  };
}

const remapMap = (obj, idMap) => {
  const out = {};
  for (const [id, v] of Object.entries(obj ?? {})) {
    const next = idMap.get(id);
    if (next) out[next] = v;
  }
  return out;
};

/**
 * Dựng object lớp local từ lớp hệ thống + danh sách học sinh THẬT.
 * - existing: bản sao local hiện có (nếu đã nạp trước đây) — giữ điểm/
 *   sao của học sinh khớp id hệ thống, giữ cấu hình nhóm/đội/chỗ ngồi
 *   và ánh xạ tham chiếu học sinh còn tồn tại; học sinh đã rời lớp và
 *   học sinh mẫu cũ bị loại khỏi mọi tham chiếu.
 * - Lớp chưa có học sinh thật: students = [] (không bịa danh sách).
 */
export function buildApiClassEntry(apiClass, apiStudents, existing = null) {
  const apiClassId = String(apiClass?.id ?? "");
  const localId = apiLocalClassId(apiClassId);
  const name = String(apiClass?.name ?? "").trim() || "Lớp (chưa đặt tên)";

  const prevStudents = (existing?.students ?? [])
    .filter((s) => s && !MOCK_STUDENT_ID.test(String(s.id ?? "")));
  const prevById = new Map(prevStudents.map((s) => [s.id, s]));
  // Dữ liệu phụ trợ local khớp theo studentId hệ thống (bản cũ chưa có
  // studentId thì khớp qua id local đã mã hoá studentId như trước).
  const prevByStudentId = new Map(
    prevStudents.filter((s) => s.studentId).map((s) => [String(s.studentId), s]),
  );

  const seen = new Set();
  const students = (Array.isArray(apiStudents) ? apiStudents : [])
    .map((raw) => normalizeApiStudent(apiClassId, raw))
    .filter((s) => s && !seen.has(s.id) && seen.add(s.id))
    .map((s) => {
      const prev = prevByStudentId.get(s.studentId) || prevById.get(s.id);
      return {
        ...s,
        gender: s.gender ?? prev?.gender ?? null,
        star: Boolean(prev?.star),
        points: Number.isFinite(Number(prev?.points)) ? Number(prev.points) : 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));

  // Ánh xạ id cũ → id mới cho học sinh còn trong lớp (id ổn định nên
  // thực chất là identity, nhưng vẫn qua map để lọc học sinh đã rời
  // lớp / học sinh mẫu khỏi nhóm và sơ đồ).
  const idMap = new Map(students.filter((s) => prevById.has(s.id) || prevByStudentId.has(s.studentId)).map((s) => [s.id, s.id]));

  const entry = {
    ...(existing && existing.id === localId ? existing : {}),
    id: localId,
    name,
    students,
    source: "api",
    apiClassId,
    apiStudentCount: students.length,
  };

  if (existing?.groups) {
    entry.groups = {
      ...existing.groups,
      assignments: remapMap(existing.groups.assignments, idMap),
      roles: remapMap(existing.groups.roles, idMap),
      pinned: remapMap(existing.groups.pinned, idMap),
      excluded: remapMap(existing.groups.excluded, idMap),
    };
  }
  if (existing?.seating) {
    const seats = {};
    for (const [seat, studentId] of Object.entries(existing.seating.seats ?? {})) {
      const next = idMap.get(studentId);
      if (next) seats[seat] = next;
    }
    entry.seating = {
      ...existing.seating,
      seats,
      pinned: remapMap(existing.seating.pinned, idMap),
    };
  }
  return entry;
}

/** Áp organization trên server (id học sinh thật) xuống entry local
 *  (id api-<classId>-<studentId>). Server trống → giữ bản local để hook
 *  đồng bộ đẩy lên khi mở tab Chia nhóm/Chỗ ngồi. */
export function applyRemoteOrganization(entry, remote) {
  if (!remote || !entry?.apiClassId) return entry;
  const localId = (realId) => apiLocalStudentId(entry.apiClassId, realId);
  const mapObj = (obj) => Object.fromEntries(
    Object.entries(obj ?? {}).map(([id, v]) => [localId(id), v]),
  );
  const groups = remote.groups ? {
    ...remote.groups,
    assignments: mapObj(remote.groups.assignments),
    roles: mapObj(remote.groups.roles),
    pinned: mapObj(remote.groups.pinned),
    excluded: mapObj(remote.groups.excluded),
  } : null;
  const seating = remote.seating ? {
    ...remote.seating,
    seats: Object.fromEntries(Object.entries(remote.seating.seats ?? {}).map(([seat, id]) => [seat, localId(id)])),
    pinned: mapObj(remote.seating.pinned),
  } : null;
  const hasRemote = Object.keys(groups?.assignments ?? {}).length > 0
    || Object.keys(seating?.seats ?? {}).length > 0;
  if (!hasRemote) return entry;
  return {
    ...entry,
    ...(groups ? { groups } : {}),
    ...(seating ? { seating } : {}),
    organizationUpdatedAt: remote.updatedAt || null,
  };
}
