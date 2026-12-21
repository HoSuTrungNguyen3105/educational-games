import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirm } from "./useConfirm.js";

/**
 * useCrudList — logic dùng chung cho các trang quản trị dạng "danh sách + thêm/sửa/xóa"
 * (Category, Subject, DailyTask, PlantType...).
 *
 * Gom lại: tải danh sách (loading = data null, error), state form thêm/sửa,
 * lưu có validate, và xóa / xóa tất cả có hộp xác nhận.
 *
 * // fetchList có thể trả mảng thuần, hoặc { items, total } khi trang
 * // phân trang phía server — hook expose thêm `total` cho cụm phân trang.
 * const {
 *   items, total, error, load,
 *   form, setField, editingId, saving, modalOpen,
 *   openCreate, openEdit, closeModal, submit,
 *   confirmProps, askRemove, askRemoveAll,
 * } = useCrudList({
 *   fetchList: () => setupService.listCategories(),
 *   onSave: (form, editingId) => editingId
 *     ? setupService.updateCategory(editingId, { label: form.label })
 *     : setupService.createCategory(form),
 *   onRemove: (item) => setupService.removeCategory(item.id),
 *   onRemoveAll: () => setupService.removeAllCategories(),   // tùy chọn
 *   emptyForm: { id: "", label: "" },
 *   toForm: (item) => ({ id: item.id, label: item.label }),   // tùy chọn
 *   idOf: (item) => item.name,                              // tùy chọn, khóa định danh dùng khi sửa (mặc định item.id ?? item._id ?? item.name)
 *   validate: (form) => form.id.trim() ? null : "Thiếu ID",   // tùy chọn, trả về message lỗi hoặc null
 *   describe: (item) => item.label,                          // tùy chọn, nhãn hiện trong hộp xác nhận
 *   removeTitle: "Xóa category",                             // tùy chọn
 *   messages: { created, updated, removed, removedAll },      // tùy chọn
 *   showToast,
 * });
 *
 * Render: <ManagementTable data={items} .../> + <FormModal .../> + <ConfirmModal {...confirmProps} />
 */
export function useCrudList(options) {
  // Giữ options mới nhất trong ref để các callback ổn định, không gây re-fetch vòng lặp
  const optsRef = useRef(options);
  optsRef.current = options;

  const [items, setItems] = useState(null);
  // Tổng số bản ghi phía server khi fetchList chạy ở chế độ phân trang
  // phía server (trả { items, total }); fetchList trả mảng thuần (chế độ
  // cũ) → total = null và trang tự dùng items.length như trước.
  const [total, setTotal] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [extra, setExtra] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ ...options.emptyForm });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { askConfirm, confirmProps } = useConfirm();

  // ref cho form/editingId để submit luôn dùng giá trị mới nhất dù callback ổn định
  const formRef = useRef(form);
  formRef.current = form;
  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;

  const load = useCallback(async () => {
    setItems(null);
    setError(null);
    try {
      const res = await optsRef.current.fetchList();
      // Chuẩn hoá hai shape: mảng thuần (cũ) hoặc { items, total } khi
      // trang phân trang phía server (xem CategoryManagement/SubjectManagement).
      if (Array.isArray(res)) {
        setItems(res);
        setTotal(null);
        setPagination(null);
        setExtra(null);
      } else {
        setItems(res?.items ?? []);
        setTotal(typeof res?.total === "number" ? res.total : null);
        // Pagination theo hợp đồng chung (next/prev/số trang) nếu service
        // trả kèm — trang dùng normalizePagination để đọc một kiểu duy nhất.
        setPagination(res?.pagination ?? null);
        // Dữ liệu phụ kèm danh sách (vd thống kê tổng ở trang Nhiệm vụ).
        setExtra(res?.extra ?? null);
      }
    } catch (e) {
      setError(e.message || "Lỗi tải dữ liệu");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = useCallback(() => {
    setForm({ ...optsRef.current.emptyForm });
    setEditingId(null);
    setError(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((item) => {
    const { toForm, emptyForm, idOf } = optsRef.current;
    setForm(toForm ? toForm(item) : { ...emptyForm, ...item });
    setEditingId(idOf ? idOf(item) : (item.id ?? item._id ?? item.name));
    setError(null);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setError(null);
  }, []);

  const setField = useCallback((name, val) => {
    setForm((f) => ({ ...f, [name]: val }));
    setError(null);
  }, []);

  const submit = useCallback(async () => {
    const { validate, onSave, messages = {}, showToast } = optsRef.current;
    if (validate) {
      const msg = validate(formRef.current);
      if (msg) { setError(msg); return; }
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(formRef.current, editingIdRef.current);
      showToast?.(
        editingIdRef.current ? (messages.updated || "Đã cập nhật") : (messages.created || "Đã tạo mới"),
        "success"
      );
      setModalOpen(false);
      setError(null);
      load();
    } catch (e) {
      setError(e.message || "Lỗi lưu");
    } finally {
      setSaving(false);
    }
  }, [load]);

  const describeOf = useCallback((item) => {
    const { describe } = optsRef.current;
    if (describe) return describe(item);
    return String(item.label ?? item.name ?? item.title ?? item.id ?? "");
  }, []);

  const askRemove = useCallback((item) => {
    const { onRemove, removeTitle, removeMessage, removedMessage, messages = {}, showToast } = optsRef.current;
    askConfirm({
      title: removeTitle || "Xóa",
      message: removeMessage ? removeMessage(item) : `Xóa "${describeOf(item)}"?`,
      confirmLabel: "Xóa",
      danger: true,
      onConfirm: async () => {
        try {
          const result = await onRemove(item);
          showToast?.(removedMessage ? removedMessage(item, result) : (messages.removed || "Đã xóa"), "success");
          load();
        } catch (e) {
          showToast?.(e.message || "Lỗi xóa", "error");
        }
      },
    });
  }, [askConfirm, describeOf, load]);

  const askRemoveAll = useCallback((allLabel) => {
    const { onRemoveAll, messages = {}, showToast } = optsRef.current;
    if (!onRemoveAll) return;
    askConfirm({
      title: "Xóa tất cả",
      message: `Xóa ${allLabel}? Hành động này không thể hoàn tác.`,
      confirmLabel: "Xóa tất cả",
      danger: true,
      onConfirm: async () => {
        try {
          const res = await onRemoveAll();
          const n = res && typeof res.deleted === "number" ? res.deleted : null;
          showToast?.(n !== null ? `Đã xóa ${n}` : (messages.removedAll || "Đã xóa tất cả"), "success");
          load();
        } catch (e) {
          showToast?.(e.message || "Lỗi xóa", "error");
        }
      },
    });
  }, [askConfirm, load]);

  return {
    items, total, pagination, extra, error, load,
    form, setField, editingId, saving, modalOpen,
    openCreate, openEdit, closeModal, submit,
    confirmProps, askRemove, askRemoveAll,
  };
}
