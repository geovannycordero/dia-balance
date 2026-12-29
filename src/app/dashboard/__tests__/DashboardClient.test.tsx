/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { DashboardClient } from '../DashboardClient';

import type { Action } from '@prisma/client';

import { ACTION_TYPE_VALUES, ActionType } from '@/app/constants/action-types';
import { DEFAULT_PREFERENCES } from '@/lib/user-preferences';

const PENDING_KEY = 'dia-balance-pending-actions';

const mockAddToast = jest.fn();
let mockIsOnline = true;
jest.mock('@/components/Navigation', () => ({ Navigation: () => null }));
jest.mock('@/components/ToastProvider', () => ({ useToast: () => ({ addToast: mockAddToast }) }));
jest.mock('@/lib/use-online-status', () => ({ useOnlineStatus: () => mockIsOnline }));

const mockFetch = jest.fn();

const makeAction = (fields: Partial<Action>) =>
  ({ id: 'action-1', timestamp: new Date(), notes: null, ...fields }) as Action;

const glucose = makeAction({
  type: ActionType.BLOOD_GLUCOSE,
  bloodGlucose: 120,
  glucoseContext: 'fasting',
  notes: 'Felt dizzy',
});

const dashboard = (actions: Action[]) => (
  <DashboardClient
    initialActions={actions}
    userName="Ana"
    userPreferences={{ ...DEFAULT_PREFERENCES, enabledActionTypes: [...ACTION_TYPE_VALUES] }}
  />
);

const form = () => screen.getByRole('button', { name: /^(Save|Update) action$/ }).closest('form')!;
const notesInput = () => form().querySelector('textarea')!;
const submit = () => act(async () => void fireEvent.submit(form()));

const requests = () =>
  mockFetch.mock.calls
    .filter(([, init]) => init?.method)
    .map(([url, init]) => ({
      url,
      method: init.method,
      body: init.body && JSON.parse(init.body),
    }));

const queue = () => JSON.parse(localStorage.getItem(PENDING_KEY) ?? '[]');

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  mockIsOnline = true;
  global.fetch = mockFetch.mockResolvedValue({ ok: true, status: 200, json: async () => glucose });
});

describe('editing notes', () => {
  it('sends null when the notes are emptied, so they are cleared', async () => {
    render(dashboard([glucose]));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(notesInput(), { target: { value: '' } });
    await submit();

    expect(requests()[0].body).toHaveProperty('notes', null);
  });
});

describe('offline entries', () => {
  const sync = async (json: unknown) => {
    localStorage.setItem(PENDING_KEY, JSON.stringify(json));
    // The refresh after a sync expects a list
    mockFetch.mockImplementation(async (_url, init) => ({
      ok: true,
      status: 200,
      json: async () => (init?.method ? glucose : [glucose]),
    }));
    render(dashboard([glucose]));
    await waitFor(() => expect(mockAddToast).toHaveBeenCalled());
  };

  const queued = { type: 'WEIGHT', weightValue: 80, queuedAt: '2026-01-01T00:00:00.000Z' };

  it('queues an edit with the ID of the entry it changes', async () => {
    mockIsOnline = false;
    render(dashboard([glucose]));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await submit();

    expect(mockFetch).not.toHaveBeenCalled();
    expect(queue()).toEqual([expect.objectContaining({ actionId: 'action-1', bloodGlucose: 120 })]);
  });

  it('queues a new entry without an ID', async () => {
    mockIsOnline = false;
    render(dashboard([]));
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    await submit();

    expect(queue()).toHaveLength(1);
    expect(queue()[0]).not.toHaveProperty('actionId');
  });

  it('syncs an edit as an update', async () => {
    await sync([{ ...queued, actionId: 'action-1' }]);

    expect(requests()).toEqual([
      expect.objectContaining({ url: '/api/actions/action-1', method: 'PATCH' }),
    ]);
    expect(queue()).toEqual([]);
  });

  it('syncs a new entry, including one queued before edits were supported, as a creation', async () => {
    await sync([queued]);

    expect(requests()).toEqual([
      expect.objectContaining({ url: '/api/actions', method: 'POST' }),
    ]);
    expect(queue()).toEqual([]);
  });

  it('drops an edit whose entry no longer exists instead of retrying forever', async () => {
    localStorage.setItem(PENDING_KEY, JSON.stringify([{ ...queued, actionId: 'gone' }]));
    mockFetch.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
    render(dashboard([]));

    await waitFor(() =>
      expect(mockAddToast).toHaveBeenCalledWith(
        'An entry you edited offline no longer exists',
        'error',
      ),
    );
    await waitFor(() => expect(queue()).toEqual([]));
  });

  it('keeps an entry that failed to sync', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(PENDING_KEY, JSON.stringify([queued]));
    mockFetch.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    render(dashboard([]));

    await waitFor(() => expect(mockAddToast).toHaveBeenCalledWith(expect.any(String), 'error'));
    expect(queue()).toEqual([queued]);
  });
});
