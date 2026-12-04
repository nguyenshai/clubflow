// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// A button that asks inline before a lasting action. Focus moves to Cancel; Esc cancels (and does not
// reach an enclosing drawer); focus returns to the button after Cancel.
import { useEffect, useRef, useState } from 'react';

export default function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
  disabled,
  className = 'btn btn-outline-danger',
}) {
  const [asking, setAsking] = useState(false);
  const cancelRef = useRef(null);
  const buttonRef = useRef(null);
  const wasAsking = useRef(false);

  useEffect(() => {
    if (asking) cancelRef.current?.focus();
    else if (wasAsking.current) buttonRef.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  if (!asking) {
    return (
      <button ref={buttonRef} type="button" className={className} disabled={disabled} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }

  return (
    <div
      className="cf-confirm"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setAsking(false);
        }
      }}
    >
      <p className="mb-2">{question}</p>
      <div className="d-flex flex-wrap gap-2">
        <button ref={cancelRef} type="button" className="btn btn-outline-secondary" onClick={() => setAsking(false)}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            wasAsking.current = false;
            setAsking(false);
            onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
