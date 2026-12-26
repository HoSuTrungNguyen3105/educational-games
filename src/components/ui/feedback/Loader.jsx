
export function Loader({ label = "Đang tải..." }) {
  return (
    <div className="edu-flex edu-flex-col edu-items-center edu-justify-center edu-py-16 edu-gap-4 edu-text-ink-70">
      <div className="edu-relative edu-w-14 edu-h-14">
        <div className="edu-absolute edu-inset-0 edu-rounded-full edu-border-4 edu-border-ink-10"></div>
        <div className="edu-absolute edu-inset-0 edu-rounded-full edu-border-4 edu-border-ticket edu-border-t-transparent edu-animate-spin"></div>
      </div>
      <p className="edu-font-body edu-text-sm">{label}</p>
    </div>
  );
}
