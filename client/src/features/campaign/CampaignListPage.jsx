import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import ConfirmButton from '../../components/ConfirmButton.jsx';
import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatLongDate } from '../../lib/format.js';

export default function CampaignListPage() {
  usePageTitle('Campaigns');
  const state = useApi('/api/campaigns');
  const [closingId, setClosingId] = useState(null);
  const [notice, setNotice] = useState(null);

  async function closeCampaign(id) {
    setClosingId(id);
    setNotice(null);
    try {
      const { campaign } = await api(`/api/campaigns/${encodeURIComponent(id)}/close`, { method: 'POST' });
      state.setData((current) => ({
        ...current,
        items: current.items.map((item) => (item.id === campaign.id ? campaign : item)),
      }));
      setNotice({ tone: 'success', text: `${campaign.name} is closed. You can now generate the interview schedule.` });
    } catch (error) {
      setNotice({ tone: 'danger', text: error.message });
    } finally {
      setClosingId(null);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="mb-0">Campaigns</h1>
        <Link className="btn btn-primary" to="/executive/campaigns/new">
          New campaign
        </Link>
      </div>
      {notice && (
        <div role="alert" className={`alert alert-${notice.tone}`}>
          {notice.text}
        </div>
      )}
      <DataState
        state={state}
        isEmpty={(d) => d.items.length === 0}
        emptyText="No campaigns yet. Create the first one."
      >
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
                    <td>{formatLongDate(c.opensAt)}</td>
                    <td>{formatLongDate(c.closesAt)}</td>
                    <td className="d-flex flex-wrap gap-2">
                      <Link
                        className="btn btn-outline-primary"
                        to={`/executive/campaigns/${c.id}`}
                        aria-label={`Edit ${c.name}`}
                      >
                        Edit
                      </Link>
                      <Link
                        className="btn btn-outline-secondary"
                        to={`/executive/campaigns/${c.id}/preview`}
                        aria-label={`Preview ${c.name}`}
                      >
                        Preview
                      </Link>
                      {c.status === 'open' && (
                        <ConfirmButton
                          label="Close applications"
                          question={`Close applications for ${c.name}? Applicants will no longer be able to apply.`}
                          confirmLabel="Confirm close"
                          disabled={closingId !== null}
                          onConfirm={() => closeCampaign(c.id)}
                        />
                      )}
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
