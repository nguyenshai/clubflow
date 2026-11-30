// Huy's feature routes: C8/C9 Scheduling, C10 My Interviews, C11 Final Results & Applicant Notifications.
import SchedulePage from './SchedulePage.jsx';
import MyInterviewsPage from '../assessments/MyInterviewsPage.jsx';
import ResultsPage from '../assessments/ResultsPage.jsx';
import NotificationsPage from '../assessments/NotificationsPage.jsx';

export default [
  { path: '/executive/schedule', element: <SchedulePage />, roles: ['executive'] },
  { path: '/executive/results', element: <ResultsPage />, roles: ['executive'] },
  { path: '/interviews', element: <MyInterviewsPage />, roles: ['interviewer'] },
  { path: '/notifications', element: <NotificationsPage />, roles: ['applicant'] },
];
