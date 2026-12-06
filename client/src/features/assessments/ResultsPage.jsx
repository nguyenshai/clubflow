import { useState } from 'react';
import { Link } from 'react-router-dom';
import DataState from '../../components/DataState.jsx';
import Field from '../../components/Field.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatDateTime, formatZonedTime } from '../../lib/format.js';
import { getAssessment, publishApplicationResult, setApplicationResult } from './api.js';

export default function ResultsPage() {
  usePageTitle('Final Results');

  const scheduleState = useApi('/api/schedule');
  const appsState = useApi('/api/applications?status=shortlisted&pageSize=50');

  const [assessments, setAssessments] = useState({}); // { [interviewId]: { status, data, error } }
  const [decisions, setDecisions] = useState({}); // { [applicationId]: 'pass' | 'fail' }
  const [results, setResults] = useState({}); // { [applicationId]: { decision, publishedAt } }
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  async function loadAssessment(interviewId) {
    setAssessments((prev) => ({ ...prev, [interviewId]: { status: 'loading', data: null, error: null } }));
    try {
      const res = await getAssessment(interviewId);
      setAssessments((prev) => ({ ...prev, [interviewId]: { status: 'ready', data: res.assessment, error: null } }));
    } catch (err) {
      if (err.status === 404) {
        setAssessments((prev) => ({ ...prev, [interviewId]: { status: 'empty', data: null, error: null } }));
      } else {
        setAssessments((prev) => ({ ...prev, [interviewId]: { status: 'error', data: null, error: err.message } }));
      }
    }
  }

  async function handleSaveResult(appId) {
    const decision = decisions[appId] ?? 'pass';
    setBusyId(appId);
    setNotice(null);
    try {
      const res = await setApplicationResult(appId, decision);
      setResults((prev) => ({ ...prev, [appId]: res.application.result }));
      setNotice({
        tone: 'success',
        text: `Saved result (${decision.toUpperCase()}) for ${appId}. Not visible to applicant until published.`,
      });
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function handlePublish(appId) {
    setBusyId(appId);
    setNotice(null);
    try {
      const res = await publishApplicationResult(appId);
      setResults((prev) => ({ ...prev, [appId]: res.application.result }));
      setNotice({ tone: 'success', text: `Published result for ${appId}. Applicant has been notified.` });
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Final Results</h1>
          <p className="text-body-secondary mb-0">
            Review interviewer assessments, record Pass/Fail decisions and publish results to applicants.
          </p>
        </div>
        <Link className="btn btn-outline-secondary" to="/executive/schedule">
          Back to Scheduling
        </Link>
      </div>

      {notice && (
        <div role="alert" className={`alert alert-${notice.tone}`}>
          {notice.text}
        </div>
      )}

      <DataState state={scheduleState}>
        {(schedData) => {
          const schedule = schedData.schedule;
          if (schedule.status !== 'confirmed') {
            return (
              <div className="alert alert-info">
                The interview schedule must be confirmed before final results can be recorded.{' '}
                <Link to="/executive/schedule">Open Interview Scheduling</Link>.
              </div>
            );
          }

          return (
            <DataState
              state={appsState}
              isEmpty={(d) => (d.items ?? []).length === 0}
              emptyText="No shortlisted applications to evaluate."
            >
              {(appsData) => {
                const applicationResults = new Map((appsData.items ?? []).map((app) => [app.id, app.result]));
                const rows = schedule.items ?? [];
                if (rows.length === 0) {
                  return <p className="text-body-secondary py-3">No confirmed interviews found.</p>;
                }

                return (
                  <div className="row g-3">
                    {rows.map((iv) => {
                      const appId = iv.applicationId;
                      const asmt = assessments[iv.id];
                      const res = results[appId] ?? applicationResults.get(appId) ?? null;
                      const published = Boolean(res?.publishedAt);
                      const selectedDecision = decisions[appId] ?? res?.decision ?? 'pass';

                      return (
                        <div key={iv.id} className="col-12">
                          <article className="card">
                            <div className="card-body">
                              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                                <div>
                                  <h2 className="h5 mb-1">
                                    {appId} — {iv.applicant.name} ({iv.applicant.studentId})
                                  </h2>
                                  <div className="small text-body-secondary">
                                    {iv.position.title} · {formatZonedTime(iv.start)}–{formatZonedTime(iv.end)} ·{' '}
                                    {iv.room?.name} · Interviewer: {iv.interviewer?.name}
                                  </div>
                                </div>
                                {published ? (
                                  <span
                                    className={`badge ${res.decision === 'pass' ? 'text-bg-success' : 'text-bg-danger'}`}
                                  >
                                    Published: {res.decision.toUpperCase()} ({formatDateTime(res.publishedAt)})
                                  </span>
                                ) : res ? (
                                  <span className="badge text-bg-secondary">
                                    Draft result: {res.decision.toUpperCase()} (hidden from applicant)
                                  </span>
                                ) : (
                                  <span className="badge text-bg-light text-dark border">No result yet</span>
                                )}
                              </div>

                              <div className="mb-3">
                                {!asmt && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => loadAssessment(iv.id)}
                                  >
                                    Load Interviewer Assessment
                                  </button>
                                )}
                                {asmt?.status === 'loading' && (
                                  <span className="small text-body-secondary">Loading assessment…</span>
                                )}
                                {asmt?.status === 'empty' && (
                                  <span className="small text-body-secondary">
                                    No interviewer assessment submitted yet.
                                  </span>
                                )}
                                {asmt?.status === 'error' && <span className="small text-danger">{asmt.error}</span>}
                                {asmt?.status === 'ready' && asmt.data && (
                                  <div className="p-3 bg-light rounded border small">
                                    <strong>Assessment ({asmt.data.interviewer.name}):</strong> Score {asmt.data.score}
                                    /10 · Recommendation: <strong>{asmt.data.recommendation.toUpperCase()}</strong>
                                    <div className="mt-1">{asmt.data.comments}</div>
                                  </div>
                                )}
                              </div>

                              {!published && (
                                <div className="row g-2 align-items-end">
                                  <div className="col-12 col-sm-5 col-md-4">
                                    <Field
                                      as="select"
                                      label={`Decision for ${appId}`}
                                      value={selectedDecision}
                                      disabled={busyId === appId}
                                      onChange={(e) => setDecisions((d) => ({ ...d, [appId]: e.target.value }))}
                                    >
                                      <option value="pass">Pass</option>
                                      <option value="fail">Fail</option>
                                    </Field>
                                  </div>
                                  <div className="col-12 col-sm-7 col-md-8 mb-3 d-flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      className="btn btn-outline-primary"
                                      disabled={busyId === appId}
                                      onClick={() => handleSaveResult(appId)}
                                    >
                                      Save Result
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-success"
                                      disabled={busyId === appId || !res}
                                      onClick={() => handlePublish(appId)}
                                    >
                                      Publish Result
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </article>
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            </DataState>
          );
        }}
      </DataState>
    </div>
  );
}
