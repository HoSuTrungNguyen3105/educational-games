import { childClassLabel } from "./childClassLabel.js";
import { Select } from "../../../components/ui";

// Hiển thị con đang xem cho các mục theo con: 1 con thì nhãn tĩnh, nhiều con
// thì select để chọn. Chỉ render khi đang ở mục childScoped.
export default function ChildScopeBar({ children, child, onPick }) {
  if (!child) return null;

  if (children.length === 1) {
    const label = childClassLabel(child);
    if (!label) return null;
    return (
      <p className="child-scope-bar__badge admin-bg-surface admin-pill">
        {child.name} · {label}
      </p>
    );
  }

  if (children.length > 1) {
    return (
      <div className="child-scope-bar__layout admin-flex-row">
        <label htmlFor="parent-child-picker" className="child-scope-bar__label">
          Đang xem con:
        </label>
        <Select variant="plain" eventChange
          id="parent-child-picker"
          value={child.id || ""}
          onChange={(e) => onPick(e.target.value)}
          className="child-scope-bar__select admin-bg-surface admin-pill"
        >
          {children.map((k) => {
            const label = childClassLabel(k);
            return (
              <option key={k.id} value={k.id}>
                {k.name}{label ? ` · ${label}` : ""}
              </option>
            );
          })}
        </Select>
      </div>
    );
  }

  return null;
}
