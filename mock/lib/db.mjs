// The in-memory data of the mock. It starts from mock/data/*.json and starts over when the mock restarts.
// Route handlers of every owner read the same db:
//   db.users, db.campaigns, db.rooms, db.setup, db.applications, db.schedule  (stored)
//   db.campaign, db.activeSetup, db.positions, db.slots                      (computed from the stored data)
import fs from 'node:fs';

function readJson(name, fallback) {
  const url = new URL(`../data/${name}`, import.meta.url);
  if (!fs.existsSync(url)) return fallback;
  return JSON.parse(fs.readFileSync(url, 'utf8'));
}

const pad = (n) => String(n).padStart(2, '0');
export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
export const toHHmm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** The window cut into pieces of slotDuration: [{ id: 's-0900', start, end }]. */
export function slotsOf(setup) {
  if (!setup) return [];
  const slots = [];
  const end = toMinutes(setup.windowEnd);
  for (let t = toMinutes(setup.windowStart); t + setup.slotDuration <= end; t += setup.slotDuration) {
    slots.push({
      id: `s-${pad(Math.floor(t / 60))}${pad(t % 60)}`,
      start: `${setup.interviewDate}T${toHHmm(t)}:00+07:00`,
      end: `${setup.interviewDate}T${toHHmm(t + setup.slotDuration)}:00+07:00`,
    });
  }
  return slots;
}

export function freshDb() {
  const db = {
    users: readJson('users.json', []),
    campaigns: readJson('campaigns.json', []),
    rooms: readJson('rooms.json', []),
    setup: readJson('setup.json', null),
    applications: readJson('applications.json', []),
    schedule: { status: 'none' },
    seq: { campaign: 0, department: 0, position: 0 },
  };
  Object.defineProperties(db, {
    // The active campaign: the open one (publish allows one at a time); with none open, the latest closed one.
    campaign: {
      get() {
        const open = this.campaigns.find((c) => c.status === 'open');
        if (open) return open;
        const closed = this.campaigns.filter((c) => c.status === 'closed').sort((a, b) => b.opensAt.localeCompare(a.opensAt));
        return closed[0] ?? { id: null, name: '', status: 'draft', departments: [] };
      },
    },
    // The interview setup of the active campaign; a setup left from an older campaign does not count.
    activeSetup: {
      get() {
        return this.setup && this.setup.campaignId === this.campaign.id ? this.setup : null;
      },
    },
    positions: {
      get() {
        return this.campaign.departments.flatMap((d) => d.positions.map((p) => ({ ...p, department: d.name })));
      },
    },
    slots: {
      get() {
        return slotsOf(this.activeSetup);
      },
    },
  });
  return db;
}
