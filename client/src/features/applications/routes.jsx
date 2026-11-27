// Routes of the applications feature (C5, C6, C7). App.jsx only imports this array (decision P7).
import ApplyPage from './ApplyPage.jsx';
import MyApplicationsPage from './MyApplicationsPage.jsx';
import MyApplicationDetailPage from './MyApplicationDetailPage.jsx';
import ReviewPage from './ReviewPage.jsx';

export const applicationRoutes = [
  { path: '/apply/:positionId', roles: ['applicant'], element: <ApplyPage /> },
  { path: '/my/applications', roles: ['applicant'], element: <MyApplicationsPage /> },
  { path: '/my/applications/:id', roles: ['applicant'], element: <MyApplicationDetailPage /> },
  { path: '/review', roles: ['executive'], element: <ReviewPage /> },
];
