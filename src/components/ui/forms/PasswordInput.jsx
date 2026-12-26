import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({ value, onChange, fieldClass = "forms-password-input__field-class note-card", className = "", ...rest }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`forms-password-input__block admin-relative ${className}`}>
      <input type={visible ? "text" : "password"} value={value} onChange={onChange} className={`${fieldClass} forms-password-input__field`} {...rest} />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        className="forms-password-input__button admin-muted-text"
        title={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        {visible ? <EyeOff className="forms-password-input__eye-off" /> : <Eye className="forms-password-input__eye" />}
      </button>
    </div>
  );
}
