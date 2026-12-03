// C6 — one of my applications: application, progress, interview and result (docs/design/flows/c6-my-applications.md).
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import PageHeader from '../../components/PageHeader.jsx';
import Panel from '../../components/Panel.jsx';
import DataState from '../../components/DataState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate, formatDay, formatTimeRange } from '../../lib/format.js';
import { getApplicationCv, myApplicationPath } from './api.js';
import { progressSteps } from './progress.js';
import { openPdfInNewTab } from './files.js';
import './applications.css';

const BACK = '/my/applications';

function Row({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function CvButton({ id }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function open() {
    setBusy(true);
    setError(null);
    try {
      await openPdfInNewTab(() => getApplicationCv(id));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-3">
      <button type="button" className="btn btn-outline-secondary" onClick={open} disabled={busy}>
        {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
        View my CV <span className="cf-muted fw-normal">(opens in a new tab)</span>
      </button>
      {error && (
        <div className="alert alert-danger mt-2 mb-0" role="alert">
          <p className="mb-2">Could not open the CV.</p>
          <button type="button" className="btn btn-outline-secondary" onClick={open}>Retry</button>
        </div>
      )}
    </div>
  );
}

function Detail({ app }) {
  const rejected = app.status === 'rejected';
  return (
    <div className="row g-4">
      <div className="col-12 col-xl-7">
        <Panel title="Your application" titleId="panel-application">
          <dl className="cf-dl cf-dl-rows mb-0">
            <Row label="Position">{app.position.title}</Row>
            <Row label="Department">{app.position.department}</Row>
            <Row label="Submitted">{formatDate(app.submittedAt)}</Row>
            <Row label="Status"><StatusBadge kind="application" value={app.status} /></Row>
          </dl>
          <CvButton id={app.id} />
        </Panel>
      </div>
      <div className="col-12 col-xl-5 d-grid gap-4 align-content-start">
        <Panel title="Progress" titleId="panel-progress">
          <ol className="cf-steps">
            {progressSteps(app).map((s, i) => (
              <li key={s.title} className={`cf-step cf-step-${s.state}`}>
                <span className="cf-step-mark" aria-hidden="true">{s.state === 'done' ? '✓' : i + 1}</span>
                <span>
                  <strong className="d-block">{i + 1}. {s.title}</strong>
                  <span className="cf-muted">{s.stateLabel}{s.note ? ` · ${s.note}` : ''}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        {!rejected && (
          <Panel title="Interview" titleId="panel-interview">
            {app.interview ? (
              <dl className="cf-dl cf-dl-rows mb-0">
                <Row label="When">{formatDay(app.interview.start)}, {formatTimeRange(app.interview.start, app.interview.end)}</Row>
                <Row label="Room">{app.interview.room.name}</Row>
                <Row label="Interviewer">{app.interview.interviewer.name}</Row>
              </dl>
            ) : (
              <p className="cf-muted mb-0">Interview time is shown once the schedule is confirmed.</p>
            )}
          </Panel>
        )}
        {!rejected && (
          <Panel title="Result" titleId="panel-result">
            {app.result ? (
              <>
                <StatusBadge kind="result" value={app.result.decision} />
                {app.result.publishedAt && <p className="cf-muted mb-0 mt-2">Published {formatDate(app.result.publishedAt)}</p>}
              </>
            ) : (
              <p className="cf-muted mb-0">Result not published yet.</p>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

export default function MyApplicationDetailPage() {
  const { id } = useParams();
  usePageTitle(`Application ${id}`);
  // C5 sends a notice ("Application submitted…") in the history state. Show it once, then drop it so a reload does not.
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState(location.state?.notice ?? null);
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);
  const { data, error, loading, reload } = useApi(myApplicationPath(id));
  const app = data?.application;
  const crumbs = [{ to: BACK, label: 'My applications' }, { label: id }];

  if (error?.status === 404) {
    return (
      <>
        <PageHeader crumbs={crumbs} title={`Application ${id}`} />
        <div className="alert alert-warning" role="alert">This application was not found.</div>
        <Link to={BACK}>Back to my applications</Link>
      </>
    );
  }

  return (
    <>
      <PageHeader crumbs={crumbs} title={app ? `${app.position.title} — ${app.id}` : `Application ${id}`} />
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <DataState loading={loading} error={error} onRetry={reload} loadingText={`Loading application ${id}…`}>
        {app && <Detail app={app} />}
      </DataState>
      <p className="mt-4 mb-0">
        <Link to={BACK}>← Back to My applications</Link>
      </p>
    </>
  );
}
