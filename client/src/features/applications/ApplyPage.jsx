// C5 — apply for one position (docs/design/flows/c5-apply.md, Figma page "C5 Apply").
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import PageHeader from '../../components/PageHeader.jsx';
import Panel from '../../components/Panel.jsx';
import DataState from '../../components/DataState.jsx';
import Field from '../../components/Field.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate } from '../../lib/format.js';
import { myApplicationsPath, submitApplication } from './api.js';
import { countWords, MAX_WORDS, validateApplication } from './validation.js';
import { existingApplicationId, findPosition, FORM_FIELDS, NOTICE, readSubmitError, slotDay, slotLabel, toApplicationFormData } from './apply.js';
import { formatSize } from './labels.js';
import { OPEN_POSITIONS_PATH } from './links.js';
import './applications.css';

const MY_APPLICATIONS = '/my/applications';
const YEARS = ['0', '1', '2', '3', '4', '5', '6'];
const LABEL = {
  fullName: 'Full name',
  studentId: 'Student ID',
  email: 'E-mail',
  phone: 'Phone',
  faculty: 'Faculty',
  studyYear: 'Year of study',
  statement: 'Motivation statement',
  availability: 'Interview availability',
  cv: 'CV',
  positionId: 'Position',
};
const inputId = (field) => (field === 'availability' ? 'apply-availability-0' : `apply-${field}`);

function NotOpen() {
  return (
    <>
      <div className="alert alert-warning" role="alert">This position is not open for applications.</div>
      <Link to={OPEN_POSITIONS_PATH}>See open positions</Link>
    </>
  );
}

function AboutPosition({ position, instructions }) {
  return (
    <Panel as="aside" title="About this position" titleId="apply-about">
      <dl className="cf-apply-about mb-0">
        <dt>What you will do</dt>
        <dd>{position.description}</dd>
        <dt>What we look for</dt>
        <dd>{position.requirements}</dd>
        <dt>How to apply</dt>
        <dd>{instructions}</dd>
      </dl>
    </Panel>
  );
}

