import { useEffect, useMemo, useRef, useState } from "react";
import { classService } from "../services/api.js";
import { normalizeGroups } from "./useClassGroups.js";
import { normalizeSeating } from "./useClassSeating.js";

/**
 * useClassOrganizationSync — đồng bộ chia nhóm + chỗ ngồi của lớp HỆ THỐNG
 * đang chọn lên API /classes/:id/organization để học sinh nhận được
 * (Trang bé → Lớp học), thay vì chỉ nằm trong localStorage máy giáo viên.
 *
 * - Vào tab: tải bản trên server; server đã có dữ liệu thì áp xuống local
 *   (nguồn đúng), server trống mà local đã chia/xếp thì đẩy local lên
 *   (chuyển dữ liệu cũ lên hệ thống, không mất công giáo viên đã làm).
 * - Sau đó mọi thay đổi local tự lưu lên API (debounce 800ms), trạng thái
 *   hiện rõ: đang tải / đang lưu / đã lưu lúc … / lỗi (thử lại bằng cách
 *   sửa tiếp hoặc đổi lớp qua lại).
 * - Id học sinh local của lớp hệ thống là `api-<classId>-<studentId thật>`
 *   (apiRoster.js) — hook ánh xạ hai chiều, server chỉ lưu id thật.
 * - Lớp local tự tạo (không gắn hệ thống) không đồng bộ: status "local".
 */

const toRealId = (apiClassId, localId) => {
  const prefix = `api-${apiClassId}-`;
  return String(localId).startsWith(prefix) ? String(localId).slice(prefix.length) : null;
};
const toLocalId = (apiClassId, realId) => `api-${apiClassId}-${realId}`;

function mapGroups(groups, mapId) {
  const mapObj = (obj) => Object.fromEntries(
    Object.entries(obj ?? {}).map(([id, v]) => [mapId(id), v]).filter(([id]) => id),
  );
  return {
    groupCount: groups.groupCount,
    assignments: mapObj(groups.assignments),
    roles: mapObj(groups.roles),
    pinned: mapObj(groups.pinned),
    excluded: mapObj(groups.excluded),
  };
}
function mapSeating(seating, mapId) {
  return {
    config: seating.config,
    seats: Object.fromEntries(
      Object.entries(seating.seats ?? {}).map(([seat, id]) => [seat, mapId(id)]).filter(([, id]) => id),
    ),
    locked: seating.locked ?? [],
    pinned: Object.fromEntries(
      Object.entries(seating.pinned ?? {}).map(([id, seat]) => [mapId(id), seat]).filter(([id]) => id),
    ),
  };
}

