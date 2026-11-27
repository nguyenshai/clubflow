// Campaigns (docs/api/02-campaigns.md): C1 and C3.
import { error, invalid, notFound } from '../lib/errors.mjs';

const EXEC = ['executive'];
const isText = (v) => typeof v === 'string';
const isDate = (v) => isText(v) && !Number.isNaN(Date.parse(v));
const isQuota = (v) => Number.isInteger(v) && v >= 1 && v <= 999;

/** What a person sees; in `empty` mode every list inside the campaign is []. */
const view = (ctx, c) => ({
  ...c,
  departments: ctx.list(c.departments.map((d) => ({ ...d, positions: ctx.list(d.positions) }))),
});

const findCampaign = (db, id) => db.campaigns.find((c) => c.id === id);

/** Limits that hold for a draft too: only what is present is checked. Returns { field: message }. */
function checkShape(body) {
  const f = {};
  const text = (key, label, max) => {
    if (body[key] === undefined) return;
    if (!isText(body[key]) || body[key].length > max) f[key] = `${label} must be text of at most ${max} characters.`;
  };
  if (!isText(body.name) || !body.name.trim()) f.name = 'Name is required.';
  else if (body.name.length > 120) f.name = 'Name must be at most 120 characters.';
  text('club', 'Club', 120);
  text('description', 'Description', 2000);
  text('instructions', 'Instructions', 2000);
  if (body.opensAt != null && !isDate(body.opensAt)) f.opensAt = 'Enter a valid opening date.';
  if (body.closesAt != null && !isDate(body.closesAt)) f.closesAt = 'Enter a valid closing date.';
  if (body.departments !== undefined) {
    if (!Array.isArray(body.departments)) f.departments = 'Departments must be a list.';
    else {
      body.departments.forEach((d, i) => {
        if (!isText(d?.name) || !d.name.trim() || d.name.length > 80) f[`departments.${i}.name`] = 'Department name is required (at most 80 characters).';
        if (d?.positions !== undefined && !Array.isArray(d.positions)) f[`departments.${i}.positions`] = 'Positions must be a list.';
        (Array.isArray(d?.positions) ? d.positions : []).forEach((p, j) => {
          const at = `departments.${i}.positions.${j}`;
          if (p?.title !== undefined && (!isText(p.title) || p.title.length > 80)) f[`${at}.title`] = 'Title must be at most 80 characters.';
          if (p?.quota !== undefined && !isQuota(p.quota)) f[`${at}.quota`] = 'Quota must be a whole number from 1 to 999.';
          if (p?.description !== undefined && (!isText(p.description) || p.description.length > 1000)) f[`${at}.description`] = 'Description must be at most 1000 characters.';
          if (p?.requirements !== undefined && (!isText(p.requirements) || p.requirements.length > 1000)) f[`${at}.requirements`] = 'Requirements must be at most 1000 characters.';
        });
      });
    }
  }
  return f;
}

/** The checks of BR-01 that publishing adds on top of checkShape. */
function checkComplete(body) {
  const f = {};
  const need = (key, label) => {
    if (!isText(body[key]) || !body[key].trim()) f[key] = `${label} is required.`;
  };
  need('club', 'Club');
  need('description', 'Description');
  need('instructions', 'Instructions');
  if (!isText(body.opensAt)) f.opensAt = 'Opening date is required.';
  if (!isText(body.closesAt)) f.closesAt = 'Closing date is required.';
  if (isDate(body.opensAt) && isDate(body.closesAt) && Date.parse(body.closesAt) <= Date.parse(body.opensAt)) {
    f.closesAt = 'Closing date must be after the opening date.';
  }
  const deps = Array.isArray(body.departments) ? body.departments : [];
  if (!deps.some((d) => Array.isArray(d?.positions) && d.positions.length > 0)) f.departments = 'Add at least one position.';
  deps.forEach((d, i) =>
    (Array.isArray(d?.positions) ? d.positions : []).forEach((p, j) => {
      const at = `departments.${i}.positions.${j}`;
      if (!isText(p?.title) || !p.title.trim()) f[`${at}.title`] = 'Title is required.';
      if (!isQuota(p?.quota)) f[`${at}.quota`] = 'Quota must be a whole number from 1 to 999.';
      if (!isText(p?.description) || !p.description.trim()) f[`${at}.description`] = 'Description is required.';
      if (!isText(p?.requirements) || !p.requirements.trim()) f[`${at}.requirements`] = 'Requirements are required.';
    }),
  );
  return f;
}

/** Builds the stored departments of a body: ids that are sent are kept, new rows get new ids. */
function buildDepartments(db, body) {
  return (body.departments ?? []).map((d) => ({
    id: isText(d.id) && d.id ? d.id : `d-draft-${++db.seq.department}`,
    name: d.name,
    positions: (d.positions ?? []).map((p) => ({
      id: isText(p.id) && p.id ? p.id : `p-draft-${++db.seq.position}`,
      title: p.title ?? '',
      quota: p.quota ?? 1,
      description: p.description ?? '',
      requirements: p.requirements ?? '',
    })),
  }));
}

