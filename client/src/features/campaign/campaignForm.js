// Pure helpers of the campaign form (C3): the form's values, the API body, and the checks of the contract.
let counter = 0;
const key = () => `row-${++counter}`; // React keys for rows that have no id yet

export const emptyPosition = () => ({ key: key(), title: '', quota: '', description: '', requirements: '' });
export const emptyDepartment = () => ({ key: key(), name: '', positions: [emptyPosition()] });
export const emptyValues = () => ({
  name: '',
  club: 'Student Activities Board (SAB)',
  description: '',
  instructions: '',
  opensAt: '',
  closesAt: '',
  departments: [emptyDepartment()],
});

// The API's dates are ISO with +07:00; <input type="datetime-local"> wants YYYY-MM-DDTHH:mm.
const toInput = (iso) => (iso ? iso.slice(0, 16) : '');
const fromInput = (value) => (value ? `${value}:00+07:00` : undefined);

export function fromCampaign(c) {
  if (!c) return emptyValues();
  return {
    name: c.name ?? '',
    club: c.club ?? '',
    description: c.description ?? '',
    instructions: c.instructions ?? '',
    opensAt: toInput(c.opensAt),
    closesAt: toInput(c.closesAt),
    departments: (c.departments.length ? c.departments : [emptyDepartment()]).map((d) => ({
      key: d.id ?? d.key,
      id: d.id,
      name: d.name,
      positions: d.positions.map((p) => ({
        key: p.id ?? p.key,
        id: p.id,
        title: p.title,
        quota: String(p.quota),
        description: p.description,
        requirements: p.requirements,
      })),
    })),
  };
}

const blankPosition = (p) => !p.title.trim() && p.quota === '' && !p.description.trim() && !p.requirements.trim();

/** Rows the user left completely blank are dropped before saving, so an empty row never blocks a draft. */
export function compact(v) {
  const departments = v.departments
    .map((d) => ({ ...d, positions: d.positions.filter((p) => p.id || !blankPosition(p)) }))
    .filter((d) => d.id || d.name.trim() || d.positions.length > 0);
  return { ...v, departments };
}

export function toBody(v) {
  return {
    name: v.name.trim(),
    club: v.club.trim(),
    description: v.description,
    instructions: v.instructions,
    opensAt: fromInput(v.opensAt),
    closesAt: fromInput(v.closesAt),
    departments: v.departments.map((d) => ({
      ...(d.id && { id: d.id }),
      name: d.name.trim(),
      positions: d.positions.map((p) => ({
        ...(p.id && { id: p.id }),
        title: p.title.trim(),
        ...(p.quota !== '' && { quota: Number(p.quota) }),
        description: p.description,
        requirements: p.requirements,
      })),
    })),
  };
}

const isQuota = (q) => /^\d+$/.test(q) && Number(q) >= 1 && Number(q) <= 999;

/**
 * The checks of docs/api/02-campaigns.md. A draft only needs a name and sane values;
 * `complete: true` (publishing, or saving an open campaign) needs everything (BR-01).
 * Returns { fieldPath: message }, with the same paths as the API's `fields`.
 */
export function validate(v, complete) {
  const e = {};
  if (!v.name.trim()) e.name = 'Name is required.';
  else if (v.name.length > 120) e.name = 'Name must be at most 120 characters.';
  if (v.club.length > 120) e.club = 'Club must be at most 120 characters.';
  if (v.description.length > 2000) e.description = 'Description must be at most 2000 characters.';
  if (v.instructions.length > 2000) e.instructions = 'Instructions must be at most 2000 characters.';
  if (complete) {
    if (!v.club.trim()) e.club = 'Club is required.';
    if (!v.description.trim()) e.description = 'Description is required.';
    if (!v.instructions.trim()) e.instructions = 'Instructions are required.';
    if (!v.opensAt) e.opensAt = 'Opening date is required.';
    if (!v.closesAt) e.closesAt = 'Closing date is required.';
    if (v.opensAt && v.closesAt && v.closesAt <= v.opensAt) e.closesAt = 'Closing date must be after the opening date.';
    if (!v.departments.some((d) => d.positions.length > 0)) e.departments = 'Add at least one position.';
  }
  v.departments.forEach((d, i) => {
    if (!d.name.trim()) e[`departments.${i}.name`] = 'Department name is required.';
    else if (d.name.length > 80) e[`departments.${i}.name`] = 'Department name must be at most 80 characters.';
    d.positions.forEach((p, j) => {
      const at = `departments.${i}.positions.${j}`;
      if (p.title.length > 80) e[`${at}.title`] = 'Title must be at most 80 characters.';
      if (p.quota !== '' && !isQuota(p.quota)) e[`${at}.quota`] = 'Quota must be a whole number from 1 to 999.';
      if (p.description.length > 1000) e[`${at}.description`] = 'Description must be at most 1000 characters.';
      if (p.requirements.length > 1000) e[`${at}.requirements`] = 'Requirements must be at most 1000 characters.';
      if (complete) {
        if (!p.title.trim()) e[`${at}.title`] = 'Title is required.';
        if (p.quota === '') e[`${at}.quota`] = 'Quota is required.';
        if (!p.description.trim()) e[`${at}.description`] = 'Description is required.';
        if (!p.requirements.trim()) e[`${at}.requirements`] = 'Requirements are required.';
      }
    });
  });
  return e;
}
