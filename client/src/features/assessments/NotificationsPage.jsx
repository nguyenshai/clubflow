import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatLongDate, formatDateTime, formatZonedTime } from '../../lib/format.js';

export default function NotificationsPage() {
  usePageTitle('Notifications & Results');

  const notifsState = useApi('/api/notifications');
  const appsState = useApi('/api/me/applications');

  return (
    <div>
      <h1 className="h3 mb-1">Notifications &amp; Results</h1>
      <p className="text-body-secondary mb-4">
        Updates on your confirmed interview schedule and published recruitment results.
      </p>

      <section aria-labelledby="notifs-heading" className="mb-5">
        <h2 id="notifs-heading" className="h5 mb-3">
          In-App Notifications
        </h2>
        <DataState
          state={notifsState}
          isEmpty={(d) => (d.items ?? []).length === 0}
          emptyText="No notifications yet."
        >
          {(data) => (
            <div className="list-group">
              {data.items.map((n) => (
                <div key={n.id} className="list-group-item">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <strong>{n.title}</strong>
                    <span className="small text-body-secondary">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="mb-0 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </DataState>
      </section>

      <section aria-labelledby="results-heading">
        <h2 id="results-heading" className="h5 mb-3">
          My Application Outcomes
        </h2>
        <DataState
          state={appsState}
          isEmpty={(d) => (d.items ?? []).length === 0}
          emptyText="You have not submitted any applications yet."
        >
          {(data) => (
            <div className="table-wrap">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Position</th>
                    <th scope="col">CV Round</th>
                    <th scope="col">Interview</th>
                    <th scope="col">Final Result</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((app) => (
                    <tr key={app.id}>
                      <td>{app.id}</td>
                      <td>{app.position.title}</td>
                      <td>
                        <span className="badge text-bg-secondary">{app.status}</span>
                      </td>
                      <td>
                        {app.interview ? (
                          <span>
                            {formatLongDate(app.interview.start)}, {formatZonedTime(app.interview.start)}–
                            {formatZonedTime(app.interview.end)} · {app.interview.room.name}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {app.result ? (
                          <span className={`badge ${app.result.decision === 'pass' ? 'text-bg-success' : 'text-bg-danger'}`}>
                            {app.result.decision.toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-body-secondary">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DataState>
      </section>
    </div>
  );
}
