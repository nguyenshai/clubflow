/**
 * The three states every data screen needs: loading, an error with Retry, and empty.
 * <DataState state={useApi(path)} isEmpty={(d) => d.items.length === 0} emptyText="No applications yet.">
 *   {(data) => <List items={data.items} />}
 * </DataState>
 */
export default function DataState({
  state,
  loading = false,
  error,
  onRetry,
  isEmpty = false,
  emptyText = 'Nothing here yet.',
  loadingText = 'Loading…',
  children,
}) {
  const isLoading = state ? state.status === 'loading' : loading;
  const currentError = state ? state.error : error;
  const retry = state ? (state.retry ?? state.reload) : onRetry;

  if (isLoading) {
    return (
      <div role="status" className="d-flex align-items-center gap-2 py-3">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        <span>{loadingText}</span>
      </div>
    );
  }
  if (currentError) {
    if (currentError.status === 403) {
      return (
        <div role="alert" className="alert alert-warning">
          You don't have access to this page.
        </div>
      );
    }
    if (currentError.status === 404) {
      return (
        <div role="alert" className="alert alert-warning">
          This item was not found.
        </div>
      );
    }
    return (
      <div role="alert" className="alert alert-danger d-flex flex-wrap align-items-center gap-3">
        <span>{currentError.status === 0 ? 'Could not reach the server.' : currentError.message}</span>
        {retry && (
          <button type="button" className="btn btn-outline-danger" onClick={retry}>
            Retry
          </button>
        )}
      </div>
    );
  }
  const empty = state && typeof isEmpty === 'function' ? isEmpty(state.data) : isEmpty;
  if (empty) return typeof emptyText === 'string' ? <p className="text-body-secondary py-3">{emptyText}</p> : emptyText;
  return typeof children === 'function' ? children(state?.data) : children;
}
