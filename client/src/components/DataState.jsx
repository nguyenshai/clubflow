// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// <DataState loading error onRetry isEmpty emptyText loadingText>{children}</DataState>
// docs/ui.md §5: loading has role=status; 500/network → alert-danger + Retry; 403/404 → alert-warning.
export default function DataState({ loading, error, onRetry, isEmpty, emptyText, loadingText = 'Loading…', children }) {
  if (loading) {
    return (
      <div className="d-flex align-items-center gap-2 py-3" role="status">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        <span>{loadingText}</span>
      </div>
    );
  }
  if (error) {
    if (error.status === 403) return <div className="alert alert-warning" role="alert">You don't have access to this page.</div>;
    if (error.status === 404) return <div className="alert alert-warning" role="alert">This item was not found.</div>;
    return (
      <div className="alert alert-danger" role="alert">
        <p className="mb-2">{error.status === 0 ? 'Could not reach the server.' : error.message}</p>
        {onRetry && <button type="button" className="btn btn-outline-secondary" onClick={onRetry}>Retry</button>}
      </div>
    );
  }
  if (isEmpty) return typeof emptyText === 'string' ? <p className="cf-muted mb-0">{emptyText}</p> : emptyText;
  return children;
}
