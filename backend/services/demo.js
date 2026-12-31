import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import Routine from "../models/Routine.js";
import User from "../models/User.js";
import Workout from "../models/Workout.js";
import { EXERCISES } from "../config/exercises.js";
import { removeAccount } from "./accounts.js";
import { addDays, weekStart } from "./dates.js";
import { summarizeSets } from "./training.js";

const DAY = 24 * 60 * 60 * 1000;
const WEEKS = 16;

// [exercise, starting weight, weight added over 16 weeks]
const PLAN = [
  { name: "Push day", day: 0, lifts: [["bench-press", 50, 20], ["overhead-press", 30, 10], ["lateral-raise", 6, 4], ["triceps-pushdown", 20, 15]] },
  { name: "Pull day", day: 2, lifts: [["deadlift", 80, 40], ["lat-pulldown", 40, 20], ["barbell-row", 40, 15], ["dumbbell-curl", 10, 4]] },
  { name: "Leg day", day: 4, lifts: [["squat", 60, 35], ["leg-press", 100, 60], ["leg-curl", 30, 15], ["hanging-leg-raise", 0, 0]] },
];

const findExercise = (id) => EXERCISES.find((exercise) => exercise.id === id);

const buildEntry = ([id, start, gain], week) => {
  const { name, muscle, equipment } = findExercise(id);
  const stalled = id === "bench-press" ? Math.min(week, 9) : week;
  const step = equipment === "Barbell" ? 2.5 : equipment === "Machine" ? 5 : 2;
  const weight = start + Math.round((gain * stalled) / (WEEKS - 1) / step) * step;
  const reps = stalled === week ? 8 + (week % 3) : 8;
  const sets = [0, 1, 2].map((set) => ({ weight, reps: reps - (set === 2 ? 1 : 0) }));
  return { exercise: id, name, muscle, equipment, sets, ...summarizeSets(sets) };
};

export const createDemoUser = async (today) => {
  const expired = await User.find({ isDemo: true, createdAt: { $lt: new Date(Date.now() - DAY) } }).limit(20);
  for (const user of expired) await removeAccount(user._id);

  const user = await User.create({
    name: "Demo",
    email: `demo-${crypto.randomBytes(6).toString("hex")}@demo.invalid`,
    password: await bcrypt.hash(crypto.randomUUID(), 10),
    isDemo: true,
  });

  const firstWeek = addDays(weekStart(today), -7 * (WEEKS - 1));
  const workouts = Array.from({ length: WEEKS }, (_, week) =>
    PLAN.filter((plan) => !(week === 5 && plan.day === 4)).map((plan) => {
      const date = addDays(firstWeek, week * 7 + plan.day);
      const entries = plan.lifts.map((lift) => buildEntry(lift, week));
      return {
        user: user._id,
        name: plan.name,
        date,
        week: weekStart(date),
        minutes: 48 + ((week * 7 + plan.day) % 20),
        entries,
        volume: entries.reduce((sum, { volume }) => sum + volume, 0),
      };
    })
  )
    .flat()
    .filter(({ date }) => date < today);

  await Workout.insertMany(workouts);
  await Routine.insertMany(
    PLAN.map(({ name, lifts }) => ({ user: user._id, name, exercises: lifts.map(([exercise]) => ({ exercise, sets: 3 })) }))
  );
  return user;
};
