import { Link, useParams } from 'react-router-dom';
import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { CampaignDetails } from './CampaignPage.jsx';

/** Preview Campaign: what students will see, loaded from the API (the Executive may preview a draft). */
export default function CampaignPreviewPage() {
  const { id } = useParams();
  usePageTitle('Campaign preview');
  const state = useApi(`/api/campaigns/${id}`);
  return (
    <>
      <h1>{state.data?.campaign?.name ?? 'Campaign preview'}</h1>
      <div className="alert alert-info d-flex flex-wrap align-items-center gap-3" role="note">
        <span>Preview: this is what students will see.</span>
        <Link className="btn btn-outline-primary" to={`/executive/campaigns/${id}`}>
          Back to editing
        </Link>
      </div>
      <DataState state={state}>{({ campaign }) => <CampaignDetails campaign={campaign} preview />}</DataState>
    </>
  );
}
