// Hải: the routes of C1, C3 and C4. The public campaign page and the executive home are in app/routes.jsx.
import CampaignFormPage from './CampaignFormPage.jsx';
import CampaignListPage from './CampaignListPage.jsx';
import CampaignPreviewPage from './CampaignPreviewPage.jsx';
import InterviewSetupPage from './InterviewSetupPage.jsx';

export default [
  { path: '/executive/campaigns', element: <CampaignListPage />, roles: ['executive'] },
  { path: '/executive/campaigns/new', element: <CampaignFormPage />, roles: ['executive'] },
  { path: '/executive/campaigns/:id', element: <CampaignFormPage />, roles: ['executive'] },
  { path: '/executive/campaigns/:id/preview', element: <CampaignPreviewPage />, roles: ['executive'] },
  { path: '/executive/interview-setup', element: <InterviewSetupPage />, roles: ['executive'] },
];
