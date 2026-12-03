import { useState } from 'react';
import DataState from '../../components/DataState.jsx';
import Field from '../../components/Field.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatLongDate, formatDateTime, formatZonedTime } from '../../lib/format.js';
import { getApplicationCv, getAssessment, submitAssessment } from './api.js';
import { validateAssessment } from './assessmentValidation.js';

export default function MyInterviewsPage() {
  usePageTitle('My Interviews');

  const interviewsState = useApi('/api/interviews');
  const [selected, setSelected] = useState(null); // interview row
  const [assessmentState, setAssessmentState] = useState({ status: 'idle', data: null, error: null });
  const [form, setForm] = useState({ score: '8', recommendation: 'pass', comments: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  async function openCv(applicationId) {
    setNotice(null);
    try {
      const blob = await getApplicationCv(applicationId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    }
  }

  async function openAssessment(row) {
    setSelected(row);
    setNotice(null);
    setFieldErrors({});
    setForm({ score: '8', recommendation: 'pass', comments: '' });
    setAssessmentState({ status: 'loading', data: null, error: null });
    try {
      const res = await getAssessment(row.id);
      setAssessmentState({ status: 'ready', data: res.assessment, error: null });
    } catch (err) {
      if (err.status === 404) {
        setAssessmentState({ status: 'ready', data: null, error: null });
      } else {
        setAssessmentState({ status: 'error', data: null, error: err });
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selected) return;
    setNotice(null);
    const payload = {
      score: Number(form.score),
      recommendation: form.recommendation,
      comments: form.comments.trim(),
    };
    const errs = validateAssessment(payload);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const res = await submitAssessment(selected.id, payload);
      setAssessmentState({ status: 'ready', data: res.assessment, error: null });
      setNotice({ tone: 'success', text: `Assessment submitted for ${selected.applicant.name} (${selected.applicationId}).` });
    } catch (err) {
      setFieldErrors(err.fields ?? {});
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="h3 mb-1">My Interviews</h1>
      <p className="text-body-secondary mb-4">
        Only confirmed interviews assigned to you appear here. Open each applicant&apos;s CV and submit one assessment per interview.
      </p>

      {notice && (
        <div role="alert" className={`alert alert-${notice.tone}`}>
          {notice.text}
        </div>
      )}

      <DataState
        state={interviewsState}
        isEmpty={(d) => (d.items ?? []).length === 0}
        emptyText="No confirmed interviews assigned to you yet."
      >
        {(data) => (
          <div className="row g-4">
            <div className={selected ? 'col-12 col-lg-7' : 'col-12'}>
              <div className="table-wrap">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th scope="col">App</th>
                      <th scope="col">Applicant</th>
                      <th scope="col">Position</th>
                      <th scope="col">Time</th>
                      <th scope="col">Room</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((row) => (
                      <tr key={row.id} className={selected?.id === row.id ? 'table-active' : undefined}>
                        <td>{row.applicationId}</td>
                        <td>
                          <div>{row.applicant.name}</div>
                          <div className="small text-body-secondary">{row.applicant.studentId}</div>
                        </td>
                        <td>{row.position.title}</td>
                        <td>
                          <div>{formatLongDate(row.start)}</div>
                          <div className="small text-body-secondary">
                            {formatZonedTime(row.start)}–{formatZonedTime(row.end)}
                          </div>
                        </td>
                        <td>{row.room?.name ?? '—'}</td>
                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => openCv(row.applicationId)}
                            >
                              View CV
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => openAssessment(row)}
                            >
                              Assessment
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selected && (
              <div className="col-12 col-lg-5">
                <section aria-labelledby="assessment-panel-heading" className="card">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div>
                        <h2 id="assessment-panel-heading" className="h5 mb-1">
                          Assessment — {selected.applicant.name}
                        </h2>
                        <div className="small text-body-secondary">
                          {selected.applicationId} · {selected.position.title} · {formatZonedTime(selected.start)}–{formatZonedTime(selected.end)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setSelected(null)}
                      >
                        Close
                      </button>
                    </div>

                    {assessmentState.status === 'loading' && (
                      <div role="status" className="d-flex align-items-center gap-2 py-3">
                        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                        <span>Loading assessment…</span>
                      </div>
                    )}

                    {assessmentState.status === 'error' && (
                      <div role="alert" className="alert alert-danger d-flex flex-wrap align-items-center gap-2">
                        <span>{assessmentState.error.message}</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => openAssessment(selected)}
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {assessmentState.status === 'ready' && assessmentState.data && (
                      <div>
                        <div className="mb-2">
                          <strong>Score:</strong> {assessmentState.data.score} / 10
                        </div>
                        <div className="mb-2">
                          <strong>Recommendation:</strong>{' '}
                          <span
                            className={`badge ${
                              assessmentState.data.recommendation === 'pass' ? 'text-bg-success' : 'text-bg-danger'
                            }`}
                          >
                            {assessmentState.data.recommendation.toUpperCase()}
                          </span>
                        </div>
                        <div className="mb-2">
                          <strong>Comments:</strong>
                          <p className="mb-0 mt-1">{assessmentState.data.comments}</p>
                        </div>
                        <div className="small text-body-secondary">
                          Submitted on {formatDateTime(assessmentState.data.submittedAt)} (read-only).
                        </div>
                      </div>
                    )}

                    {assessmentState.status === 'ready' && !assessmentState.data && (
                      <form onSubmit={handleSubmit} noValidate>
                        <Field
                          label="Score (1 to 10)"
                          type="number"
                          min="1"
                          max="10"
                          step="1"
                          value={form.score}
                          onChange={(e) => setForm((f) => ({ ...f, score: e.target.value }))}
                          error={fieldErrors.score}
                        />
                        <Field
                          as="select"
                          label="Recommendation"
                          value={form.recommendation}
                          onChange={(e) => setForm((f) => ({ ...f, recommendation: e.target.value }))}
                          error={fieldErrors.recommendation}
                        >
                          <option value="pass">Pass</option>
                          <option value="fail">Fail</option>
                        </Field>
                        <Field
                          as="textarea"
                          rows={4}
                          label="Comments"
                          hint="1 to 1000 characters. Once submitted, an assessment cannot be edited."
                          value={form.comments}
                          onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
                          error={fieldErrors.comments}
                        />
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                          {submitting ? 'Submitting…' : 'Submit Assessment'}
                        </button>
                      </form>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </DataState>
    </div>
  );
}
