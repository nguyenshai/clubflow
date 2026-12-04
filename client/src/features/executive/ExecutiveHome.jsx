import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { usePageTitle } from '../../hooks/usePageTitle.js';

const STEPS = [
  { to: '/executive/campaigns', title: 'Campaign', text: 'Create, preview and publish the recruitment campaign.' },
  {
    to: '/executive/interview-setup',
    title: 'Interview setup',
    text: 'Interviewers, availability, rooms and slot duration.',
  },
  { to: '/review', title: 'Application review', text: 'Review CVs, add notes, shortlist or reject.' },
  {
    to: '/executive/schedule',
    title: 'Interview scheduling',
    text: 'Generate, adjust and confirm the interview schedule.',
  },
  { to: '/executive/results', title: 'Results', text: "Record and publish each applicant's final result." },
];

export default function ExecutiveHome() {
  usePageTitle('Executive home');
  const { user } = useAuth();
  return (
    <>
      <h1>Executive home</h1>
      <p>Signed in as {user.name}.</p>
      <ul className="list-group">
        {STEPS.map((s) => (
          <li key={s.to} className="list-group-item">
            <Link to={s.to} className="fw-bold">
              {s.title}
            </Link>
            <div className="text-body-secondary">{s.text}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
