import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataState from '../../components/DataState.jsx';
import Field from '../../components/Field.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatDateTime, formatZonedTime } from '../../lib/format.js';
import {
  confirmSchedule,
  exportScheduleCsv,
  generateSchedule,
  resolveInterview,
  saveSchedule,
  updateInterview,
} from './api.js';
import {
  ALLOWED_DURATIONS,
  filterScheduleRows,
  summarizeScheduleRows,
  validateScheduleParams,
} from './scheduleHelpers.js';

const STATE_BADGE = {
  proposed: { label: 'Proposed', cls: 'text-bg-primary' },
  conflict: { label: 'Conflict', cls: 'text-bg-warning text-dark' },
  unassigned: { label: 'Unassigned', cls: 'text-bg-secondary' },
  confirmed: { label: 'Confirmed', cls: 'text-bg-success' },
};

export default function SchedulePage() {
  usePageTitle('Interview Scheduling');

  const scheduleState = useApi('/api/schedule');
  const roomsState = useApi('/api/rooms');
  const interviewersState = useApi('/api/interviewers');
  const slotsState = useApi('/api/interview-setup/slots');
  const campaignState = useApi('/api/campaigns/current');

  const [params, setParams] = useState({
    interviewDate: '',
    windowStart: '',
    windowEnd: '',
    slotDuration: 20,
  });
  const [paramErrors, setParamErrors] = useState({});
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('all');

  const [editing, setEditing] = useState(null); // { row, mode: 'edit' | 'resolve' | 'assign', slotId, roomId, interviewerId }
  const [editErrors, setEditErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { tone: 'success' | 'danger' | 'warning', text, details? }

  const schedule = scheduleState.data?.schedule ?? null;
  const campaign = campaignState.data?.campaign ?? null;
  const rooms = roomsState.data?.items ?? [];
  const interviewers = interviewersState.data?.items ?? [];
  const slots = slotsState.data?.items ?? [];

  useEffect(() => {
    if (!schedule) return;
    setParams((prev) => ({
      interviewDate: prev.interviewDate || schedule.interviewDate || '',
      windowStart: prev.windowStart || schedule.windowStart || '',
      windowEnd: prev.windowEnd || schedule.windowEnd || '',
      slotDuration: prev.slotDuration || schedule.slotDuration || 20,
    }));
  }, [schedule]);

  const isConfirmed = schedule?.status === 'confirmed';
  const isDraft = schedule?.status === 'draft';

  async function handleGenerate(e) {
    e.preventDefault();
    setNotice(null);
    const body = { ...params, slotDuration: Number(params.slotDuration) };
    const errs = validateScheduleParams(body, campaign?.closesAt);
    setParamErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const res = await generateSchedule(body);
      scheduleState.setData(res);
      setEditing(null);
      setNotice({ tone: 'success', text: 'Draft schedule generated.' });
    } catch (err) {
      setParamErrors(err.fields ?? {});
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  function openEditor(row, mode) {
    setEditErrors({});
    setNotice(null);
    setEditing({
      row,
      mode,
      slotId: row.slotId ?? slots[0]?.id ?? '',
      roomId: row.room?.id ?? rooms[0]?.id ?? '',
      interviewerId: row.interviewer?.id ?? interviewers[0]?.id ?? '',
    });
  }

  async function handleSaveRow(e) {
    e.preventDefault();
    if (!editing) return;
    setEditErrors({});
    setNotice(null);
    const payload = {
      slotId: editing.slotId,
      roomId: editing.roomId,
      interviewerId: editing.interviewerId,
    };
    setBusy(true);
    try {
      if (editing.mode === 'resolve') {
        await resolveInterview(editing.row.id, payload);
      } else {
        await updateInterview(editing.row.id, payload);
      }
      setEditing(null);
      scheduleState.retry();
      setNotice({ tone: 'success', text: `Updated ${editing.row.applicationId} (${editing.row.applicant.name}).` });
    } catch (err) {
      setEditErrors(err.fields ?? {});
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDraft() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await saveSchedule();
      scheduleState.setData(res);
      setNotice({ tone: 'success', text: `Draft saved at ${formatDateTime(res.schedule.savedAt)}.` });
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleExportCsv() {
    setBusy(true);
    setNotice(null);
    try {
      const blob = await exportScheduleCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'schedule.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await confirmSchedule();
      scheduleState.setData(res);
      setEditing(null);
      setNotice({
        tone: 'success',
        text: 'Schedule approved and confirmed. Campaign, setup, applications and schedule are now read-only.',
      });
    } catch (err) {
      setNotice({ tone: 'danger', text: err.message, details: err.details });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Interview Scheduling</h1>
          <p className="text-body-secondary mb-0">
            Generate a draft schedule, resolve conflicts, assign slots and confirm interviews.
          </p>
        </div>
        {isConfirmed && (
          <Link className="btn btn-primary" to="/executive/results">
            Go to Final Results
          </Link>
        )}
      </div>

      {notice && (
        <div role="alert" className={`alert alert-${notice.tone}`}>
          <p className="mb-0">{notice.text}</p>
          {notice.details && (
            <ul className="mb-0 mt-2">
              {notice.details.conflict?.length > 0 && (
                <li>Conflicting applications: {notice.details.conflict.join(', ')}</li>
              )}
              {notice.details.unassigned?.length > 0 && (
                <li>Unassigned applications: {notice.details.unassigned.join(', ')}</li>
              )}
              {notice.details.unreviewed?.length > 0 && (
                <li>Still unreviewed (submitted): {notice.details.unreviewed.join(', ')}</li>
              )}
            </ul>
          )}
        </div>
      )}

      <DataState state={scheduleState}>
        {(data) => {
          const s = data.schedule;
          const items = s.items ?? [];
          const stats = summarizeScheduleRows(items);
          const conflicts = items.filter((r) => r.state === 'conflict');
          const visible = filterScheduleRows(items, { state: stateFilter, q });

          return (
            <>
              {isConfirmed && (
                <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <strong>Confirmed</strong>
                    {s.confirmedAt ? ` on ${formatDateTime(s.confirmedAt)}` : ''}. Editing and regeneration are locked.
                  </div>
                  <Link className="btn btn-outline-success" to="/executive/results">
                    Record &amp; Publish Results
                  </Link>
                </div>
              )}

              <section aria-label="Schedule summary" className="row row-cols-2 row-cols-md-4 g-3 mb-4">
                <div className="col">
                  <div className="card h-100">
                    <div className="card-body">
                      <div className="text-body-secondary small">Total Shortlisted</div>
                      <div className="fs-4 fw-bold">{stats.total}</div>
                    </div>
                  </div>
                </div>
                <div className="col">
                  <div className="card h-100">
                    <div className="card-body">
                      <div className="text-body-secondary small">{isConfirmed ? 'Confirmed' : 'Proposed'}</div>
                      <div className="fs-4 fw-bold">{isConfirmed ? stats.confirmed : stats.proposed}</div>
                    </div>
                  </div>
                </div>
                <div className="col">
                  <div className="card h-100">
                    <div className="card-body">
                      <div className="text-body-secondary small">Conflicts</div>
                      <div className="fs-4 fw-bold">{stats.conflict}</div>
                    </div>
                  </div>
                </div>
                <div className="col">
                  <div className="card h-100">
                    <div className="card-body">
                      <div className="text-body-secondary small">Unassigned</div>
                      <div className="fs-4 fw-bold">{stats.unassigned}</div>
                    </div>
                  </div>
                </div>
              </section>

              {conflicts.length > 0 && (
                <div role="alert" className="alert alert-warning mb-4">
                  <strong>Action needed — {conflicts.length} conflicting rows:</strong>
                  <ul className="mb-0 mt-1">
                    {conflicts.map((row) => (
                      <li key={row.id}>
                        {row.applicationId} ({row.applicant.name}): {row.conflict?.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <section aria-labelledby="params-heading" className="card mb-4">
                <div className="card-body">
                  <h2 id="params-heading" className="h5 mb-3">
                    Scheduling Parameters
                  </h2>
                  <form onSubmit={handleGenerate} noValidate>
                    <div className="row g-3">
                      <div className="col-12 col-md-3">
                        <Field
                          label="Interview date"
                          type="date"
                          value={params.interviewDate}
                          disabled={isConfirmed || busy}
                          onChange={(e) => setParams((p) => ({ ...p, interviewDate: e.target.value }))}
                          error={paramErrors.interviewDate}
                        />
                      </div>
                      <div className="col-12 col-md-3">
                        <Field
                          label="Window start"
                          type="time"
                          value={params.windowStart}
                          disabled={isConfirmed || busy}
                          onChange={(e) => setParams((p) => ({ ...p, windowStart: e.target.value }))}
                          error={paramErrors.windowStart}
                        />
                      </div>
                      <div className="col-12 col-md-3">
                        <Field
                          label="Window end"
                          type="time"
                          value={params.windowEnd}
                          disabled={isConfirmed || busy}
                          onChange={(e) => setParams((p) => ({ ...p, windowEnd: e.target.value }))}
                          error={paramErrors.windowEnd}
                        />
                      </div>
                      <div className="col-12 col-md-3">
                        <Field
                          as="select"
                          label="Slot duration (minutes)"
                          value={params.slotDuration}
                          disabled={isConfirmed || busy}
                          onChange={(e) => setParams((p) => ({ ...p, slotDuration: Number(e.target.value) }))}
                          error={paramErrors.slotDuration}
                        >
                          {ALLOWED_DURATIONS.map((d) => (
                            <option key={d} value={d}>
                              {d} minutes
                            </option>
                          ))}
                        </Field>
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={isConfirmed || busy}>
                      {isDraft ? 'Regenerate Draft' : 'Generate Draft'}
                    </button>
                  </form>
                </div>
              </section>

              {editing && !isConfirmed && (
                <section aria-labelledby="edit-row-heading" className="card border-primary mb-4">
                  <div className="card-body">
                    <h2 id="edit-row-heading" className="h5 mb-3">
                      {editing.mode === 'resolve'
                        ? `Resolve conflict — ${editing.row.applicationId} (${editing.row.applicant.name})`
                        : editing.mode === 'assign'
                          ? `Assign slot — ${editing.row.applicationId} (${editing.row.applicant.name})`
                          : `Edit slot — ${editing.row.applicationId} (${editing.row.applicant.name})`}
                    </h2>
                    <form onSubmit={handleSaveRow} noValidate>
                      <div className="row g-3">
                        <div className="col-12 col-md-4">
                          <Field
                            as="select"
                            label="Time slot"
                            value={editing.slotId}
                            onChange={(e) => setEditing((ed) => ({ ...ed, slotId: e.target.value }))}
                            error={editErrors.slotId}
                          >
                            <option value="">Choose slot…</option>
                            {slots.map((sl) => (
                              <option key={sl.id} value={sl.id}>
                                {formatZonedTime(sl.start)}–{formatZonedTime(sl.end)} ({sl.id})
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-12 col-md-4">
                          <Field
                            as="select"
                            label="Room"
                            value={editing.roomId}
                            onChange={(e) => setEditing((ed) => ({ ...ed, roomId: e.target.value }))}
                            error={editErrors.roomId}
                          >
                            <option value="">Choose room…</option>
                            {rooms.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-12 col-md-4">
                          <Field
                            as="select"
                            label="Interviewer"
                            value={editing.interviewerId}
                            onChange={(e) => setEditing((ed) => ({ ...ed, interviewerId: e.target.value }))}
                            error={editErrors.interviewerId}
                          >
                            <option value="">Choose interviewer…</option>
                            {interviewers.map((iv) => (
                              <option key={iv.id} value={iv.id}>
                                {iv.name}
                              </option>
                            ))}
                          </Field>
                        </div>
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        <button type="submit" className="btn btn-primary" disabled={busy}>
                          Save Assignment
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={busy}
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </section>
              )}

              <section aria-labelledby="roster-heading">
                <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
                  <h2 id="roster-heading" className="h5 mb-0">
                    Schedule Roster ({visible.length} of {items.length})
                  </h2>
                  <div className="d-flex flex-wrap gap-2">
                    <Field
                      label="Search applicant or ID"
                      type="search"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Name, student ID, A01…"
                    />
                    <Field
                      as="select"
                      label="Filter by status"
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      <option value="proposed">Proposed</option>
                      <option value="conflict">Conflict</option>
                      <option value="unassigned">Unassigned</option>
                      <option value="confirmed">Confirmed</option>
                    </Field>
                  </div>
                </div>

                {items.length === 0 ? (
                  <p className="text-body-secondary py-3">
                    No interviews in the schedule yet. Generate a draft once applications are closed.
                  </p>
                ) : visible.length === 0 ? (
                  <p className="text-body-secondary py-3">No schedule rows match your filter.</p>
                ) : (
                  <div className="table-wrap mb-3">
                    <table className="table align-middle">
                      <thead>
                        <tr>
                          <th scope="col">App</th>
                          <th scope="col">Applicant</th>
                          <th scope="col">Position</th>
                          <th scope="col">Status</th>
                          <th scope="col">Time</th>
                          <th scope="col">Room</th>
                          <th scope="col">Interviewer</th>
                          <th scope="col">Details</th>
                          {!isConfirmed && <th scope="col">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map((row) => {
                          const badge = STATE_BADGE[row.state] ?? { label: row.state, cls: 'text-bg-secondary' };
                          return (
                            <tr key={row.id} className={row.state === 'conflict' ? 'table-warning' : undefined}>
                              <td>{row.applicationId}</td>
                              <td>
                                <div>{row.applicant.name}</div>
                                <div className="small text-body-secondary">{row.applicant.studentId}</div>
                              </td>
                              <td>{row.position.title}</td>
                              <td>
                                <span className={`badge ${badge.cls}`}>{badge.label}</span>
                              </td>
                              <td>
                                {row.start && row.end
                                  ? `${formatZonedTime(row.start)}–${formatZonedTime(row.end)}`
                                  : '—'}
                              </td>
                              <td>{row.room?.name ?? '—'}</td>
                              <td>{row.interviewer?.name ?? '—'}</td>
                              <td className="small">
                                {row.conflict?.message ?? row.reason ?? '—'}
                              </td>
                              {!isConfirmed && (
                                <td>
                                  {row.state === 'conflict' && (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-warning"
                                      disabled={busy}
                                      onClick={() => openEditor(row, 'resolve')}
                                    >
                                      Resolve
                                    </button>
                                  )}
                                  {row.state === 'unassigned' && (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary"
                                      disabled={busy}
                                      onClick={() => openEditor(row, 'assign')}
                                    >
                                      + Assign Slot
                                    </button>
                                  )}
                                  {row.state === 'proposed' && (
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-secondary"
                                      disabled={busy}
                                      onClick={() => openEditor(row, 'edit')}
                                    >
                                      Edit
                                    </button>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="d-flex flex-wrap gap-2 mt-3">
                  {isDraft && (
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      disabled={busy}
                      onClick={handleSaveDraft}
                    >
                      Save Changes
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={busy || items.length === 0}
                    onClick={handleExportCsv}
                  >
                    Export CSV
                  </button>
                  {isDraft && (
                    <button
                      type="button"
                      className="btn btn-success ms-auto"
                      disabled={busy}
                      onClick={handleConfirm}
                    >
                      Approve &amp; Confirm
                    </button>
                  )}
                </div>
              </section>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
