import { Button } from "../buttons/Button.jsx";

export function ToggleSwitch({ checked, onChange, className = "", disabled = false, label, id }) {
  return (
    <div className="forms-toggle-switch__layout admin-flex-row">
      <Button
        id={id}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={`forms-toggle-switch__button admin-relative admin-pill ${
          checked ? "forms-toggle-switch__button--2 admin-bg-surface admin-accent-surface" : "forms-toggle-switch__button--3 admin-bg-surface admin-accent-surface"
        } ${disabled ? "forms-toggle-switch__button--4" : "forms-toggle-switch__button--5"} ${className}`}
      >
        <span
          style={{
            marginLeft:"-20px"
          }}
          className={`forms-toggle-switch__badge admin-flat-shadow admin-bg-surface admin-pill ${
            checked ? "forms-toggle-switch__text" : "forms-toggle-switch__text--2"
          }`}
        />
      </Button>
      {label && (
        <label htmlFor={id} className={`forms-toggle-switch__label ${disabled ? "forms-toggle-switch__label--2" : "forms-toggle-switch__label--3"}`}>
          {label}
        </label>
      )}
    </div>
  );
}