/** The form itself. Stays mounted after any answer, so typed values, slots and the chosen file are kept. */
function ApplyForm({ positionId, slots, defaultName, onGone }) {
  const navigate = useNavigate();
  const summaryRef = useRef(null);
  const sending = useRef(false);
  // Set after a failed submit; the summary takes focus on the first render where it exists. (react-hook-form
  // calls onInvalid before it raises submitCount, so the summary is not rendered yet at that moment.)
  const focusSummary = useRef(false);
  const requestSummaryFocus = () => {
    focusSummary.current = true;
  };
  const [summaryOnly, setSummaryOnly] = useState({}); // 400 fields with no input (positionId)
  const [closed, setClosed] = useState(null); // 409 CAMPAIGN_CLOSED message
  const closedRef = useRef(null);
  const [failed, setFailed] = useState(null); // 500 / network message

  const { register, control, handleSubmit, watch, setError, formState } = useForm({
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: false,
    defaultValues: { fullName: defaultName, studentId: '', email: '', phone: '', faculty: '', studyYear: '', statement: '', availability: [], cv: null },
    resolver: (values) => {
      const found = validateApplication({ ...values, positionId });
      const errors = Object.fromEntries(Object.entries(found).map(([k, message]) => [k, { type: 'validate', message }]));
      return Object.keys(errors).length ? { values: {}, errors } : { values, errors: {} };
    },
  });
  const { errors, isSubmitting, submitCount } = formState;

  // The closed warning sits above the form, far from Submit on a phone: move focus (and the view) to it.
  useEffect(() => {
    if (closed) closedRef.current?.focus();
  }, [closed]);

  useEffect(() => {
    if (focusSummary.current && summaryRef.current) {
      focusSummary.current = false;
      summaryRef.current.focus();
    }
  });

  const problems = [
    ...FORM_FIELDS.filter((f) => errors[f]).map((f) => ({ field: f, message: errors[f].message })),
    ...Object.entries(summaryOnly).map(([field, message]) => ({ field, message })),
  ];
  const statementWords = countWords(watch('statement'));
  const cvFile = watch('cv');
  const noSlots = slots.length === 0;

  async function onValid(values) {
    if (sending.current) return;
    sending.current = true;
    setSummaryOnly({});
    setClosed(null);
    setFailed(null);
    try {
      const { application } = await submitApplication(toApplicationFormData({ ...values, positionId }));
      navigate(`${MY_APPLICATIONS}/${application.id}`, { state: { notice: NOTICE.submitted } });
    } catch (e) {
      const r = readSubmitError(e);
      if (r.kind === 'duplicate') navigate(`${MY_APPLICATIONS}/${r.applicationId}`, { state: { notice: NOTICE.duplicate } });
      else if (r.kind === 'notFound') onGone();
      else if (r.kind === 'closed') setClosed(r.message);
      else if (r.kind === 'failed') setFailed(r.message);
      else {
        const rest = {};
        for (const [field, message] of Object.entries(r.fields)) {
          if (FORM_FIELDS.includes(field)) setError(field, { type: 'server', message });
          else rest[field] = message;
        }
        setSummaryOnly(rest);
        requestSummaryFocus();
      }
    } finally {
      sending.current = false;
    }
  }

  const goTo = (field) => (event) => {
    event.preventDefault();
    document.getElementById(inputId(field))?.focus();
  };

  return (
    <form noValidate onSubmit={handleSubmit(onValid, requestSummaryFocus)} className="d-grid gap-4">
      {closed && <div className="alert alert-warning mb-0" role="alert" tabIndex={-1} ref={closedRef}>{closed}</div>}
      {submitCount > 0 && problems.length > 0 && (
        <div className="alert alert-danger mb-0" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby="apply-summary-title">
          <p id="apply-summary-title" className="fw-semibold mb-2">Please fix the highlighted fields.</p>
          <ul className="mb-0">
            {problems.map(({ field, message }) => (
              <li key={field}>
                {FORM_FIELDS.includes(field) ? <a href={`#${inputId(field)}`} onClick={goTo(field)}>{message}</a> : `${LABEL[field] ?? field}: ${message}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="cf-panel">
        <legend className="h2 mb-3">About you</legend>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <Field id="apply-fullName" label="Full name (required)" error={errors.fullName?.message}>
              <input type="text" className="form-control" autoComplete="name" {...register('fullName')} />
            </Field>
          </div>
          <div className="col-12 col-md-6">
            <Field id="apply-studentId" label="Student ID (required)" hint="8 digits." error={errors.studentId?.message}>
              <input type="text" inputMode="numeric" className="form-control" {...register('studentId')} />
            </Field>
          </div>
          <div className="col-12 col-md-6">
            <Field id="apply-email" label="E-mail (required)" error={errors.email?.message}>
              <input type="email" className="form-control" autoComplete="email" {...register('email')} />
            </Field>
          </div>
          <div className="col-12 col-md-6">
            <Field id="apply-phone" label="Phone (required)" hint="10 digits, starting with 0." error={errors.phone?.message}>
              <input type="tel" className="form-control" autoComplete="tel" {...register('phone')} />
            </Field>
          </div>
          <div className="col-12 col-md-6">
            <Field id="apply-faculty" label="Faculty (required)" error={errors.faculty?.message}>
              <input type="text" className="form-control" {...register('faculty')} />
            </Field>
          </div>
          <div className="col-12 col-md-6">
            <Field id="apply-studyYear" label="Year of study (required)" error={errors.studyYear?.message}>
              <select className="form-select" {...register('studyYear')}>
                <option value="">Choose…</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
          </div>
        </div>
      </fieldset>

      <fieldset className="cf-panel">
        <legend className="h2 mb-3">Motivation</legend>
        <Field id="apply-statement" label="Motivation statement (required)" error={errors.statement?.message}>
          <textarea className="form-control" rows={6} {...register('statement')} />
        </Field>
        <p className={`text-end mb-0 mt-2 ${statementWords > MAX_WORDS ? 'cf-error' : 'cf-muted'}`} aria-live="polite">
          {statementWords} / {MAX_WORDS} words
        </p>
      </fieldset>

      <fieldset className="cf-panel" aria-describedby={['apply-availability-hint', errors.availability ? 'apply-availability-error' : null].filter(Boolean).join(' ')}>
        <legend className="h2 mb-3">Interview availability</legend>
        {noSlots ? (
          <p id="apply-availability-hint" className="cf-muted mb-0">Interview times are not set yet. Please check back later.</p>
        ) : (
          <>
            <p id="apply-availability-hint" className="cf-muted">Interviews are on {slotDay(slots)}. Choose every time you are free (at least one).</p>
            <Controller
              name="availability"
              control={control}
              render={({ field }) => (
                <div className="cf-slots">
                  {slots.map((s, i) => {
                    const checked = field.value.includes(s.id);
                    return (
                      <label key={s.id} className={`cf-slot${checked ? ' cf-slot-checked' : ''}`}>
                        <input
                          id={i === 0 ? 'apply-availability-0' : undefined}
                          type="checkbox"
                          className="form-check-input m-0"
                          checked={checked}
                          aria-invalid={errors.availability ? 'true' : undefined}
                          onChange={(e) => field.onChange(e.target.checked ? [...field.value, s.id] : field.value.filter((x) => x !== s.id))}
                          onBlur={field.onBlur}
                        />
                        <span>{slotLabel(s)}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </>
        )}
        {errors.availability && <p id="apply-availability-error" className="cf-error fw-semibold mb-0 mt-2">{errors.availability.message}</p>}
      </fieldset>

      <fieldset className="cf-panel">
        <legend className="h2 mb-3">CV</legend>
        <Controller
          name="cv"
          control={control}
          render={({ field }) => (
            <Field id="apply-cv" label="CV (required)" hint="PDF, at most 5 MB." error={errors.cv?.message}>
              <input
                type="file"
                className="form-control"
                accept="application/pdf"
                onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
                onBlur={field.onBlur}
              />
            </Field>
          )}
        />
        {cvFile && <p className="mb-0 mt-2" aria-live="polite">Chosen: {cvFile.name} · {formatSize(cvFile.size)}</p>}
      </fieldset>

      {failed && <div className="alert alert-danger mb-0" role="alert">{failed}</div>}
      <div className="cf-apply-actions">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting || noSlots}>
          {isSubmitting && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
          {isSubmitting ? 'Submitting…' : 'Submit application'}
        </button>
        <Link to={OPEN_POSITIONS_PATH} className="btn btn-outline-secondary">Cancel</Link>
      </div>
    </form>
  );
}

export default function ApplyPage() {
  const { positionId } = useParams();
  const { user } = useAuth();
  const [gone, setGone] = useState(false);
  const current = useApi('/api/campaigns/current');
  const slots = useApi('/api/interview-setup/slots');
  const mine = useApi(myApplicationsPath);

  const campaign = current.data?.campaign ?? null;
  const position = findPosition(campaign, positionId);
  usePageTitle(position ? `Apply: ${position.title}` : 'Apply');

  const loading = current.loading || slots.loading || mine.loading;
  const loadError = (current.error?.status === 404 ? null : current.error) ?? slots.error ?? mine.error;
  const retry = () => {
    current.reload();
    slots.reload();
    mine.reload();
  };
  const crumbs = [{ to: OPEN_POSITIONS_PATH, label: 'Open positions' }, { label: 'Apply' }];
  const header = (
    <PageHeader
      crumbs={crumbs}
      title={position ? `Apply: ${position.title}` : 'Apply'}
      badge={position && campaign ? <StatusBadge kind="campaign" value={campaign.status} /> : null}
      meta={position && campaign ? `${position.department} · Applications close ${formatDate(campaign.closesAt)}` : null}
    />
  );

  let body;
  if (loading || loadError) {
    body = (
      <DataState loading={loading} error={loadError} onRetry={retry} loadingText="Loading the application form…">
        {null}
      </DataState>
    );
    if (loadError && !loading) body = <><p className="fw-semibold mb-2">Could not load the application form.</p>{body}</>;
  } else if (gone || !position) {
    body = <NotOpen />;
  } else if (campaign.status !== 'open') {
    body = (
      <>
        <div className="alert alert-warning" role="alert">Applications for this campaign are closed.</div>
        <Link to={MY_APPLICATIONS}>See my applications</Link>
      </>
    );
  } else {
    const existing = existingApplicationId(mine.data?.items, positionId);
    body = existing ? (
      <Panel as="div">
        <p className="h3 mb-3">You already applied for this position.</p>
        <Link to={`${MY_APPLICATIONS}/${existing}`}>View application {existing}</Link>
      </Panel>
    ) : (
      <div className="row g-4">
        <div className="col-12 col-xl-4 order-xl-2">
          <AboutPosition position={position} instructions={campaign.instructions} />
        </div>
        <div className="col-12 col-xl-8 order-xl-1">
          <ApplyForm positionId={positionId} slots={slots.data?.items ?? []} defaultName={user?.name ?? ''} onGone={() => setGone(true)} />
        </div>
      </div>
    );
  }

  return (
    <>
      {header}
      {body}
    </>
  );
}
