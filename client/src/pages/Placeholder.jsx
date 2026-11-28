import { usePageTitle } from '../hooks/usePageTitle.js';

/** Stands in for a screen that is not built yet; a feature's own route with the same path replaces it. */
export default function Placeholder({ title }) {
  usePageTitle(title);
  return (
    <>
      <h1>{title}</h1>
      <p>This screen is being built.</p>
    </>
  );
}
