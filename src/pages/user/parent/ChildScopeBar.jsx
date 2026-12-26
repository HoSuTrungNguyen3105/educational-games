import { childClassLabel } from "./childClassLabel.js";

// Hiển thị con đang xem cho các mục theo con: 1 con thì nhãn tĩnh, nhiều con
// thì select để chọn. Chỉ render khi đang ở mục childScoped.
export default function ChildScopeBar({ children, child, onPick }) {
  if (!child) return null;

  if (children.length === 1) {
    const label = childClassLabel(child);
    if (!label) return null;
    return (
      <p className="edu-mb-4 edu-inline-flex edu-items-center edu-gap-2 edu-px-3-5 edu-py-2 edu-rounded-full edu-bg-white edu-border edu-border-slate-200 edu-text-sm edu-font-semibold edu-text-1e293b">
        {child.name} · {label}
      </p>
    );
  }

  if (children.length > 1) {
    return (
      <div className="edu-flex edu-items-center edu-gap-2-5 edu-mb-4">
        <label htmlFor="parent-child-picker" className="edu-text-sm edu-font-semibold edu-text-1e293b edu-shrink-0">
          Đang xem con:
        </label>
        <select
          id="parent-child-picker"
          value={child.id || ""}
          onChange={(e) => onPick(e.target.value)}
          className="edu-px-3-5 edu-py-2 edu-rounded-full edu-border edu-border-slate-200 edu-bg-white edu-text-sm edu-font-semibold edu-text-1e293b edu-outline-none edu-focus-border-3b82f6"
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
