import { PasswordInput } from "./PasswordInput";
import { Input } from "./Input.jsx";
import { Select } from "./Select.jsx";

export function FormField({ field, value, onChange }) {
  const base = "forms-form-field__base note-card";
  const disabled = field.disabled;
  if (field.type === "select") {
    return (
      <Select variant="plain" eventChange value={value || ""} onChange={e => onChange(field.name, e.target.value)}
        disabled={disabled}
        className={`${base} forms-form-field__select admin-panel-surface admin-bg-surface ${disabled ? "forms-form-field__select--2" : ""}`}>
        {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    );
  }
  if (field.type === "color") {
    return (
      <div className="forms-form-field__layout admin-flex-row">
        <Input variant="plain" eventChange type="color" value={value || "#000000"} onChange={e => onChange(field.name, e.target.value)}
          disabled={disabled} className="forms-form-field__field" />
        <Input variant="plain" eventChange value={value || ""} onChange={e => onChange(field.name, e.target.value)}
          disabled={disabled} className={`${base} ${disabled ? "forms-form-field__field--2" : ""}`} autoComplete="off" />
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <Input type="textarea" variant="plain" eventChange value={value || ""} onChange={e => onChange(field.name, e.target.value)}
        disabled={disabled} placeholder={field.placeholder || ""}
        className={`${base} forms-form-field__textarea ${disabled ? "forms-form-field__textarea--2" : ""}`} />
    );
  }
  if (field.type === "password") {
    return <Input variant="password" value={value || ""} onChange={e => onChange(field.name, e.target.value)} fieldClass={base} />;
  }
  return (
    <Input variant="plain" eventChange type={field.type || "text"} value={value || ""} onChange={e => onChange(field.name, e.target.value)}
      disabled={disabled} placeholder={field.placeholder || ""} autoComplete="off"
      className={`${base} ${disabled ? "forms-form-field__field--2" : ""}`} />
  );
}
