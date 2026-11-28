import { useId } from 'react';

/**
 * A labelled input with its own message: the message sits right after the field and is tied to it
 * with aria-describedby, so a screen reader reads it with the field.
 * <Field label="E-mail" type="email" value={v} onChange={...} error={errors.email} />
 * Use as="textarea" or as="select" for the other controls.
 */
export default function Field({ label, error, hint, as: Control = 'input', className = '', ...props }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const base = Control === 'select' ? 'form-select' : 'form-control';
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <Control
        id={id}
        className={`${base} ${error ? 'is-invalid' : ''} ${className}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && (
        <div id={hintId} className="form-text">
          {hint}
        </div>
      )}
      {error && (
        <div id={errorId} className="invalid-feedback d-block">
          {error}
        </div>
      )}
    </div>
  );
}
