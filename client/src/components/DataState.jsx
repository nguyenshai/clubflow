/**
 * The three states every data screen needs: loading, an error with Retry, and empty.
 * <DataState state={useApi(path)} isEmpty={(d) => d.items.length === 0} emptyText="No applications yet.">
 *   {(data) => <List items={data.items} />}
 * </DataState>
 */
export default function DataState({ state, isEmpty, emptyText = 'Nothing here yet.', children }) {
  if (state.status === 'loading') {
    return (
      <div role="status" className="d-flex align-items-center gap-2 py-3">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        <span>Loading…</span>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="alert alert-danger d-flex flex-wrap align-items-center gap-3">
        <span>{state.error.message}</span>
        <button type="button" className="btn btn-outline-danger" onClick={state.retry}>
          Retry
        </button>
      </div>
    );
  }
  if (isEmpty?.(state.data)) return <p className="text-body-secondary py-3">{emptyText}</p>;
  return children(state.data);
}
