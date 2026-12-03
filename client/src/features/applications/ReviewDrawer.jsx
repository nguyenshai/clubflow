// C7 — the application drawer: contact, position, availability, statement, CV, internal note and the
// decision (docs/design/flows/c7-application-review.md). The parent mounts it with key={id}, so state resets per id.
import { useEffect, useRef, useState } from 'react';
import useApi from '../../hooks/useApi.js';
import DataState from '../../components/DataState.jsx';
import Field from '../../components/Field.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import ConfirmButton from '../../components/ConfirmButton.jsx';
import { formatDate } from '../../lib/format.js';
import { applicationPath, decide, getApplicationCv, saveNote } from './api.js';
import { formatSize } from './labels.js';

const NOTE_MAX = 1000;

function Section({ title, children }) {
  return (
    <section className="cf-drawer-section">
      <h3 className="h3 mb-2">{title}</h3>
      {children}
    </section>
  );
}

function CvPreview({ id, name }) {
  const [state, setState] = useState({ url: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ac = new AbortController();
    let url = null;
    setState({ url: null, error: null, loading: true });
    getApplicationCv(id, ac.signal).then(
      (blob) => {
        url = URL.createObjectURL(blob);
        setState({ url, error: null, loading: false });
      },
      (error) => {
        if (error.name !== 'AbortError') setState({ url: null, error, loading: false });
      },
    );
    return () => {
      ac.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, tick]);

  return (
    <DataState loading={state.loading} error={state.error} onRetry={() => setTick((t) => t + 1)} loadingText="Loading CV…">
      {state.url && (
        <>
          <iframe className="cf-cv-frame" src={state.url} title={`CV of ${name}`} />
          <a className="d-inline-block mt-2" href={state.url} target="_blank" rel="noopener noreferrer">
            Open CV in a new tab
          </a>
        </>
      )}
    </DataState>
  );
}

function Body({ initial, onChanged }) {
  const [app, setApp] = useState(initial);
  const [note, setNote] = useState(initial.note ?? '');
  const [noteState, setNoteState] = useState({ saving: false, saved: false, error: null });
  const [busy, setBusy] = useState(false);
  const [decisionError, setDecisionError] = useState(null);
  const [readOnly, setReadOnly] = useState(null);

  const tooLong = note.length > NOTE_MAX;
  const noteError = tooLong ? `The note must be at most ${NOTE_MAX} characters.` : noteState.error?.fields?.note;

  function failed(e, setOther) {
    if (e.status === 409) setReadOnly(e.message);
    else setOther(e);
  }

  async function onSaveNote() {
    if (tooLong) return;
    setNoteState({ saving: true, saved: false, error: null });
    try {
      const res = await saveNote(app.id, note);
      setApp(res.application);
      setNote(res.application.note ?? '');
      setNoteState({ saving: false, saved: true, error: null });
    } catch (e) {
      setNoteState({ saving: false, saved: false, error: e.status === 409 ? null : e });
      if (e.status === 409) setReadOnly(e.message);
    }
  }

  async function onDecide(status) {
    setBusy(true);
    setDecisionError(null);
    try {
      const res = await decide(app.id, status);
      setApp(res.application);
      onChanged();
    } catch (e) {
      failed(e, setDecisionError);
    } finally {
      setBusy(false);
    }
  }

  const { applicant, position } = app;
  return (
    <>
      <div className="d-flex flex-wrap align-items-center gap-2">
        <span className="cf-muted">{app.id} · {applicant.studentId}</span>
        <StatusBadge kind="application" value={app.status} />
      </div>
      <p className="cf-muted mb-0">Submitted {formatDate(app.submittedAt)}</p>

      <Section title="Contact">
        <p className="mb-0"><a href={`mailto:${applicant.email}`}>{applicant.email}</a></p>
        <p className="mb-0">{applicant.phone}</p>
        <p className="mb-0">{applicant.faculty} · Year {applicant.studyYear}</p>
      </Section>
      <Section title="Position">
        <p className="mb-0">{position.title}</p>
        <p className="cf-muted mb-0">{position.department}</p>
      </Section>
      <Section title="Availability">
        <p className="mb-0">{app.availability.length ? app.availability.join(', ') : 'No slots chosen.'}</p>
      </Section>
      <Section title="Statement">
        <p className="cf-statement mb-0">{app.statement}</p>
      </Section>
      <Section title="CV">
        <p className="mb-2">{app.cv.fileName} · {formatSize(app.cv.size)}</p>
        <CvPreview id={app.id} name={applicant.name} />
      </Section>

      <Section title="Internal note">
        {readOnly && (
          <div className="alert alert-warning" role="alert">
            <p className="fw-semibold mb-1">Schedule confirmed — read-only.</p>
            <p className="mb-0">{readOnly}</p>
          </div>
        )}
        <Field id="note" label="Internal note (only executives see this)" hint={`${note.length} / ${NOTE_MAX}`} error={noteError}>
          <textarea
            className="form-control"
            rows={4}
            value={note}
            readOnly={Boolean(readOnly)}
            onChange={(e) => {
              setNote(e.target.value);
              setNoteState((s) => ({ ...s, saved: false, error: null }));
            }}
          />
        </Field>
        <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onSaveNote}
            disabled={noteState.saving || Boolean(readOnly) || note === (app.note ?? '') || tooLong}
          >
            {noteState.saving && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            Save note
          </button>
          <span role="status">{noteState.saved ? 'Note saved.' : ''}</span>
        </div>
        {noteState.error && !noteState.error.fields?.note && (
          <div className="alert alert-danger mt-2 mb-0" role="alert">{noteState.error.status === 0 ? 'Could not reach the server.' : noteState.error.message}</div>
        )}
      </Section>

      <section className="cf-drawer-section" aria-label="Decision">
        {decisionError && (
          <div className="alert alert-danger" role="alert">{decisionError.status === 0 ? 'Could not reach the server.' : decisionError.message}</div>
        )}
        <div className="d-flex flex-wrap gap-2">
          <ConfirmButton
            label="Reject"
            question={`Reject ${app.id} (${applicant.name}, ${position.title})? You can change this until the schedule is confirmed.`}
            confirmLabel={`Yes, reject ${app.id}`}
            onConfirm={() => onDecide('rejected')}
            disabled={busy || Boolean(readOnly) || app.status === 'rejected'}
          />
          <button type="button" className="btn btn-primary" onClick={() => onDecide('shortlisted')} disabled={busy || Boolean(readOnly) || app.status === 'shortlisted'}>
            {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
            Shortlist Candidate
          </button>
        </div>
      </section>
    </>
  );
}

export default function ReviewDrawer({ id, onClose, onChanged }) {
  const { data, error, loading, reload } = useApi(applicationPath(id));
  const app = data?.application;
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <aside
      className="cf-panel cf-drawer"
      aria-labelledby="drawer-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <button type="button" className="btn btn-outline-secondary d-xl-none mb-3" onClick={onClose}>← Back to list</button>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <h2 id="drawer-title" className="h2 mb-1" tabIndex={-1} ref={headingRef}>
          {app ? app.applicant.name : `Application ${id}`}
        </h2>
        <button type="button" className="btn btn-outline-secondary d-none d-xl-inline-block" onClick={onClose}>Close</button>
      </div>
      {error?.status === 404 ? (
        <div className="alert alert-warning mb-0" role="alert">This application was not found.</div>
      ) : (
        <DataState loading={loading} error={error} onRetry={reload} loadingText={`Loading application ${id}…`}>
          {app && <Body initial={app} onChanged={onChanged} />}
        </DataState>
      )}
    </aside>
  );
}
