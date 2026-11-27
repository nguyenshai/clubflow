// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// <Field id label error hint>{input}</Field>: visible label; the error goes in <p id="{id}-error"> under the
// input, and the input gets aria-describedby, aria-invalid and Bootstrap's is-invalid.
import { cloneElement } from 'react';

export default function Field({ id, label, error, hint, children }) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const input = cloneElement(children, {
    id,
    'aria-describedby': describedBy,
    'aria-invalid': error ? 'true' : undefined,
    className: [children.props.className, error ? 'is-invalid' : null].filter(Boolean).join(' '),
  });
  return (
    <div className="cf-field">
      <label htmlFor={id} className="form-label">{label}</label>
      {input}
      {hint && <p id={hintId} className="cf-hint mb-0 mt-1">{hint}</p>}
      {error && <p id={errorId} className="cf-error mb-0 mt-1">{error}</p>}
    </div>
  );
}
