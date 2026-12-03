// C7 — Application review: stats, search, filters, sort, pagination and CSV export, with the drawer beside
// the list from 1200 px and in its place below (docs/design/flows/c7-application-review.md, docs/design/ui.md §6).
// All list state lives in the URL (reviewQuery.js), so closing the drawer, Back and reload keep it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import useDebouncedValue from '../../hooks/useDebouncedValue.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import PageHeader from '../../components/PageHeader.jsx';
import DataState from '../../components/DataState.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Field from '../../components/Field.jsx';
import { formatDate } from '../../lib/format.js';
import { applicationsExportPath, applicationsListPath, exportApplicationsCsv } from './api.js';
import { readReviewQuery, withQuery } from './reviewQuery.js';
import { PAGE_SIZES, SORT_OPTIONS, STATUS_OPTIONS, parseSort, showingText, sortValue, totalPages } from './labels.js';
import { downloadBlob } from './files.js';
import { SCHEDULE_PATH } from './links.js';
import ReviewDrawer from './ReviewDrawer.jsx';
import './applications.css';

const STATS = [
  ['applications', 'Applications'],
  ['applicants', 'Applicants'],
  ['submitted', 'Pending review'],
  ['shortlisted', 'Shortlisted'],
  ['rejected', 'Rejected'],
];

function ContinueButton({ shortlisted }) {
  if (shortlisted > 0) return <Link className="btn btn-primary" to={SCHEDULE_PATH}>Continue to Interview Scheduling</Link>;
  return (
    <div>
      <button type="button" className="btn btn-primary" disabled aria-describedby="continue-hint">Continue to Interview Scheduling</button>
      <p id="continue-hint" className="cf-muted mb-0 mt-1">Shortlist at least one application first.</p>
    </div>
  );
}

