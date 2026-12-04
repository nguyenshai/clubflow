import { useLocation, useParams } from 'react-router-dom';
import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import CampaignForm from './CampaignForm.jsx';

/** /executive/campaigns/new (no id) and /executive/campaigns/:id (loads the campaign first). */
export default function CampaignFormPage() {
  const { id } = useParams();
  const { state: navState } = useLocation();
  usePageTitle(id ? 'Edit campaign' : 'Create recruitment campaign');
  const state = useApi(`/api/campaigns/${id}`, { enabled: Boolean(id) });
  if (!id) {
    return (
      <>
        <h1>Create recruitment campaign</h1>
        <CampaignForm />
      </>
    );
  }
  return (
    <>
      <h1>{state.data?.campaign?.name ?? 'Edit campaign'}</h1>
      <DataState state={state}>
        {({ campaign }) => (
          <CampaignForm key={campaign.id} campaign={campaign} initialMessage={navState?.message ?? null} />
        )}
      </DataState>
    </>
  );
}
