// Where each role lands after signing in, and the links of its navigation.
export const HOME = { executive: '/executive', applicant: '/my/applications', interviewer: '/interviews' };
export const homeFor = (role) => HOME[role] ?? '/';

export const ROLE_LABEL = { executive: 'Executive', applicant: 'Applicant', interviewer: 'Interviewer' };

export const NAV = {
  executive: [
    { to: '/executive/campaigns', label: 'Manage campaigns' },
    { to: '/executive/interview-setup', label: 'Interview setup' },
    { to: '/review', label: 'Applications' },
    { to: '/executive/schedule', label: 'Scheduling' },
    { to: '/executive/results', label: 'Results' },
  ],
  applicant: [
    { to: '/my/applications', label: 'My applications' },
    { to: '/notifications', label: 'Notifications' },
  ],
  interviewer: [{ to: '/interviews', label: 'My interviews' }],
};
