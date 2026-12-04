import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatLongDate } from '../../lib/format.js';

// C1: the published campaign, for everyone. Apply asks a visitor to sign in (the /apply route is for applicants).
export default function CampaignPage() {
  usePageTitle('Recruitment campaign');
  const state = useApi('/api/campaigns/current');
  // 404 means no campaign is published: that is an empty state, not an error.
  const view =
    state.status === 'error' && state.error.status === 404 ? { ...state, status: 'ready', data: null } : state;
  const name = view.data?.campaign?.name ?? 'Recruitment campaign';

  return (
    <>
      <h1>{name}</h1>
      <DataState state={view} isEmpty={(d) => !d?.campaign} emptyText="No recruitment campaign is published yet.">
        {({ campaign }) => <CampaignDetails campaign={campaign} />}
      </DataState>
    </>
  );
}

export function CampaignDetails({ campaign, preview = false }) {
  const { user } = useAuth();
  const canApply = !preview && campaign.status === 'open' && (!user || user.role === 'applicant');
  return (
    <>
      <p className="lead">{campaign.club}</p>
      <p>
        Applications open {formatLongDate(campaign.opensAt)} and close {formatLongDate(campaign.closesAt)}.{' '}
        {campaign.status === 'closed' && <strong>Applications are closed.</strong>}
      </p>
      <p>{campaign.description}</p>

      <h2 className="h4 mt-4">How to apply</h2>
      <p>{campaign.instructions}</p>

      <h2 className="h4 mt-4">Positions</h2>
      {campaign.departments.length === 0 && <p className="text-body-secondary">No positions are listed yet.</p>}
      {campaign.departments.map((d) => (
        <section key={d.id} className="mb-4" aria-labelledby={`dept-${d.id}`}>
          <h3 className="h5" id={`dept-${d.id}`}>
            {d.name}
          </h3>
          <div className="row g-3">
            {d.positions.map((p) => (
              <div key={p.id} className="col-12 col-md-6">
                <article className="card h-100">
                  <div className="card-body">
                    <h4 className="h6 card-title">{p.title}</h4>
                    <p className="mb-1">
                      <strong>Quota:</strong> {p.quota}
                    </p>
                    <p className="mb-1">{p.description}</p>
                    <p className="text-body-secondary">
                      <strong>Requirements:</strong> {p.requirements}
                    </p>
                    {canApply && (
                      <Link className="btn btn-primary" to={`/apply/${p.id}`}>
                        Apply for {p.title}
                      </Link>
                    )}
                  </div>
                </article>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