export function useClassOrganizationSync(roster) {
  const { activeClass } = roster;
  const apiClassId = activeClass?.source === "api" ? String(activeClass.apiClassId || "") : "";
  const localClassId = activeClass?.id;
  const students = useMemo(() => activeClass?.students ?? [], [activeClass]);
  const groups = useMemo(
    () => normalizeGroups(activeClass?.groups, students),
    [activeClass?.groups, students],
  );
  const seating = useMemo(
    () => normalizeSeating(activeClass?.seating, students),
    [activeClass?.seating, students],
  );
  const [status, setStatus] = useState({ state: "idle", at: null, message: "" });
  const loadedForRef = useRef("");
  const lastSyncedRef = useRef("");
  const timerRef = useRef(null);

  const localPayload = useMemo(() => {
    if (!apiClassId) return null;
    return {
      groups: mapGroups(groups, (id) => toRealId(apiClassId, id)),
      seating: mapSeating(seating, (id) => toRealId(apiClassId, id)),
    };
  }, [apiClassId, groups, seating]);
  const localJson = localPayload ? JSON.stringify(localPayload) : "";

  // Tải bản server khi vào lớp hệ thống (mỗi lớp một lần mỗi lần chọn).
  useEffect(() => {
    if (!apiClassId || !localClassId) {
      loadedForRef.current = "";
      setStatus({ state: "local", at: null, message: "" });
      return undefined;
    }
    if (loadedForRef.current === apiClassId) return undefined;
    let cancelled = false;
    setStatus({ state: "loading", at: null, message: "Đang tải nhóm & chỗ ngồi từ hệ thống…" });
    classService.getOrganization(apiClassId)
      .then((remote) => {
        if (cancelled) return;
        loadedForRef.current = apiClassId;
        const remoteGroups = mapGroups(remote?.groups ?? {}, (id) => toLocalId(apiClassId, id));
        const remoteSeating = mapSeating(remote?.seating ?? {}, (id) => toLocalId(apiClassId, id));
        const hasRemote = Object.keys(remoteGroups.assignments).length > 0
          || Object.keys(remoteSeating.seats).length > 0;
        if (hasRemote) {
          const applied = {
            groups: mapGroups(normalizeGroups(remoteGroups, students), (id) => toRealId(apiClassId, id)),
            seating: mapSeating(normalizeSeating(remoteSeating, students), (id) => toRealId(apiClassId, id)),
          };
          lastSyncedRef.current = JSON.stringify(applied);
          roster.patchClass(localClassId, (c) => ({
            ...c,
            groups: normalizeGroups(remoteGroups, c.students),
            seating: normalizeSeating(remoteSeating, c.students),
          }));
          setStatus({ state: "saved", at: remote?.updatedAt || null, message: "Đã tải từ hệ thống — học sinh xem được nhóm & chỗ ngồi" });
        } else {
          // Server trống: giữ bản local, effect lưu bên dưới sẽ đẩy lên.
          lastSyncedRef.current = "";
          setStatus({ state: "idle", at: null, message: "" });
        }
      })
      .catch(() => {
        if (cancelled) return;
        loadedForRef.current = apiClassId; // vẫn cho lưu thử khi sửa
        setStatus({ state: "error", at: null, message: "Không tải được nhóm & chỗ ngồi từ hệ thống — sửa tiếp sẽ thử lưu lại" });
      });
    return () => { cancelled = true; };
    // students/roster đổi theo render nhưng chỉ cần tải theo apiClassId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiClassId, localClassId]);

  // Tự lưu khi local thay đổi (sau khi đã tải xong bản server).
  useEffect(() => {
    if (!apiClassId || loadedForRef.current !== apiClassId || !localJson) return undefined;
    // Roster chưa tải xong (students rỗng nhưng lớp có sĩ số hệ thống):
    // normalize sẽ làm rỗng nhóm/ghế — tuyệt đối không lưu đè bản server.
    if (!students.length && (activeClass?.apiStudentCount || 0) > 0) return undefined;
    if (localJson === lastSyncedRef.current) return undefined;
    const hasData = Object.keys(localPayload.groups.assignments).length > 0
      || Object.keys(localPayload.seating.seats).length > 0;
    if (!hasData && !lastSyncedRef.current) return undefined;
    setStatus((s) => (s.state === "saving" ? s : { state: "saving", at: s.at, message: "Đang lưu lên hệ thống…" }));
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      classService.saveOrganization(apiClassId, localPayload)
        .then((saved) => {
          lastSyncedRef.current = localJson;
          setStatus({
            state: "saved",
            at: saved?.updatedAt || new Date().toISOString(),
            message: saved?.notified
              ? `Đã lưu — đã thông báo ${saved.notified} học sinh thay đổi nhóm/chỗ`
              : "Đã lưu lên hệ thống — học sinh xem được nhóm & chỗ ngồi",
          });
        })
        .catch(() => {
          setStatus({ state: "error", at: null, message: "Lưu lên hệ thống thất bại — kiểm tra mạng/quyền lớp rồi sửa lại để thử tiếp" });
        });
    }, 800);
    return () => clearTimeout(timerRef.current);
  }, [apiClassId, localJson, localPayload, students.length, activeClass?.apiStudentCount]);

  return { status, isApiClass: Boolean(apiClassId) };
}
