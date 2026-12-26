import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({ value, onChange, fieldClass = "edu-w-full note-card edu-px-4 edu-py-2-5 edu-mt-1-cc2c9a edu-border-ink-10 edu-focus-border-ticket", className = "", ...rest }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`edu-relative ${className}`}>
      <input type={visible ? "text" : "password"} value={value} onChange={onChange} className={`${fieldClass} edu-pr-11`} {...rest} />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        className="edu-absolute edu-right-3 edu-top-1-2 edu-translate-y-1-2 edu-text-ink-50 edu-hover-text-ink edu-transition edu-cursor-pointer"
        title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        {visible ? <EyeOff className="edu-w-4 edu-h-4" /> : <Eye className="edu-w-4 edu-h-4" />}
      </button>
    </div>
  );
}
