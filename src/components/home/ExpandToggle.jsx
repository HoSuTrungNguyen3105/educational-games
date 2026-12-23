/** Nút "Xem tất cả N game" / "Thu gọn". */
export default function ExpandToggle({ expanded, onToggle, label }) {
  return (
    <div className="flex justify-center mt-3">
      <button onClick={onToggle} className="gq-more">
        {expanded ? "Thu gọn ▲" : `${label} ▼`}
      </button>
    </div>
  );
}
