// C6 — My applications: one card per application of the signed-in applicant (docs/design/flows/c6-my-applications.md).
import { Link } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import PageHeader from '../../components/PageHeader.jsx';
import DataState from '../../components/DataState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate } from '../../lib/format.js';
import { myApplicationsPath } from './api.js';
import { interviewLine } from './labels.js';
import { OPEN_POSITIONS_PATH } from './links.js';
import './applications.css';

function ApplicationCard({ app }) {
  return (
    <li className="cf-panel cf-app-card">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div className="cf-min-0">
          <h2 className="h2 mb-1">{app.position.title}</h2>
          <p className="cf-muted mb-0">{app.position.department}</p>
        </div>
        <StatusBadge kind="application" value={app.status} />
      </div>
      <p className="mb-0">{app.id} · Submitted {formatDate(app.submittedAt)}</p>
      {app.status !== 'rejected' && (
        <dl className="cf-dl mb-0">
          <div>
            <dt>Interview</dt>
            <dd>{app.interview ? interviewLine(app.interview) : 'Interview time is shown once the schedule is confirmed.'}</dd>
          </div>
          <div>
            <dt>Result</dt>
            <dd>{app.result ? <StatusBadge kind="result" value={app.result.decision} /> : 'Result not published yet.'}</dd>
          </div>
        </dl>
      )}
      <Link to={`/my/applications/${encodeURIComponent(app.id)}`} aria-label={`View details for ${app.position.title}, ${app.id}`}>
        View details
      </Link>
    </li>
  );
}

export default function MyApplicationsPage() {
  usePageTitle('My applications');
  const { data, error, loading, reload } = useApi(myApplicationsPath);
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader title="My applications" actions={<Link className="btn btn-primary" to={OPEN_POSITIONS_PATH}>See open positions</Link>} />
      <DataState
        loading={loading}
        error={error}
        onRetry={reload}
        loadingText="Loading your applications…"
        isEmpty={items.length === 0}
        emptyText={
          <div className="cf-panel">
            <p className="mb-2">You haven't applied yet.</p>
            <Link to={OPEN_POSITIONS_PATH}>See open positions</Link>
          </div>
        }
      >
        <ul className="cf-card-grid list-unstyled mb-0">
          {items.map((app) => <ApplicationCard key={app.id} app={app} />)}
        </ul>
      </DataState>
    </>
  );
}
