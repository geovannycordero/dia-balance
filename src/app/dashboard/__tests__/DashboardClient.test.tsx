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

/** The control under a label, whether or not the label is linked to it. */
const control = (label: string) => {
  const matches = [...form().querySelectorAll('label, label > span')].filter(
    (el) => el.textContent?.trim() === label,
  );
  // Exercise has its own "Type" after the one that selects the kind of entry
  const parent = matches.at(-1)!.parentElement!;
  return parent.querySelector<HTMLInputElement>('input, select, textarea')!;
};

type Case = {
  type: ActionType;
  inputs: Record<string, string>;
  fields: Partial<Action>;
  title: string;
  details: string;
};

const cases: Case[] = [
  {
    type: ActionType.BLOOD_GLUCOSE,
    inputs: { 'Reading (mg/dL)': '120', Context: 'fasting' },
    fields: { bloodGlucose: 120, glucoseContext: 'fasting' },
    title: 'Glucose 120 mg/dL',
    details: 'Context: fasting',
  },
  {
    type: ActionType.INSULIN,
    inputs: { 'Insulin type': 'NPH', Units: '6' },
    fields: { insulinType: 'NPH', insulinUnits: 6 },
    title: 'Insulin 6 units',
    details: 'NPH 6',
  },
  {
    type: ActionType.MEDICATION,
    inputs: { Medication: 'Metformin', Dose: '500mg' },
    fields: { medicationName: 'Metformin', medicationDose: '500mg' },
    title: 'Metformin',
    details: 'Metformin 500mg',
  },
  {
    type: ActionType.FOOD,
    inputs: { Description: 'Rice', 'Approx. Carbs': '4.5' },
    fields: { foodDescription: 'Rice', foodCarbs: 4.5 },
    title: 'Rice — 4.5 carbs',
    details: 'Rice',
  },
  {
    type: ActionType.EXERCISE,
    inputs: { Type: 'swimming', Minutes: '30', 'Intensity (1-5)': '4' },
    fields: { exerciseType: 'swimming', exerciseDuration: 30, exerciseIntensity: '4' },
    title: 'swimming',
    details: 'swimming · 30 min',
  },
  {
    type: ActionType.SLEEP,
    inputs: { 'Hours slept': '7', 'Quality (1-5)': '4' },
    fields: { sleepHours: 7, sleepQuality: 4 },
    title: 'Sleep 7 h',
    details: 'Quality 4/5',
  },
  {
    type: ActionType.SYMPTOMS,
    inputs: { Description: 'Headache', 'Severity (1-10)': '3' },
    fields: { symptomDesc: 'Headache', symptomSeverity: 3 },
    title: 'Symptoms',
    details: 'Headache (3/10)',
  },
  {
    type: ActionType.WEIGHT,
    inputs: { Weight: '80', Unit: 'lb' },
    fields: { weightValue: 80, weightUnit: 'lb' },
    title: 'Weight 80',
    details: '80 lb',
  },
  {
    type: ActionType.HYDRATION,
    inputs: { 'Amount (preferred units)': '500' },
    fields: { hydrationAmount: 500 },
    title: 'Hydration 500',
    details: '500 (preferred units)',
  },
  {
    type: ActionType.BLOOD_PRESSURE,
    inputs: { 'Systolic (mm Hg)': '150', 'Diastolic (mm Hg)': '95' },
    fields: { bloodPressureSystolic: 150, bloodPressureDiastolic: 95 },
    title: 'BP 150/95 mm Hg',
    details: 'Hypertension Stage 2',
  },
];

const listed = () => [...document.querySelectorAll('li p')].map((p) => p.textContent);

describe.each(cases)('$type', ({ type, inputs, fields, title, details }) => {
  const body = { type, notes: null, timestamp: expect.any(String), ...fields };

  it('sends what was entered', async () => {
    render(dashboard([]));
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    fireEvent.change(form().querySelector('select')!, { target: { value: type } });
    for (const [label, value] of Object.entries(inputs)) {
      fireEvent.change(control(label), { target: { value } });
    }
    await submit();

    expect(requests()).toEqual([{ url: '/api/actions', method: 'POST', body }]);
  });

  it('fills the form when editing, and sends the same values back', async () => {
    render(dashboard([makeAction({ type, ...fields })]));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    for (const [label, value] of Object.entries(inputs)) {
      expect(control(label).value).toBe(value);
    }
    await submit();

    expect(requests()).toEqual([{ url: '/api/actions/action-1', method: 'PATCH', body }]);
  });

  it('describes the entry in the list', () => {
    render(dashboard([makeAction({ type, ...fields })]));

    expect(listed().slice(0, 2)).toEqual([title, details]);
  });
});

it('uses the default insulin type and weight unit when they are not changed', async () => {
  render(dashboard([]));
  fireEvent.click(screen.getByRole('button', { name: '+' }));
  fireEvent.change(form().querySelector('select')!, { target: { value: ActionType.INSULIN } });
  expect(control('Insulin type').value).toBe('Rapid');
  fireEvent.change(form().querySelector('select')!, { target: { value: ActionType.WEIGHT } });
  expect(control('Unit').value).toBe('kg');
  await submit();

  expect(requests()[0].body.weightUnit).toBe('kg');
});

it.each([
  [110, 70, 'Normal'],
  [125, 70, 'Elevated'],
  [135, 70, 'Hypertension Stage 1'],
  [150, 70, 'Hypertension Stage 2'],
  [190, 70, 'Hypertensive Crisis'],
])('labels a blood pressure of %i/%i as %s', (systolic, diastolic, label) => {
  render(
    dashboard([
      makeAction({
        type: ActionType.BLOOD_PRESSURE,
        bloodPressureSystolic: systolic,
        bloodPressureDiastolic: diastolic,
      }),
    ]),
  );

  expect(listed()[1]).toBe(label);
});

it('keeps the form open and shows the reason when saving fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockFetch.mockResolvedValue({ ok: false, json: async () => ({ error: 'Invalid payload' }) });
  render(dashboard([glucose]));
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  await submit();

  expect(form()).toHaveTextContent('Invalid payload');
});

describe('deleting', () => {
  const clickDelete = () =>
    act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Delete' })));

  it('does nothing when the confirmation is cancelled', async () => {
    window.confirm = jest.fn(() => false);
    render(dashboard([glucose]));
    await clickDelete();

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(listed()).not.toEqual([]);
  });

  it('removes the entry when confirmed', async () => {
    window.confirm = jest.fn(() => true);
    render(dashboard([glucose]));
    await clickDelete();

    expect(requests()).toEqual([expect.objectContaining({ url: '/api/actions/action-1' })]);
    expect(listed()).toEqual(expect.not.arrayContaining(['Glucose 120 mg/dL']));
  });

  it('puts the entry back when the request fails', async () => {
    window.confirm = jest.fn(() => true);
    mockFetch.mockResolvedValue({ ok: false });
    render(dashboard([glucose]));
    await clickDelete();

    expect(listed()).toContain('Glucose 120 mg/dL');
    expect(mockAddToast).toHaveBeenCalledWith('Failed to delete action', 'error');
  });
});

it('gives every field an accessible name', () => {
  render(dashboard([]));
  fireEvent.click(screen.getByRole('button', { name: '+' }));

  expect(screen.getByLabelText('Reading (mg/dL)')).toBeVisible();
  expect(screen.getByLabelText('Notes (optional)')).toBeVisible();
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