function ReviewTable({ items, open, onReview }) {
  return (
    <table className="table cf-review-table align-middle mb-0">
      <caption className="visually-hidden">Applications</caption>
      <thead>
        <tr>
          <th scope="col">Applicant</th>
          <th scope="col">Position</th>
          <th scope="col">Submitted</th>
          <th scope="col">Status</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        {items.map((a) => (
          <tr key={a.id} className={a.id === open ? 'cf-row-open' : undefined} aria-current={a.id === open ? 'true' : undefined}>
            <td data-label="Applicant">
              <strong className="d-block">{a.applicant.name}</strong>
              <span className="cf-muted">{a.id} · {a.applicant.studentId}</span>
            </td>
            <td data-label="Position">{a.position.title}</td>
            <td data-label="Submitted">{formatDate(a.submittedAt)}</td>
            <td data-label="Status"><StatusBadge kind="application" value={a.status} /></td>
            <td data-label="Action">
              <button id={`review-${a.id}`} type="button" className="btn btn-outline-secondary" aria-label={`Review ${a.id}, ${a.applicant.name}`} onClick={() => onReview(a.id)}>
                Review
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ReviewPage() {
  usePageTitle('Application review');
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => readReviewQuery(params), [params]);
  const open = params.get('open');
  const list = useApi(applicationsListPath(state));
  const data = list.data;
  const update = (changes, options) => setParams((prev) => withQuery(prev, changes), options);

  // Search: the URL changes 300 ms after the last key; a new query aborts the running request (useApi).
  const [text, setText] = useState(state.q);
  useEffect(() => setText(state.q), [state.q]);
  const debounced = useDebouncedValue(text, 300);
  useEffect(() => {
    if (debounced === text && debounced !== state.q) update({ q: debounced, page: null }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  // After the drawer closes, focus goes back to that row's Review button.
  const lastOpen = useRef(open);
  useEffect(() => {
    if (lastOpen.current && !open) document.getElementById(`review-${lastOpen.current}`)?.focus();
    lastOpen.current = open;
  }, [open]);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);
  async function onExport() {
    setExporting(true);
    setExportError(null);
    try {
      downloadBlob(await exportApplicationsCsv(applicationsExportPath(state)), 'applications.csv');
    } catch (e) {
      setExportError(e);
    } finally {
      setExporting(false);
    }
  }

  const page = Number(state.page);
  const pages = data ? totalPages(data.total, data.pageSize) : 1;
  const filtered = Boolean(state.q || state.position || state.status);
  const clearFilters = () => {
    setText('');
    update({ q: null, position: null, status: null, page: null });
  };

  let empty = null;
  if (data && data.stats.applications === 0) empty = <p className="cf-muted mb-0">No applications yet. They appear here once students apply.</p>;
  else if (data && data.total === 0) {
    empty = (
      <div>
        <p className="mb-2">No applications match these filters.</p>
        {filtered && <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>Clear filters</button>}
      </div>
    );
  } else if (data && data.items.length === 0) {
    empty = (
      <div>
        <p className="mb-2">There are no applications on this page.</p>
        <button type="button" className="btn btn-outline-secondary" onClick={() => update({ page: null })}>Go to page 1</button>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Application review" actions={data && <ContinueButton shortlisted={data.stats.shortlisted} />} />

      {data && (
        <ul className="cf-stats list-unstyled" aria-label="Statistics">
          {STATS.map(([key, label]) => (
            <li key={key}><StatCard value={data.stats[key]} label={label} /></li>
          ))}
        </ul>
      )}

      <div className={`cf-review${open ? ' cf-review-open' : ''}`}>
        <section className="cf-panel cf-review-list" aria-labelledby="list-title">
          <h2 id="list-title" className="h2 mb-3">Applications</h2>
          <form className="row g-3 mb-3" role="search" onSubmit={(e) => e.preventDefault()}>
            <div className="col-12">
              <Field id="q" label="Search by name, student ID or application ID">
                <input type="search" className="form-control" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
            </div>
            <div className="col-12 col-md-6">
              <Field id="status" label="Status">
                <select className="form-select" value={state.status} onChange={(e) => update({ status: e.target.value, page: null })}>
                  {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
            </div>
            <div className="col-12 col-md-6">
              <Field id="sort" label="Sort by">
                <select className="form-select" value={sortValue(state)} onChange={(e) => update({ ...parseSort(e.target.value), page: null })}>
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
            </div>
          </form>

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <p className="mb-0" aria-live="polite">{data && data.total > 0 ? showingText({ page, pageSize: data.pageSize, total: data.total }) : ''}</p>
            <button type="button" className="btn btn-outline-secondary" onClick={onExport} disabled={exporting || !data || data.total === 0}>
              {exporting && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              Export CSV
            </button>
          </div>
          {exportError && (
            <div className="alert alert-danger" role="alert">
              <p className="mb-2">Could not export the CSV.</p>
              <button type="button" className="btn btn-outline-secondary" onClick={onExport}>Retry</button>
            </div>
          )}

          <DataState loading={list.loading} error={list.error} onRetry={list.reload} loadingText="Loading applications…" isEmpty={Boolean(empty)} emptyText={empty}>
            {data && <ReviewTable items={data.items} open={open} onReview={(id) => update({ open: id })} />}
          </DataState>

          {data && data.total > 0 && (
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mt-3">
              <nav aria-label="Pagination" className="d-flex flex-wrap align-items-center gap-2">
                <button type="button" className="btn btn-outline-secondary" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
                <span>Page {Math.min(page, pages)} of {pages}</span>
                <button type="button" className="btn btn-outline-secondary" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>Next</button>
              </nav>
              <div className="cf-page-size">
                <Field id="pageSize" label="Rows per page">
                  <select className="form-select" value={state.pageSize} onChange={(e) => update({ pageSize: e.target.value, page: null })}>
                    {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
            </div>
          )}
        </section>

        {open && <ReviewDrawer key={open} id={open} onClose={() => update({ open: null })} onChanged={list.reload} />}
      </div>
    </>
  );
}
