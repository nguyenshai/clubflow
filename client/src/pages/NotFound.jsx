import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <h1>Page not found</h1>
      <p>There is no screen at this address.</p>
      <Link className="btn btn-primary" to="/">
        Back to the campaign
      </Link>
    </>
  );
}
