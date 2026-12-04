import { cloneElement, isValidElement, useId } from 'react';

/**
 * A labelled input with its own message: the message sits right after the field and is tied to it
 * with aria-describedby, so a screen reader reads it with the field.
 * <Field label="E-mail" type="email" value={v} onChange={...} error={errors.email} />
 * Use as="textarea" or as="select" for the other controls.
 */
export default function Field({ label, error, hint, as: Control = 'input', className = '', children, ...props }) {
  const id = useId();
  const controlId = props.id ?? id;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const isControlChild = isValidElement(children) && ['input', 'select', 'textarea'].includes(children.type);
  if (isControlChild) {
    const childDescribedBy = [children.props['aria-describedby'], describedBy].filter(Boolean).join(' ') || undefined;
    const input = cloneElement(children, {
      id: controlId,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': childDescribedBy,
      className: [children.props.className, error ? 'is-invalid' : null].filter(Boolean).join(' '),
    });
    return (
      <div className="mb-3">
        <label htmlFor={controlId} className="form-label">
          {label}
        </label>
        {input}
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
  const base = Control === 'select' ? 'form-select' : 'form-control';
  return (
    <div className="mb-3">
      <label htmlFor={controlId} className="form-label">
        {label}
      </label>
      <Control
        id={controlId}
        className={`${base} ${error ? 'is-invalid' : ''} ${className}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...props}
      >
        {Control === 'input' ? undefined : children}
      </Control>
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
