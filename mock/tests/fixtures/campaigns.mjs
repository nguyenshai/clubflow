// Builders for campaign and interview-setup requests, shared by the campaigns and interview-setup route tests.

/** The draft of docs/api/02-campaigns.md, complete enough to publish. */
export const draft2027 = {
  name: 'SAB Recruitment 2027',
  club: 'Student Activities Board (SAB)',
  description: 'A second campaign used to show the draft flow.',
  instructions: 'Attach your CV as a PDF and write a short motivation statement.',
  opensAt: '2027-01-11T00:00:00+07:00',
  closesAt: '2027-02-05T23:59:00+07:00',
  departments: [{ name: 'Media & Communications', positions: [{ title: 'Content', quota: 3, description: 'Write posts and press copy.', requirements: 'Strong copywriting skills.' }] }],
};

/** A stored campaign as a PUT body (the body replaces the stored campaign). */
export const campaignBody = (c) => ({
  name: c.name,
  club: c.club,
  description: c.description,
  instructions: c.instructions,
  opensAt: c.opensAt,
  closesAt: c.closesAt,
  departments: c.departments.map((d) => ({ id: d.id, name: d.name, positions: d.positions.map((p) => ({ ...p })) })),
});

/** A stored setup as a PUT body, with `change` on top. */
export const setupBody = (s, change = {}) => ({
  interviewDate: s.interviewDate,
  windowStart: s.windowStart,
  windowEnd: s.windowEnd,
  slotDuration: s.slotDuration,
  roomIds: [...s.roomIds],
  interviewers: s.interviewers.map((i) => ({ userId: i.userId, positionIds: [...i.positionIds], availability: i.availability.map((a) => ({ ...a })) })),
  ...change,
});
