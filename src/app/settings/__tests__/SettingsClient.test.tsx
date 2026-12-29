/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from '@testing-library/react';

import { SettingsClient } from '../SettingsClient';

import { DEFAULT_PREFERENCES, EnabledAnalyticsSchema } from '@/lib/user-preferences';

jest.mock('next-auth/react', () => ({ signOut: jest.fn() }));
jest.mock('@/components/Navigation', () => ({ Navigation: () => null }));
jest.mock('@/components/ToastProvider', () => ({ useToast: () => ({ addToast: jest.fn() }) }));

const mockFetch = jest.fn();

beforeEach(() => {
  global.fetch = mockFetch.mockReset().mockResolvedValue({ ok: true });
  render(
    <SettingsClient
      initialName="Ana"
      initialEmail="ana@example.com"
      initialPreferences={DEFAULT_PREFERENCES}
    />,
  );
});

it('has a toggle for every chart preference', () => {
  const section = screen.getByRole('heading', { name: 'Analytics Sections' }).closest('section')!;

  expect(section.querySelectorAll('input[type=checkbox]')).toHaveLength(
    Object.keys(EnabledAnalyticsSchema.shape).length,
  );
  expect(screen.getByLabelText('Glucose Overview')).toBeChecked();
  expect(screen.getByLabelText('Glucose Patterns')).toBeChecked();
  expect(screen.queryByLabelText('Blood Glucose Trend')).toBeNull();
});

it('saves a chart that was turned off', async () => {
  fireEvent.click(screen.getByLabelText('Ambulatory Glucose Profile (AGP)'));
  await act(async () => void fireEvent.click(screen.getByText('Save Settings')));

  const { preferences } = JSON.parse(mockFetch.mock.calls[0][1].body);
  expect(preferences.enabledAnalytics).toMatchObject({ agpChart: false, glucoseOverview: true });
});
