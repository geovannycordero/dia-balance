import { z } from 'zod';

import { ACTION_TYPE_VALUES, ActionType } from '@/app/constants/action-types';

const shown = z.boolean().default(true);

export const EnabledAnalyticsSchema = z.object({
  glucoseOverview: shown,
  agpChart: shown,
  glucosePatterns: shown,
  dailyGlucoseSummary: shown,
  insulinVsGlucose: shown,
  insulinVsCarbs: shown,
  exerciseHydration: shown,
  sleepGlucose: shown,
  weightTrend: shown,
  bloodPressureTrend: shown,
  dailyBloodPressureSummary: shown,
  bpVsGlucose: shown,
  correlationAnalysis: shown,
});

const ActionTypeEnumSchema = z.enum(ACTION_TYPE_VALUES);

export const UserPreferencesSchema = z.object({
  enabledActionTypes: z.array(ActionTypeEnumSchema),
  enabledAnalytics: EnabledAnalyticsSchema,
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const DEFAULT_PREFERENCES: UserPreferences = {
  enabledActionTypes: [
    ActionType.BLOOD_GLUCOSE,
    ActionType.INSULIN,
    ActionType.FOOD,
    ActionType.EXERCISE,
    ActionType.MEDICATION,
    ActionType.BLOOD_PRESSURE,
  ],
  enabledAnalytics: EnabledAnalyticsSchema.parse({}),
};

export function getUserPreferences(user: { preferences: unknown }): UserPreferences {
  if (!user.preferences) {
    return DEFAULT_PREFERENCES;
  }

  try {
    const parsed = UserPreferencesSchema.parse(user.preferences);
    return parsed;
  } catch {
    // If parsing fails, return defaults
    return DEFAULT_PREFERENCES;
  }
}