const readableFields = (body) => ({
  name: body.name,
  club: body.club ?? '',
  description: body.description ?? '',
  instructions: body.instructions ?? '',
  opensAt: body.opensAt ?? null,
  closesAt: body.closesAt ?? null,
});

function current(ctx) {
  const c = ctx.db.campaign;
  if (!c.id) return notFound('No campaign is published.');
  return { status: 200, body: { campaign: view(ctx, c) } };
}

function getOne(ctx) {
  const c = findCampaign(ctx.db, ctx.params.id);
  // A draft is visible only to the Executive (BR-02).
  if (!c || (c.status === 'draft' && ctx.user?.role !== 'executive')) return notFound('Campaign not found.');
  return { status: 200, body: { campaign: view(ctx, c) } };
}

function listAll(ctx) {
  const items = ctx.db.campaigns.map((c) => ({ id: c.id, name: c.name, status: c.status, opensAt: c.opensAt, closesAt: c.closesAt }));
  return { status: 200, body: { items: ctx.list(items) } };
}

function create(ctx) {
  const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const fields = checkShape(body);
  if (Object.keys(fields).length) return invalid(fields);
  const { db } = ctx;
  const campaign = {
    id: `c-draft-${++db.seq.campaign}`,
    ...readableFields(body),
    status: 'draft',
    departments: buildDepartments(db, body),
  };
  db.campaigns.push(campaign);
  return { status: 201, body: { campaign: view(ctx, campaign) } };
}

function save(ctx) {
  const { db } = ctx;
  const c = findCampaign(db, ctx.params.id);
  if (!c) return notFound('Campaign not found.');
  if (db.schedule?.status === 'confirmed') return error(409, 'SCHEDULE_CONFIRMED', 'The schedule is confirmed: the campaign is read-only.');
  const body = ctx.body && typeof ctx.body === 'object' ? ctx.body : {};
  const fields = checkShape(body);
  // The body replaces the stored campaign, so departments must be sent ([] clears them).
  if (body.departments === undefined) fields.departments = 'Send the departments ([] for none).';
  // An open or closed campaign must still pass the publish checks (BR-01).
  if (c.status !== 'draft') Object.assign(fields, checkComplete(body));
  if (Object.keys(fields).length) return invalid(fields);
  // BR-04: a position that has applications cannot be removed.
  const kept = new Set((body.departments ?? []).flatMap((d) => (d.positions ?? []).map((p) => p.id)));
  for (const d of c.departments) {
    for (const p of d.positions) {
      if (!kept.has(p.id) && db.applications.some((a) => a.positionId === p.id)) {
        return error(409, 'POSITION_IN_USE', `${p.title} already has applications, so it cannot be removed.`);
      }
      // A position an interviewer is assigned to in the interview setup cannot be removed either.
      if (!kept.has(p.id) && db.activeSetup?.campaignId === c.id && db.activeSetup.interviewers.some((i) => i.positionIds.includes(p.id))) {
        return error(409, 'POSITION_IN_USE', `${p.title} is assigned to an interviewer in the interview setup, so it cannot be removed.`);
      }
    }
  }
  Object.assign(c, readableFields(body), { departments: buildDepartments(db, body) });
  return { status: 200, body: { campaign: view(ctx, c) } };
}

function publish(ctx) {
  const { db } = ctx;
  const c = findCampaign(db, ctx.params.id);
  if (!c) return notFound('Campaign not found.');
  if (c.status !== 'draft') return error(409, 'CAMPAIGN_NOT_DRAFT', 'Only a draft can be published.');
  const fields = { ...checkShape(c), ...checkComplete(c) };
  if (Object.keys(fields).length) return invalid(fields, 'The campaign cannot be published yet.');
  // One campaign at a time: the open one must be closed first. Checked after the fields, so the
  // Executive learns what to fix in the draft even while the other campaign is still open.
  const open = db.campaigns.find((o) => o.status === 'open');
  if (open) return error(409, 'CAMPAIGN_ALREADY_OPEN', `${open.name} is still open. Close it before publishing another campaign.`, {}, { campaignId: open.id });
  c.status = 'open';
  return { status: 200, body: { campaign: view(ctx, c) } };
}

function close(ctx) {
  const c = findCampaign(ctx.db, ctx.params.id);
  if (!c) return notFound('Campaign not found.');
  if (c.status !== 'open') return error(409, 'CAMPAIGN_NOT_OPEN', 'Only an open campaign can be closed.');
  c.status = 'closed';
  return { status: 200, body: { campaign: view(ctx, c) } };
}

// Static paths first: /api/campaigns/current before /api/campaigns/:id.
export const routes = [
  { method: 'GET', path: '/api/campaigns/current', handler: current },
  { method: 'GET', path: '/api/campaigns/:id', handler: getOne },
  { method: 'GET', path: '/api/campaigns', roles: EXEC, handler: listAll },
  { method: 'POST', path: '/api/campaigns', roles: EXEC, forbiddenMessage: 'Only the Executive can create a campaign.', handler: create },
  { method: 'PUT', path: '/api/campaigns/:id', roles: EXEC, handler: save },
  { method: 'POST', path: '/api/campaigns/:id/publish', roles: EXEC, handler: publish },
  { method: 'POST', path: '/api/campaigns/:id/close', roles: EXEC, handler: close },
];
