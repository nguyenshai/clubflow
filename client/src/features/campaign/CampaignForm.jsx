import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../api/client.js';
import Field from '../../components/Field.jsx';
import { compact, emptyDepartment, emptyPosition, fromCampaign, toBody, validate } from './campaignForm.js';

// C3: details, dates, instructions, and rows of departments and positions.
// Save as Draft, Preview Campaign and Publish Campaign all go through the API; the values stay on the screen after an error.
export default function CampaignForm({ campaign, initialMessage = null }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => fromCampaign(campaign));
  const [id, setId] = useState(campaign?.id ?? null);
  const [status, setStatus] = useState(campaign?.status ?? 'draft');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(initialMessage); // { type: 'success' | 'danger', text, link? }
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const isDraft = status === 'draft';

  const edit = (next, completeCheck = !isDraft) => {
    setValues(next);
    if (tried) setErrors(validate(next, completeCheck)); // after the first try, messages follow the typing
  };
  const setField = (name) => (event) => edit({ ...values, [name]: event.target.value });
  const setDepartments = (departments) => edit({ ...values, departments });
  const setDept = (i, patch) => setDepartments(values.departments.map((d, n) => (n === i ? { ...d, ...patch } : d)));
  const setPos = (i, j, patch) =>
    setDept(i, { positions: values.departments[i].positions.map((p, n) => (n === j ? { ...p, ...patch } : p)) });

  const adopt = (c) => {
    setId(c.id);
    setStatus(c.status);
    setValues(fromCampaign(c)); // the server's version: new rows now have their ids
  };

  async function persist(clean) {
    const body = toBody(clean);
    const data = id
      ? await api(`/api/campaigns/${id}`, { method: 'PUT', body })
      : await api('/api/campaigns', { method: 'POST', body });
    return data.campaign;
  }

  async function run(kind) {
    if (busy) return; // no double submit while a request is out
    setTried(true);
    setMessage(null);
    const complete = kind === 'publish' || !isDraft;
    const clean = compact(values); // blank rows are dropped, so the row numbers match the API's field paths
    setValues(clean);
    const found = validate(clean, complete);
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ type: 'danger', text: 'Fix the fields marked below.' });
      return;
    }
    setBusy(true);
    let saved = null;
    try {
      saved = await persist(clean);
      adopt(saved);
      setErrors({});
      let done = { type: 'success', text: isDraft ? 'Draft saved.' : 'Changes saved.' };
      if (kind === 'publish') {
        const data = await api(`/api/campaigns/${saved.id}/publish`, { method: 'POST' });
        adopt(data.campaign);
        done = {
          type: 'success',
          text: 'Campaign published. Applications are open.',
          link: { to: '/executive/applications', label: 'Open Application Review' },
        };
      }
      if (kind === 'preview') {
        navigate(`/executive/campaigns/${saved.id}/preview`);
        return;
      }
      if (!campaign) navigate(`/executive/campaigns/${saved.id}`, { replace: true, state: { message: done } });
      else setMessage(done);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrors(err.fields); // the API's messages land on the matching fields
        setMessage({
          type: 'danger',
          text: saved
            ? 'The draft was saved, but the campaign cannot be published yet. Fix the fields marked below.'
            : err.message,
        });
      } else {
        setMessage({
          type: 'danger',
          text: err instanceof ApiError ? err.message : 'Something went wrong. Try again.',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => event.preventDefault()} noValidate>
      <p>
        <span className={`badge ${isDraft ? 'text-bg-secondary' : 'text-bg-success'}`}>{status}</span>
      </p>
      {message && (
        <div role={message.type === 'danger' ? 'alert' : 'status'} className={`alert alert-${message.type}`}>
          {message.text} {message.link && <Link to={message.link.to}>{message.link.label}</Link>}
        </div>
      )}

      <h2 className="h4">1. Campaign overview and timeline</h2>
      <Field
        label="Campaign name"
        value={values.name}
        onChange={setField('name')}
        error={errors.name}
        autoComplete="off"
      />
      <Field label="Host club" value={values.club} onChange={setField('club')} error={errors.club} autoComplete="off" />
      <Field
        label="Description"
        as="textarea"
        rows={3}
        value={values.description}
        onChange={setField('description')}
        error={errors.description}
      />
      <div className="row">
        <div className="col-12 col-md-6">
          <Field
            label="Applications open"
            type="datetime-local"
            value={values.opensAt}
            onChange={setField('opensAt')}
            error={errors.opensAt}
          />
        </div>
        <div className="col-12 col-md-6">
          <Field
            label="Applications close"
            type="datetime-local"
            value={values.closesAt}
            onChange={setField('closesAt')}
            error={errors.closesAt}
          />
        </div>
      </div>
      <Field
        label="Application instructions"
        as="textarea"
        rows={3}
        value={values.instructions}
        onChange={setField('instructions')}
        error={errors.instructions}
        hint="Students read this at the top of the application form."
      />

      <h2 className="h4 mt-4">2. Departments and positions</h2>
      {errors.departments && (
        <div role="alert" className="alert alert-danger">
          {errors.departments}
        </div>
      )}
      {values.departments.map((d, i) => (
        <fieldset key={d.key} className="border rounded p-3 mb-3">
          <legend className="h5 px-2 float-none w-auto">Department {i + 1}</legend>
          <Field
            label="Department name"
            value={d.name}
            onChange={(e) => setDept(i, { name: e.target.value })}
            error={errors[`departments.${i}.name`]}
          />
          {d.positions.map((p, j) => {
            const at = `departments.${i}.positions.${j}`;
            return (
              <fieldset key={p.key} className="border rounded p-3 mb-3 bg-body-tertiary">
                <legend className="h6 px-2 float-none w-auto">
                  Position {j + 1} of department {i + 1}
                </legend>
                <div className="row">
                  <div className="col-12 col-md-8">
                    <Field
                      label="Position title"
                      value={p.title}
                      onChange={(e) => setPos(i, j, { title: e.target.value })}
                      error={errors[`${at}.title`]}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <Field
                      label="Quota"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      value={p.quota}
                      onChange={(e) => setPos(i, j, { quota: e.target.value })}
                      error={errors[`${at}.quota`]}
                    />
                  </div>
                </div>
                <Field
                  label="Role description"
                  as="textarea"
                  rows={2}
                  value={p.description}
                  onChange={(e) => setPos(i, j, { description: e.target.value })}
                  error={errors[`${at}.description`]}
                />
                <Field
                  label="Requirements and skills"
                  as="textarea"
                  rows={2}
                  value={p.requirements}
                  onChange={(e) => setPos(i, j, { requirements: e.target.value })}
                  error={errors[`${at}.requirements`]}
                />
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  disabled={busy}
                  onClick={() => setDept(i, { positions: d.positions.filter((_, n) => n !== j) })}
                >
                  Remove position {j + 1} of department {i + 1}
                </button>
              </fieldset>
            );
          })}
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={busy}
              onClick={() => setDept(i, { positions: [...d.positions, emptyPosition()] })}
            >
              Add position to department {i + 1}
            </button>
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={busy}
              onClick={() => setDepartments(values.departments.filter((_, n) => n !== i))}
            >
              Remove department {i + 1}
            </button>
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="btn btn-outline-primary mb-4"
        disabled={busy}
        onClick={() => setDepartments([...values.departments, emptyDepartment()])}
      >
        Add department
      </button>

      <div className="d-flex flex-wrap gap-2 border-top pt-3">
        <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={() => run('save')}>
          {isDraft ? 'Save as Draft' : 'Save Changes'}
        </button>
        <button type="button" className="btn btn-outline-primary" disabled={busy} onClick={() => run('preview')}>
          Preview Campaign
        </button>
        {isDraft && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run('publish')}>
            {busy ? 'Working…' : 'Publish Campaign'}
          </button>
        )}
      </div>
    </form>
  );
}
