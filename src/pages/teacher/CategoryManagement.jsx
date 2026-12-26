import { setupService } from '../../services/setupService.js'
import { CrudManagementPage } from '../../components/ui'

// Trang Danh mục: toàn bộ logic danh sách/tìm kiếm/phân trang/xoá hàng
// loạt nằm ở CrudManagementPage dùng chung — ở đây chỉ khai cấu hình.
export default function CategoryManagement({ showToast }) {
  return (
    <CrudManagementPage
      showToast={showToast}
      title="Danh mục"
      subtitle="Quản lý danh mục"
      viewKey="categories"
      itemLabel="category"
      formTitle="Danh mục"
      fields={[
        { name: "id", label: "ID (không dấu, không khoảng trắng)", placeholder: "VD: quiz, puzzle, adventure" },
        { name: "label", label: "Tên hiển thị", placeholder: "VD: Trắc nghiệm, Pseudo code" },
      ]}
      emptyForm={{ id: "", label: "" }}
      fetchPaged={(range, { q }) => setupService.listCategoriesPaged(range, { q })}
      onSave={(form, editingId) => editingId
        ? setupService.updateCategory(editingId, { label: form.label })
        : setupService.createCategory({ id: form.id.trim(), label: form.label })}
      onRemove={(cat) => setupService.removeCategory(cat.id)}
      onRemoveAll={() => setupService.removeAllCategories()}
      removeAllLabel="TẤT CẢ category"
      onBulkRemove={(ids) => setupService.bulkRemoveCategories(ids)}
      toForm={(cat) => ({ id: cat.id, label: cat.label })}
      validate={(form) => (!form.id.trim() || !form.label.trim()) ? "Vui lòng nhập đầy đủ ID và tên" : null}
      describe={(cat) => `${cat.label} (${cat.id})`}
      removeTitle="Xóa category"
      messages={{ created: "Đã tạo category mới", updated: "Đã cập nhật category", removed: "Đã xóa category" }}
      emptyLabel="Chưa có category nào."
      searchEmptyLabel="Không tìm thấy category nào khớp tìm kiếm."
      columns={[
        { header: "ID", className: "edu-px-5 edu-py-3 edu-font-mono edu-text-ink", cell: (cat) => cat.id },
        { header: "Tên hiển thị", cell: (cat) => cat.label },
      ]}
      card={{ title: (cat) => cat.label, mono: (cat) => cat.id }}
    />
  );
}
