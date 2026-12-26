export function ToggleSwitch({ checked, onChange, className = "", disabled = false, label, id }) {
  return (
    <div className="edu-flex edu-items-center edu-gap-2">
      <button
        type="button"
        id={id}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={`edu-relative edu-w-10 edu-h-6 edu-rounded-full edu-transition-colors edu-duration-200 ${
          checked ? "edu-bg-violet-600" : "edu-bg-ink-20"
        } ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : "edu-cursor-pointer"} ${className}`}
      >
        <span
          style={{
            marginLeft:"-20px"
          }}
          className={`edu-absolute edu-top-1-6ddb0f edu-w-4 edu-h-4 edu-rounded-full edu-bg-white edu-shadow-sm edu-transition-transform edu-duration-200 ${
            checked ? "edu-translate-x-5" : "edu-translate-x-1"
          }`}
        />
      </button>
      {label && (
        <label htmlFor={id} className={`edu-text-sm edu-text-ink ${disabled ? "edu-opacity-50 edu-cursor-not-allowed" : "edu-cursor-pointer"}`}>
          {label}
        </label>
      )}
    </div>
  );
}
