'use client';

import html2canvas from 'html2canvas';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
  ComposedChart,
  Area,
  ReferenceLine,
  Scatter,
  ZAxis,
} from 'recharts';

import type { UserPreferences } from '@/lib/user-preferences';

import { ActionType } from '@/app/constants/action-types';
import { RangePreset } from '@/app/constants/range-presets';
import { Navigation } from '@/components/Navigation';
import { describeCorrelation } from '@/lib/correlation';
import {
  formatDate,
  formatDateTime,
  localDateToUTCISO,
  localDateToUTCISOEndOfDay,
} from '@/lib/date-utils';
import { exportToPDF } from '@/lib/export';

type ZoneStat = { pct: number; timeMinutes: number };

type AGPSlot = {
  slot: number;
  label: string;
  p5: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p95: number | null;
};

type AnalyticsResponse = {
  range: {
    from: string;
    to: string;
  };
  bloodGlucose: { timestamp: string; value: number; context?: string }[];
  insulin: { timestamp: string; units: number; insulinType?: string }[];
  exercise: { timestamp: string; type?: string; duration: number; intensity?: string }[];
  sleep: { timestamp: string; hours: number; quality?: number | null }[];
  weight: { timestamp: string; value: number; unit?: string | null }[];
  hydration: { timestamp: string; amount: number }[];
  bloodPressure: {
    timestamp: string;
    systolic: number;
    diastolic: number;
    category: string;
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
  hydrationByDay: { date: string; total: number }[];
  weightTrend: { timestamp: string; value: number; unit?: string | null }[];
  food: { timestamp: string; carbs: number; description?: string; notes?: string }[];
  carbsByDay: { date: string; total: number }[];
  insulinByDay: { date: string; total: number }[];
  totalCarbsInPeriod: number;
  insulinCarbPairs: {
    timestamp: string;
    units: number;
    carbs: number;
    insulinType?: string;
    foodDescription?: string;
  }[];
  insulinCarbCorrelation: { coefficient: number; strength: string; direction: string } | null;
  bpGlucoseCorrelation: { coefficient: number; strength: string; direction: string } | null;
  timeInRanges: {
    veryLow: ZoneStat;
    low: ZoneStat;
    target: ZoneStat;
    high: ZoneStat;
    veryHigh: ZoneStat;
  } | null;
  glucoseStats: {
    averageGlucose: number;
    gmi: number;
    glucoseVariability: number;
    daysOfData: number;
  } | null;
  agp: { slots: AGPSlot[]; hourlyAverages: { label: string; avg: number | null }[] } | null;
  insights: string[];
};

type AnalyticsClientProps = {
  userPreferences: UserPreferences;
};

function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function getZoneColor(value: number): string {
  if (value > 250) return '#f97316';
  if (value > 180) return '#eab308';
  if (value >= 70) return '#22c55e';
  if (value >= 54) return '#fca5a5';
  return '#ef4444';
}

export function AnalyticsClient({ userPreferences }: AnalyticsClientProps) {
  const [preset, setPreset] = useState<RangePreset>(RangePreset.TODAY);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const agpRef = useRef<HTMLDivElement>(null);

  const dateRange = useMemo(() => {
    if (from && to) {
      return {
        from: localDateToUTCISO(from),
        to: localDateToUTCISOEndOfDay(to),
      };
    }

    const today = new Date();
    const todayStr = formatLocalDate(today);

    if (preset === RangePreset.TODAY) {
      return {
        from: localDateToUTCISO(todayStr),
        to: localDateToUTCISOEndOfDay(todayStr),
      };
    }

    if (preset === RangePreset.YESTERDAY) {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = formatLocalDate(yesterday);
      return {
        from: localDateToUTCISO(yesterdayStr),
        to: localDateToUTCISOEndOfDay(yesterdayStr),
      };
    }

    const daysAgo =
      preset === RangePreset.LAST_7_DAYS ? 7 : preset === RangePreset.LAST_14_DAYS ? 14 : 30;
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - daysAgo);
    const startDateStr = formatLocalDate(startDate);
    return {
      from: localDateToUTCISO(startDateStr),
      to: localDateToUTCISOEndOfDay(todayStr),
    };
  }, [preset, from, to]);

  function formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Loading is derived from which range last finished, so the effect only sets state in async callbacks
  const rangeKey = `${dateRange.from}|${dateRange.to}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const isLoading = loadedKey !== rangeKey;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      from: dateRange.from,
      to: dateRange.to,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    fetch(`/api/analytics?${params.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Failed to load analytics');
        }
        return (await res.json()) as AnalyticsResponse;
      })
      .then((json) => {
        if (cancelled) return;
        setError(null);
        setData({ ...json, range: { from: json.range.from, to: json.range.to } });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setError(err instanceof Error ? err.message : 'Failed to load analytics');
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(rangeKey);
      });

    return () => {
      cancelled = true;
    };
  }, [dateRange.from, dateRange.to, rangeKey]);

  const csvBlob = useMemo(() => {
    if (!data) return null;

    const rows: string[] = [];
    rows.push(
      'type,timestamp,bloodGlucose,insulinUnits,insulinType,exerciseType,exerciseDuration,exerciseIntensity,sleepHours,sleepQuality,weightValue,weightUnit,hydrationAmount,bloodPressureSystolic,bloodPressureDiastolic',
    );

    data.bloodGlucose.forEach((r) => {
      rows.push(
        [
          ActionType.BLOOD_GLUCOSE,
          r.timestamp,
          r.value,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ].join(','),
      );
    });
    data.insulin.forEach((r) => {
      rows.push(
        [
          ActionType.INSULIN,
          r.timestamp,
          '',
          r.units,
          r.insulinType ?? '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ].join(','),
      );
    });
    data.exercise.forEach((r) => {
      rows.push(
        [
          ActionType.EXERCISE,
          r.timestamp,
          '',
          '',
          '',
          r.type ?? '',
          r.duration,
          r.intensity ?? '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ].join(','),
      );
    });
    data.sleep.forEach((r) => {
      rows.push(
        [
          ActionType.SLEEP,
          r.timestamp,
          '',
          '',
          '',
          '',
          '',
          '',
          r.hours,
          r.quality ?? '',
          '',
          '',
          '',
          '',
          '',
        ].join(','),
      );
    });
    data.weightTrend.forEach((r) => {
      rows.push(
        [
          ActionType.WEIGHT,
          r.timestamp,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          r.value,
          r.unit ?? '',
          '',
          '',
          '',
        ].join(','),
      );
    });
    data.hydration.forEach((r) => {
      rows.push(
        [
          ActionType.HYDRATION,
          r.timestamp,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          r.amount,
          '',
          '',
        ].join(','),
      );
    });
    data.bloodPressure.forEach((r) => {
      rows.push(
        [
          ActionType.BLOOD_PRESSURE,
          r.timestamp,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          r.systolic,
          r.diastolic,
        ].join(','),
      );
    });

    return new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  }, [data]);

  const handleDownloadCsv = () => {
    if (!csvBlob) return;
    const url = URL.createObjectURL(csvBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dia-balance-analytics.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = async () => {
    if (!data) return;
    let agpImage: string | undefined;
    if (agpRef.current) {
      try {
        const canvas = await html2canvas(agpRef.current, { scale: 2, useCORS: true });
        agpImage = canvas.toDataURL('image/png');
      } catch {
        // proceed without chart image
      }
    }
    exportToPDF(data, agpImage);
  };

  const presetLabel = useMemo(() => {
    if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      return `${formatDate(fromDate)} to ${formatDate(toDate)}`;
    }
    switch (preset) {
      case RangePreset.TODAY:
        return 'Today';
      case RangePreset.YESTERDAY:
        return 'Yesterday';
      case RangePreset.LAST_7_DAYS:
        return 'Last 7 days';
      case RangePreset.LAST_14_DAYS:
        return 'Last 14 days';
      case RangePreset.LAST_30_DAYS:
        return 'Last 30 days';
      default:
        return '';
    }
  }, [preset, from, to]);

  const insulinCarbScatterData = useMemo(
    () => (data ? buildInsulinCarbScatterData(data.insulinCarbPairs) : []),
    [data],
  );
  const carbsInsulinByDayData = useMemo(
    () =>
      data
        ? buildCarbsInsulinSmallMultiplesData(data.carbsByDay, data.insulinByDay).map((d) => ({
            ...d,
            date: formatDate(d.date),
          }))
        : [],
    [data],
  );

  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-white px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
        <div className="mx-auto flex max-w-5xl flex-col gap-6">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-600 dark:text-sky-400">
                Dia Balance
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                Analytics & insights
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Trends and relationships across glucose, insulin, activity, sleep, weight,
                hydration, and blood pressure.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-700 dark:text-slate-300">Range:</label>
                <select
                  className="rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none ring-sky-500/60 focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  value={preset}
                  onChange={(e) => {
                    setPreset(e.target.value as RangePreset);
                    setFrom(null);
                    setTo(null);
                  }}
                >
                  <option value={RangePreset.TODAY}>Today</option>
                  <option value={RangePreset.YESTERDAY}>Yesterday</option>
                  <option value={RangePreset.LAST_7_DAYS}>Last 7 days</option>
                  <option value={RangePreset.LAST_14_DAYS}>Last 14 days</option>
                  <option value={RangePreset.LAST_30_DAYS}>Last 30 days</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-500">or custom:</span>
                <input
                  type="date"
                  className="rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none ring-sky-500/60 focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  value={from ?? ''}
                  onChange={(e) => setFrom(e.target.value || null)}
                />
                <span className="text-xs text-slate-600 dark:text-slate-500">to</span>
                <input
                  type="date"
                  className="rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none ring-sky-500/60 focus:ring-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  value={to ?? ''}
                  onChange={(e) => setTo(e.target.value || null)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={!csvBlob}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  disabled={!data}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  PDF
                </button>
              </div>
            </div>
          </header>

          {isLoading && (
            <div className="space-y-4">
              <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Loading analytics for {presetLabel}…
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="mb-2 h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-[220px] animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          {data && (
            <div className="flex flex-col gap-6">
              {/* ── Glucose Overview: Time in Ranges + Stats ── */}
              {userPreferences.enabledAnalytics.glucoseOverview &&
                data.timeInRanges &&
                data.glucoseStats &&
                data.bloodGlucose.length > 0 && (
                  <section className="grid gap-4 md:grid-cols-2">
                    {/* Time in Ranges card */}
                    <AnalyticsCard title="Time in Ranges">
                      <TimeInRangesChart tir={data.timeInRanges} />
                    </AnalyticsCard>

                    {/* Glucose Statistics card */}
                    <AnalyticsCard title="Glucose Statistics">
                      <GlucoseStatsPanel stats={data.glucoseStats} />
                    </AnalyticsCard>
                  </section>
                )}

              {/* ── Ambulatory Glucose Profile (AGP) ── */}
              {userPreferences.enabledAnalytics.agpChart &&
                data.agp &&
                data.agp.slots.some((s) => s.p50 !== null) && (
                  <AnalyticsCard title="Ambulatory Glucose Profile (AGP)">
                    <p className="mb-2 text-xs italic text-slate-500 dark:text-slate-400">
                      Summary of glucose values from the report period — median (50%) and
                      percentiles shown as if occurring in a single day.
                    </p>
                    <div ref={agpRef} data-testid="agp-chart">
                      <AGPChart agp={data.agp} />
                    </div>
                  </AnalyticsCard>
                )}

              {/* ── Glucose Patterns scatter ── */}
              {userPreferences.enabledAnalytics.glucosePatterns && data.bloodGlucose.length > 0 && (
                <AnalyticsCard title="Glucose Patterns">
                  <GlucosePatternsChart readings={data.bloodGlucose} />
                </AnalyticsCard>
              )}

              {/* ── Daily Glucose Summary ── */}
              {userPreferences.enabledAnalytics.dailyGlucoseSummary && (
                <AnalyticsCard title="Daily glucose summary">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart
                      data={data.dailyGlucoseSummary.map((d) => ({
                        date: formatDate(d.date),
                        avg: d.avg,
                        min: d.min,
                        max: d.max,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="min"
                        stroke="#22c55e"
                        strokeWidth={1.5}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="avg"
                        stroke="#38bdf8"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="max"
                        stroke="#f97316"
                        strokeWidth={1.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </AnalyticsCard>
              )}

              {/* ── Insulin & Hydration ── */}
              {(userPreferences.enabledAnalytics.insulinVsGlucose ||
                userPreferences.enabledAnalytics.exerciseHydration) && (
                <section
                  className={`grid gap-4 ${
                    userPreferences.enabledAnalytics.insulinVsGlucose &&
                    userPreferences.enabledAnalytics.exerciseHydration
                      ? 'md:grid-cols-2'
                      : 'md:grid-cols-1'
                  }`}
                >
                  {userPreferences.enabledAnalytics.insulinVsGlucose && (
                    <AnalyticsCard title="Insulin vs glucose">
                      <ResponsiveContainer
                        width="100%"
                        height={220}
                        data-testid="insulin-vs-glucose"
                      >
                        <LineChart
                          data={mergeSeriesForDualAxis(
                            data.insulin.map((p) => ({
                              time: new Date(p.timestamp).toISOString(),
                              insulinUnits: p.units,
                            })),
                            data.bloodGlucose.map((p) => ({
                              time: new Date(p.timestamp).toISOString(),
                              glucose: p.value,
                            })),
                          )}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 10 }}
                            interval="preserveStartEnd"
                          />
                          <YAxis
                            yAxisId="left"
                            tick={{ fontSize: 10 }}
                            label={{ value: 'mg/dL', angle: -90, position: 'insideLeft' }}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            tick={{ fontSize: 10 }}
                            label={{ value: 'Units', angle: 90, position: 'insideRight' }}
                          />
                          <Tooltip />
                          <Legend />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="glucose"
                            name="Glucose (mg/dL)"
                            stroke="#38bdf8"
                            strokeWidth={2}
                            // Doses add points without a glucose value; don't let them break the line
                            connectNulls
                            dot={{ r: 2, fill: '#38bdf8' }}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="insulinUnits"
                            name="Insulin (units)"
                            stroke="#a855f7"
                            // Doses are separate events, so draw dots with no line between them
                            strokeWidth={0}
                            dot={{ r: 3, fill: '#a855f7' }}
                            legendType="circle"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </AnalyticsCard>
                  )}

                  {userPreferences.enabledAnalytics.exerciseHydration && (
                    <AnalyticsCard title="Exercise impact & hydration">
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                          data={data.hydrationByDay.map((d) => ({
                            date: formatDate(d.date),
                            hydration: d.total,
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Bar
                            dataKey="hydration"
                            name="Hydration (total)"
                            fill="#22c55e"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </AnalyticsCard>
                  )}
                </section>
              )}

              {/* ── Insulin vs Carbs ── */}
              {userPreferences.enabledAnalytics.insulinVsCarbs && (
                <section className="grid gap-4 md:grid-cols-2" data-testid="insulin-vs-carbs">
                  <AnalyticsCard title="Insulin vs carbs">
                    <p className="mb-2 text-xs text-slate-600 dark:text-slate-400">
                      Total carbs in this period: {data.totalCarbsInPeriod}
                    </p>
                    <ResponsiveContainer width="100%" height={200}>
                      <ComposedChart data={insulinCarbScatterData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis
                          type="number"
                          dataKey="carbs"
                          name="Carbs"
                          tick={{ fontSize: 10 }}
                          label={{ value: 'Carbs', position: 'insideBottom', offset: -2 }}
                        />
                        <YAxis
                          type="number"
                          dataKey="units"
                          name="Insulin"
                          tick={{ fontSize: 10 }}
                          label={{ value: 'Units', angle: -90, position: 'insideLeft' }}
                        />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Scatter data={insulinCarbScatterData} fill="#38bdf8" />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </AnalyticsCard>

                  <AnalyticsCard title="Carbs & insulin over time">
                    <div className="flex flex-col gap-2">
                      <ResponsiveContainer width="100%" height={100}>
                        <BarChart data={carbsInsulinByDayData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" tick={{ fontSize: 9 }} hide />
                          <YAxis tick={{ fontSize: 10 }} width={30} />
                          <Tooltip />
                          <Bar dataKey="carbs" name="Carbs" fill="#22c55e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                      <ResponsiveContainer width="100%" height={100}>
                        <BarChart data={carbsInsulinByDayData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                          <YAxis tick={{ fontSize: 10 }} width={30} />
                          <Tooltip />
                          <Bar
                            dataKey="insulinUnits"
                            name="Insulin (units)"
                            fill="#a855f7"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </AnalyticsCard>

                  {data.insulinCarbCorrelation && (
                    <AnalyticsCard title="Insulin-carb correlation">
                      <div className="flex h-[220px] flex-col justify-center gap-3">
                        <div className="text-center">
                          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                            r = {data.insulinCarbCorrelation.coefficient.toFixed(2)}
                          </p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            Pearson correlation coefficient
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {
                              describeCorrelation(
                                data.insulinCarbCorrelation,
                                'Larger carb intake tends to coincide with larger insulin doses',
                                'Larger carb intake tends to coincide with smaller insulin doses',
                              ).title
                            }
                          </p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                            {
                              describeCorrelation(
                                data.insulinCarbCorrelation,
                                'Larger carb intake tends to coincide with larger insulin doses',
                                'Larger carb intake tends to coincide with smaller insulin doses',
                              ).text
                            }
                          </p>
                        </div>
                        <div className="mt-2 rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            <strong>Interpretation:</strong> Correlation strength is considered{' '}
                            <strong>weak</strong> if |r| &lt; 0.4, <strong>moderate</strong> if 0.4
                            ≤ |r| &lt; 0.7, and <strong>strong</strong> if |r| ≥ 0.7.
                          </p>
                        </div>
                      </div>
                    </AnalyticsCard>
                  )}
                </section>
              )}

              {/* ── Sleep & Weight ── */}
              {(userPreferences.enabledAnalytics.sleepGlucose ||
                userPreferences.enabledAnalytics.weightTrend) && (
                <section
                  className={`grid gap-4 ${
                    userPreferences.enabledAnalytics.sleepGlucose &&
                    userPreferences.enabledAnalytics.weightTrend
                      ? 'md:grid-cols-2'
                      : 'md:grid-cols-1'
                  }`}
                >
                  {userPreferences.enabledAnalytics.sleepGlucose && (
                    <AnalyticsCard title="Sleep & glucose stability">
                      <ResponsiveContainer width="100%" height={220}>
                        <LineChart
                          data={data.sleep.map((s) => ({
                            date: formatDate(s.timestamp),
                            hours: s.hours,
                            quality: s.quality ?? undefined,
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="hours"
                            name="Hours slept"
                            stroke="#38bdf8"
                            strokeWidth={2}
                            dot={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="quality"
                            name="Quality (1-5)"
                            stroke="#f97316"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </AnalyticsCard>
                  )}

                  {userPreferences.enabledAnalytics.weightTrend && (
                    <AnalyticsCard title="Weight trend">
                      <ResponsiveContainer width="100%" height={220}>
                        <LineChart
                          data={data.weightTrend.map((w) => ({
                            time: formatDate(w.timestamp),
                            value: w.value,
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="value"
                            name="Weight"
                            stroke="#e5e7eb"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </AnalyticsCard>
                  )}
                </section>
              )}

              {/* ── Blood Pressure ── */}
              {data.bloodPressure.length > 0 &&
                (userPreferences.enabledAnalytics.bloodPressureTrend ||
                  userPreferences.enabledAnalytics.dailyBloodPressureSummary) && (
                  <section
                    className={`grid gap-4 ${
                      userPreferences.enabledAnalytics.bloodPressureTrend &&
                      userPreferences.enabledAnalytics.dailyBloodPressureSummary
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-1'
                    }`}
                  >
                    {userPreferences.enabledAnalytics.bloodPressureTrend && (
                      <AnalyticsCard title="Blood pressure trend">
                        <ResponsiveContainer width="100%" height={220}>
                          <LineChart
                            data={data.bloodPressure.map((p) => ({
                              time: formatDateTime(p.timestamp),
                              systolic: p.systolic,
                              diastolic: p.diastolic,
                            }))}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="systolic"
                              name="Systolic (mm Hg)"
                              stroke="#ef4444"
                              strokeWidth={2}
                              dot={false}
                            />
                            <Line
                              type="monotone"
                              dataKey="diastolic"
                              name="Diastolic (mm Hg)"
                              stroke="#f97316"
                              strokeWidth={2}
                              dot={false}
                            />
                            <Line
                              type="monotone"
                              dataKey={() => 120}
                              name="Normal systolic"
                              stroke="#22c55e"
                              strokeWidth={1}
                              strokeDasharray="5 5"
                              dot={false}
                              legendType="none"
                            />
                            <Line
                              type="monotone"
                              dataKey={() => 80}
                              name="Normal diastolic"
                              stroke="#22c55e"
                              strokeWidth={1}
                              strokeDasharray="5 5"
                              dot={false}
                              legendType="none"
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </AnalyticsCard>
                    )}

                    {userPreferences.enabledAnalytics.dailyBloodPressureSummary && (
                      <AnalyticsCard title="Daily blood pressure summary">
                        <ResponsiveContainer width="100%" height={220}>
                          <LineChart
                            data={data.dailyBloodPressureSummary.map((d) => ({
                              date: formatDate(d.date),
                              systolicAvg: d.systolicAvg,
                              systolicMin: d.systolicMin,
                              systolicMax: d.systolicMax,
                              diastolicAvg: d.diastolicAvg,
                              diastolicMin: d.diastolicMin,
                              diastolicMax: d.diastolicMax,
                            }))}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="systolicMin"
                              stroke="#ef4444"
                              strokeWidth={1.5}
                              dot={false}
                              name="Systolic min"
                            />
                            <Line
                              type="monotone"
                              dataKey="systolicAvg"
                              stroke="#ef4444"
                              strokeWidth={2}
                              dot={false}
                              name="Systolic avg"
                            />
                            <Line
                              type="monotone"
                              dataKey="systolicMax"
                              stroke="#ef4444"
                              strokeWidth={1.5}
                              dot={false}
                              name="Systolic max"
                            />
                            <Line
                              type="monotone"
                              dataKey="diastolicMin"
                              stroke="#f97316"
                              strokeWidth={1.5}
                              dot={false}
                              name="Diastolic min"
                            />
                            <Line
                              type="monotone"
                              dataKey="diastolicAvg"
                              stroke="#f97316"
                              strokeWidth={2}
                              dot={false}
                              name="Diastolic avg"
                            />
                            <Line
                              type="monotone"
                              dataKey="diastolicMax"
                              stroke="#f97316"
                              strokeWidth={1.5}
                              dot={false}
                              name="Diastolic max"
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </AnalyticsCard>
                    )}
                  </section>
                )}

              {/* ── BP vs Glucose & Correlation ── */}
              {data.bloodPressure.length > 0 &&
                data.bloodGlucose.length > 0 &&
                (userPreferences.enabledAnalytics.bpVsGlucose ||
                  userPreferences.enabledAnalytics.correlationAnalysis) && (
                  <section
                    className={`grid gap-4 ${
                      userPreferences.enabledAnalytics.bpVsGlucose &&
                      userPreferences.enabledAnalytics.correlationAnalysis &&
                      data.bpGlucoseCorrelation
                        ? 'md:grid-cols-2'
                        : 'md:grid-cols-1'
                    }`}
                  >
                    {userPreferences.enabledAnalytics.bpVsGlucose && (
                      <AnalyticsCard title="Blood pressure vs glucose">
                        <ResponsiveContainer width="100%" height={220} data-testid="bp-vs-glucose">
                          <LineChart
                            data={mergeSeriesForDualAxisBP(
                              data.bloodPressure.map((p) => ({
                                time: new Date(p.timestamp).toISOString(),
                                systolic: p.systolic,
                              })),
                              data.bloodGlucose.map((p) => ({
                                time: new Date(p.timestamp).toISOString(),
                                glucose: p.value,
                              })),
                            )}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis
                              dataKey="label"
                              tick={{ fontSize: 10 }}
                              interval="preserveStartEnd"
                            />
                            <YAxis
                              yAxisId="left"
                              tick={{ fontSize: 10 }}
                              label={{ value: 'mm Hg', angle: -90, position: 'insideLeft' }}
                            />
                            <YAxis
                              yAxisId="right"
                              orientation="right"
                              tick={{ fontSize: 10 }}
                              label={{ value: 'mg/dL', angle: 90, position: 'insideRight' }}
                            />
                            <Tooltip />
                            <Legend />
                            <Line
                              yAxisId="left"
                              type="monotone"
                              dataKey="systolic"
                              name="Systolic BP (mm Hg)"
                              stroke="#ef4444"
                              strokeWidth={2}
                              // The two series rarely share a timestamp; don't let one break the other's line
                              connectNulls
                              dot={{ r: 2, fill: '#ef4444' }}
                            />
                            <Line
                              yAxisId="right"
                              type="monotone"
                              dataKey="glucose"
                              name="Glucose (mg/dL)"
                              stroke="#38bdf8"
                              strokeWidth={2}
                              connectNulls
                              dot={{ r: 2, fill: '#38bdf8' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </AnalyticsCard>
                    )}

                    {data.bpGlucoseCorrelation &&
                      userPreferences.enabledAnalytics.correlationAnalysis && (
                        <AnalyticsCard title="Correlation analysis">
                          <div className="flex h-[220px] flex-col justify-center gap-3">
                            <div className="text-center">
                              <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                                r = {data.bpGlucoseCorrelation.coefficient.toFixed(2)}
                              </p>
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                Pearson correlation coefficient
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {
                                  describeCorrelation(
                                    data.bpGlucoseCorrelation,
                                    'Higher glucose tends to coincide with higher BP',
                                    'Higher glucose tends to coincide with lower BP',
                                  ).title
                                }
                              </p>
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                {
                                  describeCorrelation(
                                    data.bpGlucoseCorrelation,
                                    'Higher glucose tends to coincide with higher BP',
                                    'Higher glucose tends to coincide with lower BP',
                                  ).text
                                }
                              </p>
                            </div>
                            <div className="mt-2 rounded-lg bg-slate-100 p-3 dark:bg-slate-800">
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                <strong>Interpretation:</strong> Correlation strength is considered{' '}
                                <strong>weak</strong> if |r| &lt; 0.4, <strong>moderate</strong> if
                                0.4 ≤ |r| &lt; 0.7, and <strong>strong</strong> if |r| ≥ 0.7.
                              </p>
                            </div>
                          </div>
                        </AnalyticsCard>
                      )}
                  </section>
                )}

              {/* ── Insights ── */}
              <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Insights
                </h2>
                {data.insights.length === 0 ? (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Not enough data yet to surface meaningful insights. Keep logging for more
                    detailed feedback.
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                    {data.insights.map((insight, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="mt-0.5 text-sky-600 dark:text-sky-400">•</span>
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

// ─── Time in Ranges Chart ───────────────────────────────────────────────────

type TIRProps = {
  tir: { veryLow: ZoneStat; low: ZoneStat; target: ZoneStat; high: ZoneStat; veryHigh: ZoneStat };
};

function TimeInRangesChart({ tir }: TIRProps) {
  const zones = [
    {
      key: 'veryHigh',
      label: 'Very High',
      range: '>250 mg/dL',
      color: '#f97316',
      stat: tir.veryHigh,
    },
    { key: 'high', label: 'High', range: '181–250 mg/dL', color: '#eab308', stat: tir.high },
    {
      key: 'target',
      label: 'Target Range',
      range: '70–180 mg/dL',
      color: '#22c55e',
      stat: tir.target,
    },
    { key: 'low', label: 'Low', range: '54–69 mg/dL', color: '#fca5a5', stat: tir.low },
    { key: 'veryLow', label: 'Very Low', range: '<54 mg/dL', color: '#ef4444', stat: tir.veryLow },
  ] as const;

  const highCombined = tir.high.pct + tir.veryHigh.pct;
  const lowCombined = tir.low.pct + tir.veryLow.pct;

  return (
    <div className="flex gap-4" data-testid="time-in-ranges">
      {/* Stacked vertical bar */}
      <div
        className="flex w-14 flex-shrink-0 flex-col overflow-hidden rounded-lg"
        style={{ height: 240 }}
      >
        {zones.map((z) => (
          <div
            key={z.key}
            style={{
              backgroundColor: z.color,
              height: `${z.stat.pct}%`,
              minHeight: z.stat.pct > 0 ? 4 : 0,
            }}
            title={`${z.label}: ${z.stat.pct}%`}
          />
        ))}
      </div>

      {/* Zone rows */}
      <div className="flex flex-1 flex-col justify-between py-1">
        {zones.map((z, i) => (
          <div key={z.key} className="flex items-center gap-2">
            <div
              className="h-3 w-3 flex-shrink-0 rounded-sm"
              style={{ backgroundColor: z.color }}
            />
            <div className="flex flex-1 items-baseline justify-between gap-1">
              <div>
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {z.label}
                </span>
                <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {z.range}
                </span>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {z.stat.pct}%
                </span>
                <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                  ({fmtTime(z.stat.timeMinutes)})
                </span>
              </div>
            </div>
            {/* Goal indicators */}
            {i === 0 && (
              <div className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {highCombined}%
                <br />
                <span className={highCombined < 25 ? 'text-green-600' : 'text-amber-500'}>
                  goal &lt;25%
                </span>
              </div>
            )}
            {i === 2 && (
              <div className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                <span className={tir.target.pct >= 70 ? 'text-green-600' : 'text-amber-500'}>
                  goal &gt;70%
                </span>
              </div>
            )}
            {i === 3 && (
              <div className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {lowCombined}%
                <br />
                <span className={lowCombined < 4 ? 'text-green-600' : 'text-rose-500'}>
                  goal &lt;4%
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Glucose Statistics Panel ───────────────────────────────────────────────

type GlucoseStatsPanelProps = {
  stats: { averageGlucose: number; gmi: number; glucoseVariability: number; daysOfData: number };
};

function GlucoseStatsPanel({ stats }: GlucoseStatsPanelProps) {
  const cvOk = stats.glucoseVariability <= 36;
  const avgOk = stats.averageGlucose <= 154;
  const gmiOk = stats.gmi <= 7.0;

  return (
    <div className="flex flex-col gap-5 py-2" data-testid="glucose-stats">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Average Glucose
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-4xl font-bold text-slate-900 dark:text-slate-100">
            {stats.averageGlucose}
          </span>
          <span className="text-sm text-slate-500">mg/dL</span>
          <span
            className={`ml-auto text-xs font-medium ${avgOk ? 'text-green-600' : 'text-amber-500'}`}
          >
            goal ≤154 mg/dL
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Glucose Management Indicator (GMI)
        </p>
        <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
          Approximate A1C level based on average glucose.
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-4xl font-bold text-slate-900 dark:text-slate-100">
            {stats.gmi}%
          </span>
          <span
            className={`ml-auto text-xs font-medium ${gmiOk ? 'text-green-600' : 'text-amber-500'}`}
          >
            goal ≤7.0%
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Glucose Variability (%CV)
        </p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-4xl font-bold text-slate-900 dark:text-slate-100">
            {stats.glucoseVariability}%
          </span>
          <span
            className={`ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              cvOk
                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
            }`}
          >
            target ≤36%
          </span>
        </div>
        <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
          Defined as percent coefficient of variation.
        </p>
      </div>
    </div>
  );
}

// ─── AGP Chart ──────────────────────────────────────────────────────────────

type AGPChartProps = {
  agp: { slots: AGPSlot[]; hourlyAverages: { label: string; avg: number | null }[] };
};

function AGPChart({ agp }: AGPChartProps) {
  // Show labels every 6 slots (3 hours), starting from slot 0
  const tickSlots = new Set([0, 6, 12, 18, 24, 30, 36, 42, 47]);

  const chartData = agp.slots.map((s) => ({
    ...s,
    // Recharts Area expects [low, high] for the band; use p5->p95 outer, p25->p75 inner
    outerBand: s.p50 === null ? null : [s.p5, s.p95],
    innerBand: s.p50 === null ? null : [s.p25, s.p75],
  }));

  return (
    <div>
      {/* Hourly averages header row */}
      <div className="mb-1 flex overflow-hidden rounded text-center">
        {agp.hourlyAverages.map((h) => (
          <div
            key={h.label}
            className="flex-1 border-r border-slate-200 dark:border-slate-700 last:border-r-0"
          >
            <p className="text-[10px] text-slate-400 dark:text-slate-500">{h.label}</p>
            <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {h.avg ?? '—'}
            </p>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
          <XAxis
            dataKey="slot"
            type="number"
            domain={[0, 47]}
            ticks={[...tickSlots]}
            tickFormatter={(slot) => chartData[slot]?.label ?? ''}
            tick={{ fontSize: 10 }}
          />
          <YAxis domain={[0, 350]} tick={{ fontSize: 10 }} tickCount={8} />
          <Tooltip
            formatter={(val, name) => [`${Array.isArray(val) ? val.join('–') : val} mg/dL`, name]}
            labelFormatter={(slot) => chartData[slot as number]?.label ?? ''}
          />

          {/* Target range bands */}
          <ReferenceLine
            y={180}
            stroke="#16a34a"
            strokeWidth={1.5}
            strokeDasharray="0"
            label={{ value: '180', position: 'right', fontSize: 9, fill: '#16a34a' }}
          />
          <ReferenceLine
            y={70}
            stroke="#16a34a"
            strokeWidth={1.5}
            strokeDasharray="0"
            label={{ value: '70', position: 'right', fontSize: 9, fill: '#16a34a' }}
          />

          {/* 5th–95th percentile outer band (range area — no white-fill masking) */}
          <Area
            type="monotone"
            dataKey="outerBand"
            stroke="none"
            fill="#93c5fd"
            fillOpacity={0.2}
            name="5th–95th %ile"
            legendType="none"
          />

          {/* 25th–75th percentile inner band */}
          <Area
            type="monotone"
            dataKey="innerBand"
            stroke="none"
            fill="#3b82f6"
            fillOpacity={0.35}
            name="25th–75th %ile"
            legendType="none"
          />

          {/* Median line */}
          <Line
            type="monotone"
            dataKey="p50"
            stroke="#1d4ed8"
            strokeWidth={2.5}
            // The line breaks where there are no readings, so isolated slots need a dot to show
            dot={{ r: 2.5, fill: '#1d4ed8' }}
            name="Median (50%)"
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-1 flex items-center gap-4 text-[10px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <span
            className="inline-block h-2 w-4 rounded"
            style={{ background: '#3b82f6', opacity: 0.6 }}
          />
          25th–75th %ile
        </span>
        <span className="flex items-center gap-1">
          <span
            className="inline-block h-2 w-4 rounded"
            style={{ background: '#93c5fd', opacity: 0.4 }}
          />
          5th–95th %ile
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 bg-blue-700" />
          Median (50%)
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-0.5 w-4 bg-green-600" />
          Target range
        </span>
      </div>
    </div>
  );
}

// ─── Glucose Patterns Chart ─────────────────────────────────────────────────

type GlucosePatternsProps = {
  readings: { timestamp: string; value: number; context?: string }[];
};

function GlucosePatternsChart({ readings }: GlucosePatternsProps) {
  const scatterData = readings.map((r) => {
    const d = new Date(r.timestamp);
    const timeOfDay = d.getHours() + d.getMinutes() / 60;
    return { x: timeOfDay, y: r.value, color: getZoneColor(r.value) };
  });

  // Group colors by zone for legend
  const ZONES = [
    { label: 'Very High >250', color: '#f97316' },
    { label: 'High 181–250', color: '#eab308' },
    { label: 'Target 70–180', color: '#22c55e' },
    { label: 'Low 54–69', color: '#fca5a5' },
    { label: 'Very Low <54', color: '#ef4444' },
  ];

  const sections = [
    { label: 'Overnight', x: 3 },
    { label: 'Morning', x: 9 },
    { label: 'Afternoon', x: 15 },
    { label: 'Evening', x: 21 },
  ];

  return (
    <div data-testid="glucose-patterns">
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart margin={{ top: 8, right: 20, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
          <XAxis
            type="number"
            dataKey="x"
            domain={[0, 24]}
            ticks={[0, 3, 6, 9, 12, 15, 18, 21, 24]}
            tickFormatter={(h) => {
              if (h === 0 || h === 24) return '12am';
              if (h === 12) return '12pm';
              return h < 12 ? `${h}am` : `${h - 12}pm`;
            }}
            tick={{ fontSize: 10 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            domain={[40, 360]}
            tick={{ fontSize: 10 }}
            tickCount={8}
          />
          <Tooltip
            formatter={(val) => [`${val} mg/dL`, 'Glucose']}
            labelFormatter={(x) => {
              const h = Math.floor(x as number);
              const m = Math.round(((x as number) - h) * 60);
              return `${h}:${String(m).padStart(2, '0')}`;
            }}
          />

          {/* Zone reference lines */}
          <ReferenceLine
            y={180}
            stroke="#16a34a"
            strokeWidth={1.5}
            label={{ value: '180', position: 'right', fontSize: 9, fill: '#16a34a' }}
          />
          <ReferenceLine
            y={70}
            stroke="#16a34a"
            strokeWidth={1.5}
            label={{ value: '70', position: 'right', fontSize: 9, fill: '#16a34a' }}
          />
          <ReferenceLine y={250} stroke="#f97316" strokeWidth={1} strokeDasharray="4 4" />
          <ReferenceLine y={54} stroke="#ef4444" strokeWidth={1} strokeDasharray="4 4" />

          {/* Time of day dividers */}
          {[6, 12, 18].map((h) => (
            <ReferenceLine key={h} x={h} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" />
          ))}

          {/* Scatter points — single series, colored per point */}
          <ZAxis range={[20, 20]} />
          <Scatter
            data={scatterData}
            name="Glucose"
            shape={(props) => {
              const { cx, cy, payload } = props as {
                cx: number;
                cy: number;
                payload: { color: string };
              };
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={3}
                  fill={payload.color}
                  fillOpacity={0.7}
                  stroke="none"
                />
              );
            }}
          />

          {/* Section labels via reference lines with label only */}
          {sections.map((s) => (
            <ReferenceLine
              key={s.label}
              x={s.x}
              stroke="none"
              label={{
                value: s.label,
                position: 'insideTop',
                fontSize: 9,
                fill: '#94a3b8',
              }}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
        {ZONES.map((z) => (
          <span key={z.label} className="flex items-center gap-1">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: z.color }}
            />
            {z.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Shared helpers ─────────────────────────────────────────────────────────

type DualSeriesPoint = {
  time: string;
  label: string;
  insulinUnits?: number;
  glucose?: number;
};

function mergeSeriesForDualAxis(
  insulin: { time: string; insulinUnits: number }[],
  glucose: { time: string; glucose: number }[],
): DualSeriesPoint[] {
  const byTime = new Map<string, DualSeriesPoint>();

  insulin.forEach((p) => {
    const label = formatDateTime(p.time);
    byTime.set(p.time, { time: p.time, label, insulinUnits: p.insulinUnits });
  });

  glucose.forEach((p) => {
    const label = formatDateTime(p.time);
    const existing = byTime.get(p.time);
    if (existing) {
      existing.glucose = p.glucose;
    } else {
      byTime.set(p.time, { time: p.time, label, glucose: p.glucose });
    }
  });

  return Array.from(byTime.values()).sort(
    (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime(),
  );
}

type DualSeriesPointBP = {
  time: string;
  label: string;
  systolic: number | null;
  glucose: number | null;
};

function mergeSeriesForDualAxisBP(
  bp: { time: string; systolic: number }[],
  glucose: { time: string; glucose: number }[],
): DualSeriesPointBP[] {
  const byTime = new Map<string, DualSeriesPointBP>();

  bp.forEach((p) => {
    const label = formatDateTime(p.time);
    byTime.set(p.time, { time: p.time, label, systolic: p.systolic, glucose: null });
  });

  glucose.forEach((p) => {
    const label = formatDateTime(p.time);
    const existing = byTime.get(p.time);
    if (existing) {
      existing.glucose = p.glucose;
    } else {
      byTime.set(p.time, { time: p.time, label, systolic: null, glucose: p.glucose });
    }
  });

  return Array.from(byTime.values()).sort(
    (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime(),
  );
}

export function buildInsulinCarbScatterData(
  pairs: { timestamp: string; units: number; carbs: number }[],
): { carbs: number; units: number; label: string }[] {
  return pairs.map((p) => ({
    carbs: p.carbs,
    units: p.units,
    label: formatDateTime(p.timestamp),
  }));
}

type CarbsInsulinByDayPoint = { date: string; carbs: number; insulinUnits: number };

// Both inputs must already be bucketed by the same day-key convention (as
// summarizeDailyTotals does server-side for both carbsByDay and insulinByDay) —
// this function only unions the two by that key, it does not derive day
// buckets itself, so it can never disagree with the server's timezone.
export function buildCarbsInsulinSmallMultiplesData(
  carbsByDay: { date: string; total: number }[],
  insulinByDay: { date: string; total: number }[],
): CarbsInsulinByDayPoint[] {
  const byDay = new Map<string, CarbsInsulinByDayPoint>();

  carbsByDay.forEach((c) => {
    byDay.set(c.date, { date: c.date, carbs: c.total, insulinUnits: 0 });
  });

  insulinByDay.forEach((i) => {
    const existing = byDay.get(i.date);
    if (existing) {
      existing.insulinUnits = i.total;
    } else {
      byDay.set(i.date, { date: i.date, carbs: 0, insulinUnits: i.total });
    }
  });

  return Array.from(byDay.values()).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
}

type AnalyticsCardProps = {
  title: string;
  children: React.ReactNode;
};

function AnalyticsCard({ title, children }: AnalyticsCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {children}
    </section>
  );
}
