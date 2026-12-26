import { PasswordInput } from "./PasswordInput";

export function FormField({ field, value, onChange }) {
  const base = "edu-w-full note-card edu-px-3 edu-py-2 edu-mt-0-5-f8e47d edu-border-ink-10 edu-focus-border-ticket edu-text-sm";
  const disabled = field.disabled;
  if (field.type === "select") {
    return (
      <select value={value || ""} onChange={e => onChange(field.name, e.target.value)}
        disabled={disabled}
        className={`${base} edu-bg-paper2 ${disabled ? "edu-opacity-50" : ""}`}>
        {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (field.type === "color") {
    return (
      <div className="edu-flex edu-items-center edu-gap-2 edu-mt-0-5-f8e47d">
        <input type="color" value={value || "#000000"} onChange={e => onChange(field.name, e.target.value)}
          disabled={disabled} className="edu-w-8 edu-h-8 edu-rounded-lg edu-border edu-border-ink-10 edu-cursor-pointer" />
        <input value={value || ""} onChange={e => onChange(field.name, e.target.value)}
          disabled={disabled} className={`${base} ${disabled ? "edu-opacity-50" : ""}`} autoComplete="off" />
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <textarea value={value || ""} onChange={e => onChange(field.name, e.target.value)}
        disabled={disabled} placeholder={field.placeholder || ""}
        className={`${base} edu-min-h-90px ${disabled ? "edu-opacity-50" : ""}`} />
    );
  }
  if (field.type === "password") {
    return <PasswordInput value={value || ""} onChange={e => onChange(field.name, e.target.value)} fieldClass={base} />;
  }
  return (
    <input type={field.type || "text"} value={value || ""} onChange={e => onChange(field.name, e.target.value)}
      disabled={disabled} placeholder={field.placeholder || ""} autoComplete="off"
      className={`${base} ${disabled ? "edu-opacity-50" : ""}`} />
  );
}
