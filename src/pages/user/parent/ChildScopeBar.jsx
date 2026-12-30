import { childClassLabel } from "./childClassLabel.js";
import { Button } from "../../../components/ui";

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
      <div className="child-scope-bar__chips" role="tablist" aria-label="Chuyển nhanh giữa các con">
        <span className="child-scope-bar__label">Đang xem con:</span>
        {children.map((k) => (
          <Button key={k.id} role="tab" aria-selected={k.id === child.id} onClick={() => onPick(k.id)}
            className={k.id === child.id ? "child-scope-bar__chip child-scope-bar__chip--active" : "child-scope-bar__chip"}>
            {k.name}{childClassLabel(k) ? ` · ${childClassLabel(k)}` : ""}
          </Button>
        ))}
      </div>
    );
  }

  return null;
}
