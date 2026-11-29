import { Link } from 'react-router-dom';
import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatDate } from '../../utils/format.js';

export default function CampaignListPage() {
  usePageTitle('Campaigns');
  const state = useApi('/api/campaigns');
  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Campaigns</h1>
        <Link className="btn btn-primary" to="/executive/campaigns/new">
          New campaign
        </Link>
      </div>
      <DataState state={state} isEmpty={(d) => d.items.length === 0} emptyText="No campaigns yet. Create the first one.">
        {({ items }) => (
          <div className="table-wrap">
            <table className="table align-middle">
              <caption className="visually-hidden">Recruitment campaigns</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applications open</th>
                  <th scope="col">Applications close</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.name}</th>
                    <td>{c.status}</td>
                    <td>{formatDate(c.opensAt)}</td>
                    <td>{formatDate(c.closesAt)}</td>
                    <td className="d-flex flex-wrap gap-2">
                      <Link className="btn btn-outline-primary" to={`/executive/campaigns/${c.id}`} aria-label={`Edit ${c.name}`}>
                        Edit
                      </Link>
                      <Link className="btn btn-outline-secondary" to={`/executive/campaigns/${c.id}/preview`} aria-label={`Preview ${c.name}`}>
                        Preview
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
    </>
  );
}
