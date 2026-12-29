export type ZoneStat = { pct: number; timeMinutes: number };

export type TimeInRanges = Record<'veryLow' | 'low' | 'target' | 'high' | 'veryHigh', ZoneStat>;

export type GlucoseStats = {
  averageGlucose: number;
  gmi: number;
  glucoseVariability: number;
  daysOfData: number;
};

export type AGPSlot = {
  slot: number;
  label: string;
  // null when the slot has no readings; 0 would chart as a dangerous low
  p5: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p95: number | null;
};

export type AGP = { slots: AGPSlot[]; hourlyAverages: { label: string; avg: number | null }[] };

export type Correlation = { coefficient: number; strength: string; direction: string };

type DayTotal = { date: string; total: number };

/** What GET /api/analytics returns. */
export type AnalyticsResponse = {
  range: { from: string; to: string };
  bloodGlucose: { timestamp: string; value: number; context?: string; notes?: string | null }[];
  insulin: { timestamp: string; units: number; insulinType?: string; notes?: string | null }[];
  exercise: { timestamp: string; type?: string; duration: number; intensity?: string }[];
  sleep: { timestamp: string; hours: number; quality?: number | null }[];
  weight: { timestamp: string; value: number; unit?: string | null }[];
  hydration: { timestamp: string; amount: number }[];
  bloodPressure: {
    timestamp: string;
    systolic: number;
    diastolic: number;
    category: string;
    notes?: string | null;
  }[];
  dailyGlucoseSummary: { date: string; avg: number; min: number; max: number; count: number }[];
  dailyBloodPressureSummary: {
    date: string;
    systolicAvg: number;
    systolicMin: number;
    systolicMax: number;
    systolicCount: number;
    diastolicAvg: number;
    diastolicMin: number;
    diastolicMax: number;
    diastolicCount: number;
  }[];
  hydrationByDay: DayTotal[];
  carbsByDay: DayTotal[];
  insulinByDay: DayTotal[];
  totalCarbsInPeriod: number;
  insulinCarbPairs: {
    timestamp: string;
    units: number;
    carbs: number;
    insulinType?: string;
    foodDescription?: string;
  }[];
  insulinCarbCorrelation: Correlation | null;
  bpGlucoseCorrelation: Correlation | null;
  timeInRanges: TimeInRanges | null;
  glucoseStats: GlucoseStats | null;
  agp: AGP | null;
  insights: string[];
};

/** 200 → "3h 20min" */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
