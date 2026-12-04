import { useState } from 'react';
import { api, ApiError } from '../../api/client.js';
import Check from '../../components/Check.jsx';
import Field from '../../components/Field.jsx';
import {
  DURATIONS,
  emptyRange,
  fromSetup,
  includedIds,
  mapApiFields,
  slotSummary,
  toBody,
  validate,
} from './setupForm.js';

// C4: interviewers with their positions and availability, rooms from the list, one slot duration for the campaign.
export default function InterviewSetupForm({ setup, rooms, interviewers, positions, closeDay }) {
  const [values, setValues] = useState(() => fromSetup(setup, interviewers));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { type: 'success' | 'danger', text }
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const edit = (next) => {
    setValues(next);
    if (tried) setErrors(validate(next, interviewers, closeDay)); // after the first try, messages follow the typing
  };
  const setField = (name) => (event) => edit({ ...values, [name]: event.target.value });
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const setPerson = (id, patch) =>
    edit({ ...values, interviewers: { ...values.interviewers, [id]: { ...values.interviewers[id], ...patch } } });
  const setRange = (id, m, patch) =>
    setPerson(id, {
      availability: values.interviewers[id].availability.map((a, n) => (n === m ? { ...a, ...patch } : a)),
    });

  async function save() {
    if (busy) return; // no double submit while a request is out
    setTried(true);
    setMessage(null);
    const found = validate(values, interviewers, closeDay);
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ type: 'danger', text: 'Fix the fields marked below.' });
      return;
    }
    const ids = includedIds(values, interviewers);
    setBusy(true);
    try {
      const data = await api('/api/interview-setup', { method: 'PUT', body: toBody(values, ids) });
      setValues(fromSetup(data.setup, interviewers)); // the server's version
      setErrors({});
      setMessage({ type: 'success', text: 'Interview setup saved.' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrors(mapApiFields(err.fields, ids)); // the API's messages land on the matching fields
        setMessage({ type: 'danger', text: err.message });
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

  const summary = slotSummary(values);

  return (
    <form onSubmit={(event) => event.preventDefault()} noValidate>
      {message && (
        <div role={message.type === 'danger' ? 'alert' : 'status'} className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <h2 className="h4">1. Interview day and slots</h2>
      <div className="row">
        <div className="col-12 col-md-6">
          <Field
            label="Interview day"
            type="date"
            value={values.interviewDate}
            onChange={setField('interviewDate')}
            error={errors.interviewDate}
          />
        </div>
        <div className="col-12 col-md-6">
          <Field
            label="Slot duration (the same for every interview)"
            as="select"
            value={values.slotDuration}
            onChange={setField('slotDuration')}
            error={errors.slotDuration}
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d} minutes
              </option>
            ))}
          </Field>
        </div>
        <div className="col-12 col-md-6">
          <Field
            label="Window start"
            type="time"
            value={values.windowStart}
            onChange={setField('windowStart')}
            error={errors.windowStart}
          />
        </div>
        <div className="col-12 col-md-6">
          <Field
            label="Window end"
            type="time"
            value={values.windowEnd}
            onChange={setField('windowEnd')}
            error={errors.windowEnd}
          />
        </div>
      </div>
      <p className="text-body-secondary" role="status">
        {summary.count > 0
          ? `This gives ${summary.count} slots of ${values.slotDuration} minutes, from ${summary.first} to ${summary.last}.`
          : 'Enter a time window to see the slots.'}
      </p>

      <h2 className="h4 mt-4">2. Rooms</h2>
      <fieldset aria-describedby={errors.roomIds ? 'rooms-error' : undefined}>
        <legend className="h6">Choose the rooms the interviews can use</legend>
        {rooms.map((r) => (
          <Check
            key={r.id}
            label={r.name}
            checked={values.roomIds.includes(r.id)}
            onChange={() => edit({ ...values, roomIds: toggle(values.roomIds, r.id) })}
          />
        ))}
        {errors.roomIds && (
          <div id="rooms-error" className="text-danger">
            {errors.roomIds}
          </div>
        )}
      </fieldset>

      <h2 className="h4 mt-4">3. Interviewers</h2>
      <p className="text-body-secondary">
        Tick the positions an interviewer covers, then add the times they are free. An interviewer with no position
        ticked is left out.
      </p>
      {interviewers.map((p) => {
        const v = values.interviewers[p.id];
        return (
          <fieldset key={p.id} className="border rounded p-3 mb-3">
            <legend className="h5 px-2 float-none w-auto">{p.name}</legend>
            <fieldset aria-describedby={errors[`iv.${p.id}.positionIds`] ? `pos-error-${p.id}` : undefined}>
              <legend className="h6">Positions of {p.name}</legend>
              {positions.map((pos) => (
                <Check
                  key={pos.id}
                  label={pos.title}
                  checked={v.positionIds.includes(pos.id)}
                  onChange={() => setPerson(p.id, { positionIds: toggle(v.positionIds, pos.id) })}
                />
              ))}
              {errors[`iv.${p.id}.positionIds`] && (
                <div id={`pos-error-${p.id}`} className="text-danger">
                  {errors[`iv.${p.id}.positionIds`]}
                </div>
              )}
            </fieldset>
            {v.availability.length === 0 && <p className="text-body-secondary mt-2">No availability yet.</p>}
            {v.availability.map((a, m) => (
              <div key={a.key} className="row align-items-start mt-2">
                <div className="col-12 col-md-4">
                  <Field
                    label={`Free from (range ${m + 1})`}
                    type="time"
                    value={a.start}
                    onChange={(e) => setRange(p.id, m, { start: e.target.value })}
                    error={errors[`iv.${p.id}.availability.${m}.start`]}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <Field
                    label={`Free until (range ${m + 1})`}
                    type="time"
                    value={a.end}
                    onChange={(e) => setRange(p.id, m, { end: e.target.value })}
                    error={errors[`iv.${p.id}.availability.${m}.end`]}
                  />
                </div>
                <div className="col-12 col-md-4 mb-3">
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    disabled={busy}
                    onClick={() => setPerson(p.id, { availability: v.availability.filter((_, n) => n !== m) })}
                  >
                    Remove range {m + 1} of {p.name}
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-outline-primary mt-2"
              disabled={busy}
              onClick={() => setPerson(p.id, { availability: [...v.availability, emptyRange()] })}
            >
              Add availability for {p.name}
            </button>
          </fieldset>
        );
      })}

      <div className="border-top pt-3">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
          {busy ? 'Saving…' : 'Save Interview Setup'}
        </button>
      </div>
    </form>
  );
}
