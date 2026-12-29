import { exportToPDF } from '../export';

const mockSave = jest.fn();
const mockText = jest.fn();
const mockSetFontSize = jest.fn();
const mockSetFont = jest.fn();
const mockSetFillColor = jest.fn();
const mockSetTextColor = jest.fn();
const mockRect = jest.fn();
const mockAddPage = jest.fn();
const mockAddImage = jest.fn();
const mockGetNumberOfPages = jest.fn(() => 1);
const mockSetPage = jest.fn();
const mockSplitTextToSize = jest.fn((text: string) => [text]);

const mockDoc = {
  save: mockSave,
  text: mockText,
  setFontSize: mockSetFontSize,
  setFont: mockSetFont,
  setFillColor: mockSetFillColor,
  setTextColor: mockSetTextColor,
  rect: mockRect,
  addPage: mockAddPage,
  addImage: mockAddImage,
  getNumberOfPages: mockGetNumberOfPages,
  setPage: mockSetPage,
  splitTextToSize: mockSplitTextToSize,
  internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
  lastAutoTable: { finalY: 50 },
};

const mockAutoTable = jest.fn();

jest.mock('jspdf', () => ({
  jsPDF: jest.fn(() => mockDoc),
}));

jest.mock('jspdf-autotable', () => ({
  __esModule: true,
  default: (...args: unknown[]) => {
    mockAutoTable(...args);
    mockDoc.lastAutoTable = { finalY: 50 };
  },
}));

jest.mock('@/lib/date-utils', () => ({
  formatDate: jest.fn((d: unknown) => String(d)),
  formatDateTime: jest.fn((d: unknown) => String(d)),
}));

const baseData = {
  range: { from: '2024-01-01T00:00:00Z', to: '2024-01-07T23:59:59Z' },
  bloodGlucose: [] as { timestamp: string; value: number; context?: string; notes?: string | null }[],
  insulin: [] as { timestamp: string; units: number; insulinType?: string; notes?: string | null }[],
  exercise: [] as { timestamp: string; type?: string; duration: number; intensity?: string }[],
  sleep: [] as { timestamp: string; hours: number; quality?: number | null }[],
  weight: [] as { timestamp: string; value: number; unit?: string | null }[],
  hydration: [] as { timestamp: string; amount: number }[],
  bloodPressure: [] as { timestamp: string; systolic: number; diastolic: number; category: string; notes?: string | null }[],
  dailyGlucoseSummary: [],
  dailyBloodPressureSummary: [],
  hydrationByDay: [],
  weightTrend: [],
  bpGlucoseCorrelation: null,
  timeInRanges: null,
  glucoseStats: null,
  insights: [],
};

function getAutoTableCallForHead(head: string[]): Record<string, unknown> | undefined {
  const calls = mockAutoTable.mock.calls as Array<[unknown, Record<string, unknown>]>;
  return calls.find(([, opts]) => {
    const h = opts.head as string[][];
    return Array.isArray(h) && Array.isArray(h[0]) && head.every((col) => h[0].includes(col));
  })?.[1];
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDoc.lastAutoTable = { finalY: 50 };
});

