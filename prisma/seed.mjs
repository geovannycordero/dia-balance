import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL is not set for seeding');
}

const adapter = new PrismaPg({ connectionString: url });
const prisma = new PrismaClient({ adapter });

// [hours, minutes, average mg/dL, variation, context]
const GLUCOSE_READINGS = [
  [6, 0, 115, 20, 'fasting'],
  [7, 30, 120, 15, 'pre-meal'],
  [9, 0, 185, 35, 'post-meal'],
  [12, 0, 130, 20, 'pre-meal'],
  [14, 0, 175, 40, 'post-meal'],
  [18, 0, 140, 25, 'pre-meal'],
  [20, 0, 195, 45, 'post-meal'],
  [22, 30, 145, 25, 'bedtime'],
];

function jitter(base, range) {
  return base + (Math.random() - 0.5) * 2 * range;
}

function makeDate(daysAgo, hours, minutes = 0) {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d;
}

async function main() {
  const demoEmail = 'demo@diabalance.local';

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      name: 'Demo User',
      isActive: true,
    },
  });

  // Delete existing actions for clean re-seed
  await prisma.action.deleteMany({ where: { userId: user.id } });

  const actions = [];

  for (let day = 29; day >= 0; day--) {
    // Daily sinusoidal variation: days near middle of month trend slightly higher
    const dayFactor = Math.sin((day / 30) * Math.PI) * 15;

    // --- Blood Glucose readings ---
    for (const [hours, minutes, base, range, glucoseContext] of GLUCOSE_READINGS) {
      actions.push({
        userId: user.id,
        type: 'BLOOD_GLUCOSE',
        timestamp: makeDate(day, hours, minutes),
        bloodGlucose: Math.round(jitter(base + dayFactor, range)),
        glucoseContext,
      });
    }

    // --- Insulin ---
    // Rapid pre-breakfast
    actions.push({
      userId: user.id,
      type: 'INSULIN',
      timestamp: makeDate(day, 7, 25),
      insulinType: 'Rapid',
      insulinUnits: Math.round(jitter(6, 2)),
    });
    // Rapid pre-lunch
    actions.push({
      userId: user.id,
      type: 'INSULIN',
      timestamp: makeDate(day, 11, 55),
      insulinType: 'Rapid',
      insulinUnits: Math.round(jitter(5, 2)),
    });
    // Rapid pre-dinner
    actions.push({
      userId: user.id,
      type: 'INSULIN',
      timestamp: makeDate(day, 17, 55),
      insulinType: 'Rapid',
      insulinUnits: Math.round(jitter(7, 2)),
    });
    // Basal at night
    actions.push({
      userId: user.id,
      type: 'INSULIN',
      timestamp: makeDate(day, 22, 0),
      insulinType: 'Basal',
      insulinUnits: Math.round(jitter(20, 3)),
    });

    // --- Sleep (logged each morning for previous night) ---
    actions.push({
      userId: user.id,
      type: 'SLEEP',
      timestamp: makeDate(day, 7, 0),
      sleepHours: Math.round(jitter(7.5, 1) * 10) / 10,
      sleepQuality: Math.min(5, Math.max(1, Math.round(jitter(3.5, 1.5)))),
    });

    // --- Exercise (every 2-3 days) ---
    if (day % 3 !== 0) {
      const exerciseTypes = ['cardio', 'walking', 'cycling', 'swimming'];
      actions.push({
        userId: user.id,
        type: 'EXERCISE',
        timestamp: makeDate(day, 17, 0),
        exerciseType: exerciseTypes[day % exerciseTypes.length],
        exerciseDuration: Math.round(jitter(35, 15)),
        exerciseIntensity: String(Math.min(5, Math.max(1, Math.round(jitter(3, 1.5))))),
      });
    }

    // --- Weight (every 3 days) ---
    if (day % 3 === 0) {
      actions.push({
        userId: user.id,
        type: 'WEIGHT',
        timestamp: makeDate(day, 7, 10),
        weightValue: Math.round(jitter(82 + (29 - day) * 0.03, 0.3) * 10) / 10,
        weightUnit: 'kg',
      });
    }

    // --- Hydration (daily) ---
    actions.push({
      userId: user.id,
      type: 'HYDRATION',
      timestamp: makeDate(day, 12, 30),
      hydrationAmount: Math.round(jitter(1500, 400)),
    });

    // --- Blood Pressure (every 2 days) ---
    if (day % 2 === 0) {
      actions.push({
        userId: user.id,
        type: 'BLOOD_PRESSURE',
        timestamp: makeDate(day, 8, 0),
        bloodPressureSystolic: Math.round(jitter(128, 12)),
        bloodPressureDiastolic: Math.round(jitter(82, 8)),
      });
    }
  }

  await prisma.action.createMany({ data: actions });
  console.log(`Seeded ${actions.length} actions for ${demoEmail} over 30 days.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
