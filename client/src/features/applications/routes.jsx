// Routes of the applications feature (C6, C7). App.jsx only imports this array (decision P7).
// C5 (/apply/:positionId) is added once Hải's campaigns contract is committed.
import MyApplicationsPage from './MyApplicationsPage.jsx';
import MyApplicationDetailPage from './MyApplicationDetailPage.jsx';
import ReviewPage from './ReviewPage.jsx';

export const applicationRoutes = [
  { path: '/my/applications', roles: ['applicant'], element: <MyApplicationsPage /> },
  { path: '/my/applications/:id', roles: ['applicant'], element: <MyApplicationDetailPage /> },
  { path: '/review', roles: ['executive'], element: <ReviewPage /> },
];
