/** @jest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { AnalyticsClient } from '../AnalyticsClient';

import { exportToPDF } from '@/lib/export';
import { svgToPng } from '@/lib/svg-to-png';
import { DEFAULT_PREFERENCES } from '@/lib/user-preferences';

const mockAddToast = jest.fn();
jest.mock('@/components/Navigation', () => ({ Navigation: () => null }));
jest.mock('@/components/ToastProvider', () => ({ useToast: () => ({ addToast: mockAddToast }) }));
jest.mock('@/lib/export', () => ({ exportToPDF: jest.fn() }));
jest.mock('@/lib/svg-to-png', () => ({ svgToPng: jest.fn() }));
// jsdom has no layout, so Recharts would draw nothing
jest.mock('recharts', () => ({
  ...jest.requireActual('recharts'),
  ResponsiveContainer: () => <svg />,
}));

const empty = { pct: 0, timeMinutes: 0 };
const analytics = {
  range: { from: '2026-01-01T00:00:00Z', to: '2026-01-02T00:00:00Z' },
  bloodGlucose: [{ timestamp: '2026-01-01T10:00:00Z', value: 120 }],
  insulin: [],
  exercise: [],
  sleep: [],
  weight: [],
  hydration: [],
  bloodPressure: [],
  dailyGlucoseSummary: [],
  dailyBloodPressureSummary: [],
  hydrationByDay: [],
  weightTrend: [],
  carbsByDay: [],
  insulinByDay: [],
  totalCarbsInPeriod: 0,
  insulinCarbPairs: [],
  insulinCarbCorrelation: null,
  bpGlucoseCorrelation: null,
  timeInRanges: { veryLow: empty, low: empty, target: empty, high: empty, veryHigh: empty },
  glucoseStats: { averageGlucose: 120, gmi: 6.2, glucoseVariability: 0, daysOfData: 1 },
  agp: {
    slots: [{ slot: 0, label: '12am', p5: 1, p25: 1, p50: 1, p75: 1, p95: 1 }],
    hourlyAverages: [{ label: '12am', avg: 120 }],
  },
  insights: [],
};

describe('AnalyticsClient PDF export', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => analytics });
  });

  const exportPdf = async () => {
    render(<AnalyticsClient userPreferences={DEFAULT_PREFERENCES} />);
    await screen.findByTestId('agp-chart');
    fireEvent.click(screen.getByRole('button', { name: 'PDF' }));
    await waitFor(() => expect(exportToPDF).toHaveBeenCalledTimes(1));
  };

  it('passes the chart image to the report', async () => {
    const chart = { dataUrl: 'data:image/png;base64,AAAA', aspectRatio: 2 };
    jest.mocked(svgToPng).mockResolvedValue(chart);

    await exportPdf();

    expect(exportToPDF).toHaveBeenCalledWith(expect.anything(), chart);
    expect(mockAddToast).not.toHaveBeenCalled();
  });

  it('still exports, and says so, when the chart cannot be drawn', async () => {
    jest.mocked(svgToPng).mockRejectedValue(new Error('no canvas'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await exportPdf();

    expect(exportToPDF).toHaveBeenCalledWith(expect.anything(), undefined);
    expect(mockAddToast).toHaveBeenCalledWith('PDF exported without the AGP chart', 'error');
  });
});
