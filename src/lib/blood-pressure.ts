export const BLOOD_PRESSURE_LABELS = {
  normal: 'Normal',
  elevated: 'Elevated',
  'hypertension-stage-1': 'Hypertension Stage 1',
  'hypertension-stage-2': 'Hypertension Stage 2',
  crisis: 'Hypertensive Crisis',
};

export function getBloodPressureCategory(
  systolic: number,
  diastolic: number,
): keyof typeof BLOOD_PRESSURE_LABELS {
  if (systolic > 180 || diastolic > 120) {
    return 'crisis';
  }
  if (systolic >= 140 || diastolic >= 90) {
    return 'hypertension-stage-2';
  }
  if (systolic >= 130 || diastolic >= 80) {
    return 'hypertension-stage-1';
  }
  if (systolic >= 120) {
    return 'elevated';
  }
  return 'normal';
}
