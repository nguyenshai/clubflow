import { useId } from 'react';

/** A labelled checkbox: <Check label="Room A" checked={...} onChange={...} /> */
export default function Check({ label, ...props }) {
  const id = useId();
  return (
    <div className="check-row">
      <input id={id} type="checkbox" className="form-check-input" {...props} />
      <label htmlFor={id} className="form-check-label">
        {label}
      </label>
    </div>
  );
}
