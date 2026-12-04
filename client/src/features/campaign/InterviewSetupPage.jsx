import DataState from '../../components/DataState.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import InterviewSetupForm from './InterviewSetupForm.jsx';

/** C4. Four things are loaded (setup, rooms, interviewers, the campaign's positions) and shown as one. */
export default function InterviewSetupPage() {
  usePageTitle('Interview setup');
  const setup = useApi('/api/interview-setup');
  const rooms = useApi('/api/rooms');
  const people = useApi('/api/interviewers');
  const campaign = useApi('/api/campaigns/current');
  // 404 on the setup only means that nothing is saved yet: the form starts empty.
  const setupState =
    setup.status === 'error' && setup.error.status === 404 ? { ...setup, status: 'ready', data: null } : setup;
  const parts = [setupState, rooms, people, campaign];
  const failed = parts.find((s) => s.status === 'error');
  const status = failed ? 'error' : parts.some((s) => s.status === 'loading') ? 'loading' : 'ready';
  const state = {
    status,
    error: failed?.error ?? null,
    retry: () => parts.forEach((s) => s.status === 'error' && s.retry()),
    data:
      status === 'ready'
        ? {
            setup: setupState.data?.setup ?? null,
            rooms: rooms.data.items,
            interviewers: people.data.items,
            campaign: campaign.data.campaign,
          }
        : null,
  };
  return (
    <>
      <h1>Interview setup</h1>
      <DataState
        state={state}
        isEmpty={(d) => d.rooms.length === 0 || d.interviewers.length === 0}
        emptyText="There are no rooms or interviewers to set up yet."
      >
        {(d) => (
          <InterviewSetupForm
            setup={d.setup}
            rooms={d.rooms}
            interviewers={d.interviewers}
            positions={d.campaign.departments.flatMap((dep) => dep.positions)}
            closeDay={(d.campaign.closesAt ?? '').slice(0, 10)}
          />
        )}
      </DataState>
    </>
  );
}