describe('exportToPDF — blood glucose table', () => {
  const glucoseTimestamp = '2024-01-01T10:00:00Z';

  it('includes a Notes column header', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, context: 'fasting' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    expect(call).toBeDefined();
  });

  it('renders the note text in the row when notes is present', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, context: 'fasting', notes: 'Felt dizzy' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('Felt dizzy');
  });

  it('renders "-" in the notes cell when notes is absent', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, context: 'fasting' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });

  it('renders "-" in the notes cell when notes is null', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, notes: null }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });

  it('renders "-" in the notes cell when notes is an empty string', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, notes: '' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });

  it('renders "-" in the notes cell when notes is a whitespace-only string', () => {
    exportToPDF({
      ...baseData,
      bloodGlucose: [{ timestamp: glucoseTimestamp, value: 120, notes: '   ' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Value', 'Context', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });
});

describe('exportToPDF — blood pressure table', () => {
  const bpTimestamp = '2024-01-01T10:00:00Z';

  it('includes a Notes column header', () => {
    exportToPDF({
      ...baseData,
      bloodPressure: [{ timestamp: bpTimestamp, systolic: 120, diastolic: 80, category: 'normal' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Reading', 'Category', 'Notes']);
    expect(call).toBeDefined();
  });

  it('renders the note text in the row when notes is present', () => {
    exportToPDF({
      ...baseData,
      bloodPressure: [{ timestamp: bpTimestamp, systolic: 120, diastolic: 80, category: 'normal', notes: 'After morning walk' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Reading', 'Category', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('After morning walk');
  });

  it('renders "-" in the notes cell when notes is absent', () => {
    exportToPDF({
      ...baseData,
      bloodPressure: [{ timestamp: bpTimestamp, systolic: 120, diastolic: 80, category: 'normal' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Reading', 'Category', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });

  it('renders "-" in the notes cell when notes is an empty string', () => {
    exportToPDF({
      ...baseData,
      bloodPressure: [{ timestamp: bpTimestamp, systolic: 120, diastolic: 80, category: 'normal', notes: '' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Reading', 'Category', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });
});

describe('exportToPDF — insulin table', () => {
  const insulinTimestamp = '2024-01-01T10:00:00Z';

  it('includes a Notes column header', () => {
    exportToPDF({
      ...baseData,
      insulin: [{ timestamp: insulinTimestamp, units: 10, insulinType: 'rapid-acting' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Units', 'Type', 'Notes']);
    expect(call).toBeDefined();
  });

  it('renders the note text in the row when notes is present', () => {
    exportToPDF({
      ...baseData,
      insulin: [{ timestamp: insulinTimestamp, units: 10, insulinType: 'rapid-acting', notes: 'Taken after lunch' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Units', 'Type', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('Taken after lunch');
  });

  it('renders "-" in the notes cell when notes is absent', () => {
    exportToPDF({
      ...baseData,
      insulin: [{ timestamp: insulinTimestamp, units: 10 }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Units', 'Type', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });

  it('renders "-" in the notes cell when notes is an empty string', () => {
    exportToPDF({
      ...baseData,
      insulin: [{ timestamp: insulinTimestamp, units: 10, notes: '' }],
    });

    const call = getAutoTableCallForHead(['Timestamp', 'Units', 'Type', 'Notes']);
    const body = call?.body as string[][];
    expect(body[0][3]).toBe('-');
  });
});

describe('exportToPDF — AGP page', () => {
  const zone = { pct: 20, timeMinutes: 288 };
  const glucoseData = {
    ...baseData,
    bloodGlucose: [{ timestamp: '2024-01-01T10:00:00Z', value: 120 }],
    timeInRanges: { veryLow: zone, low: zone, target: zone, high: zone, veryHigh: zone },
    glucoseStats: { averageGlucose: 120, gmi: 6.2, glucoseVariability: 20, daysOfData: 1 },
    agp: {
      hourlyAverages: [
        { label: '12am', avg: 110 },
        { label: '2am', avg: null },
      ],
    },
  };
  const chart = { dataUrl: 'data:image/png;base64,AAAA', aspectRatio: 2 };
  const drawnText = () => mockText.mock.calls.map(([text]) => text);

  it('keeps the chart proportions', () => {
    exportToPDF(glucoseData, chart);

    // Page width 210 minus two margins of 14
    const [dataUrl, , , , width, height] = mockAddImage.mock.calls[0];
    expect(dataUrl).toBe(chart.dataUrl);
    expect(width).toBe(182);
    expect(height).toBe(91);
  });

  it('lists the averages, with a dash where there are no readings', () => {
    exportToPDF(glucoseData, chart);

    expect(getAutoTableCallForHead(['12am', '2am'])?.body).toEqual([['110', '—']]);
  });

  it('explains the chart in a legend', () => {
    exportToPDF(glucoseData, chart);

    expect(drawnText()).toEqual(
      expect.arrayContaining([
        'Median (50%)',
        '25th–75th percentile',
        '5th–95th percentile',
        'Target range',
      ]),
    );
  });

  it('saves the rest of the report when there is no chart', () => {
    exportToPDF(glucoseData);

    expect(drawnText()).not.toContain('AMBULATORY GLUCOSE PROFILE (AGP)');
    expect(mockSave).toHaveBeenCalledTimes(1);
  });
});

describe('exportToPDF — layout', () => {
  const timestamp = '2024-01-01T10:00:00Z';
  const correlation = { coefficient: 0.8, strength: 'strong', direction: 'positive' };
  const everything = {
    ...baseData,
    bloodGlucose: [{ timestamp, value: 120 }],
    bloodPressure: [{ timestamp, systolic: 120, diastolic: 80, category: 'normal' }],
    bpGlucoseCorrelation: correlation,
    insulin: [{ timestamp, units: 10 }],
    insights: ['Keep going'],
  };

  it('draws the sections in order', () => {
    exportToPDF(everything);

    const titles = [
      'Dia Balance - Analytics Report',
      'Summary Statistics',
      'Blood Glucose Readings',
      'Blood Pressure Readings',
      'Blood Pressure & Glucose Correlation',
      'Insulin Doses',
      'Insights',
    ];
    const drawn = mockText.mock.calls.map(([text]) => text).filter((t) => titles.includes(t));
    expect(drawn).toEqual(titles);
    expect(mockAddPage).not.toHaveBeenCalled();
  });

  it('starts a section on a new page when the current one is nearly full', () => {
    mockAutoTable.mockImplementation(() => {
      // Runs before the mock resets finalY, so replace the table with a getter that stays put
      Object.defineProperty(mockDoc, 'lastAutoTable', {
        configurable: true,
        get: () => ({ finalY: 280 }),
        set: () => {},
      });
    });
    exportToPDF(everything);
    Object.defineProperty(mockDoc, 'lastAutoTable', {
      configurable: true,
      writable: true,
      value: { finalY: 50 },
    });
    mockAutoTable.mockReset();

    // Glucose, blood pressure, correlation, insulin and insights. The correlation leaves room.
    expect(mockAddPage).toHaveBeenCalledTimes(4);
  });
});
