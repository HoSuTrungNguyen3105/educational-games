import { childClassLabel } from "./childClassLabel.js";

// Hiển thị con đang xem cho các mục theo con: 1 con thì nhãn tĩnh, nhiều con
// thì select để chọn. Chỉ render khi đang ở mục childScoped.
export default function ChildScopeBar({ children, child, onPick }) {
  if (!child) return null;

  if (children.length === 1) {
    const label = childClassLabel(child);
    if (!label) return null;
    return (
      <p className="mb-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-slate-200 text-sm font-semibold text-[#1E293B]">
        {child.name} · {label}
      </p>
    );
  }

  if (children.length > 1) {
    return (
      <div className="flex items-center gap-2.5 mb-4">
        <label htmlFor="parent-child-picker" className="text-sm font-semibold text-[#1E293B] shrink-0">
          Đang xem con:
        </label>
        <select
          id="parent-child-picker"
          value={child.id || ""}
          onChange={(e) => onPick(e.target.value)}
          className="px-3.5 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-[#1E293B] outline-none focus:border-[#3B82F6]"
        >
          {children.map((k) => {
            const label = childClassLabel(k);
            return (
              <option key={k.id} value={k.id}>
                {k.name}{label ? ` · ${label}` : ""}
              </option>
            );
          })}
        </select>
      </div>
    );
  }

  return null;
}
