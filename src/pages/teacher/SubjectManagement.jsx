import { setupService } from '../../services/setupService.js'
import { CrudManagementPage } from '../../components/ui'

// Trang Môn học: toàn bộ logic danh sách/tìm kiếm/phân trang/xoá hàng
// loạt nằm ở CrudManagementPage dùng chung — ở đây chỉ khai cấu hình.
// Môn học nhận diện bằng TÊN (idOf), endpoint bulk phía server cũng vậy.
export default function SubjectManagement({ showToast }) {
  return (
    <CrudManagementPage
      showToast={showToast}
      title="Môn học"
      subtitle="Quản lý môn học"
      viewKey="subjects"
      itemLabel="môn học"
      formTitle="Môn học"
      fields={[{ name: "name", label: "Tên môn học", placeholder: "VD: Toán, Văn, Anh..." }]}
      emptyForm={{ name: "" }}
      fetchPaged={(range, { q }) => setupService.listSubjectsPaged(range, { q })}
      onSave={(form, editingId) => editingId
        ? setupService.updateSubject(editingId, form.name.trim())
        : setupService.addSubject(form.name.trim())}
      onRemove={(item) => setupService.removeSubject(item.name)}
      onBulkRemove={(ids) => setupService.bulkRemoveSubjects(ids)}
      toForm={(item) => ({ name: item.name })}
      idOf={(item) => item.name}
      validate={(form) => form.name.trim() ? null : "Vui lòng nhập tên môn học"}
      describe={(item) => `môn học "${item.name}"`}
      removeTitle="Xóa môn học"
      messages={{ created: "Đã thêm môn học", updated: "Đã cập nhật môn học", removed: "Đã xóa môn học" }}
      emptyLabel="Chưa có môn học nào."
      searchEmptyLabel="Không tìm thấy môn học nào khớp tìm kiếm."
      columns={[
        { header: "STT", className: "edu-px-5 edu-py-3 edu-font-mono edu-text-8a7c63", cell: (_item, idx) => idx + 1 },
        { header: "Tên môn học", cell: (item) => item.name },
      ]}
      card={{ title: (item) => item.name }}
    />
  );
}
