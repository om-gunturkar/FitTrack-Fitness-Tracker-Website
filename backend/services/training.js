import { addDays, daysBetween, weekStart } from "./dates.js";

const REP_TARGET = 12;
const REP_START = 8;
const STEP = { Barbell: 2.5, Dumbbell: 2, Machine: 5, Bodyweight: 0 };
const LONG_BREAK_DAYS = 21;
const SKIPPED_DAYS = 9;

const round = (value, step = 0.1) => Math.round(Math.round(value / step) * step * 100) / 100;

// Epley formula. It gets unreliable above 12 reps, so extra reps don't count.
export const oneRepMax = ({ weight, reps }) => (reps === 1 ? weight : round(weight * (1 + Math.min(reps, 12) / 30)));

export const summarizeSets = (sets) => ({
  setCount: sets.length,
  volume: round(sets.reduce((sum, { weight, reps }) => sum + weight * reps, 0)),
  oneRepMax: Math.max(...sets.map(oneRepMax)),
  topReps: Math.max(...sets.map(({ reps }) => reps)),
});

export const suggestNext = ({ sets, equipment }, daysSince) => {
  const weight = Math.max(...sets.map((set) => set.weight));
  const reps = Math.min(...sets.filter((set) => set.weight === weight).map((set) => set.reps));
  const step = STEP[equipment];

  if (daysSince > LONG_BREAK_DAYS && weight > 0) {
    const lighter = Math.max(round(weight * 0.9, step || 0.5), equipment === "Barbell" ? Math.min(20, weight) : 0);
    return { weight: lighter, reps: Math.min(reps, REP_START), reason: `It's been ${daysSince} days, so start a little lighter` };
  }
  if (reps >= REP_TARGET && step) {
    return { weight: weight + step, reps: REP_START, reason: `You did ${reps} reps on every top set, so add ${step} kg` };
  }
  return { weight, reps: reps + 1, reason: "Same weight, one more rep than last time" };
};

export const countGoalStreak = (weeks, goal, today) => {
  const counts = Object.fromEntries(weeks.map(({ week, workouts }) => [week, workouts]));
  let week = weekStart(today);
  let streak = 0;
  if ((counts[week] || 0) >= goal) streak += 1;
  week = addDays(week, -7);
  while ((counts[week] || 0) >= goal) {
    streak += 1;
    week = addDays(week, -7);
  }
  return streak;
};

export const buildInsights = ({ lifts, muscles, today }) => {
  const byExercise = {};
  for (const lift of lifts) (byExercise[lift.exercise] ||= { name: lift.name })[lift.recent ? "recent" : "before"] = lift;

  const compared = Object.entries(byExercise)
    .filter(([, { recent, before }]) => recent && before)
    .map(([exercise, { name, recent, before }]) => ({
      exercise,
      name,
      sessions: recent.sessions,
      change: ((recent.best - before.best) / before.best) * 100,
    }))
    .sort((a, b) => b.change - a.change);

  const improving = compared.filter(({ change }) => change >= 2).slice(0, 2).map(({ exercise, name, change }) => ({
    type: "up",
    exercise,
    title: `${name} is up ${Math.round(change)}%`,
    text: "Best estimated max in the last 4 weeks, compared with the 4 weeks before.",
  }));

  const stuck = compared.filter(({ change, sessions }) => change < 1 && sessions >= 4).slice(-1).map(({ exercise, name, sessions }) => ({
    type: "flat",
    exercise,
    title: `${name} hasn't improved in 4 weeks`,
    text: `You trained it ${sessions} times. An easier week or a different rep range may help.`,
  }));

  const skipped = muscles
    .map(({ muscle, lastDate }) => ({ muscle, days: daysBetween(lastDate, today) }))
    .filter(({ days }) => days >= SKIPPED_DAYS)
    .sort((a, b) => b.days - a.days)
    .slice(0, 1)
    .map(({ muscle, days }) => ({ type: "gap", title: `No ${muscle.toLowerCase()} training for ${days} days`, text: "Add an exercise for it to your next workout." }));

  const sets = Object.fromEntries(muscles.map(({ muscle, sets }) => [muscle, sets]));
  const [less, more] = [["Back", sets.Back || 0], ["Chest", sets.Chest || 0]].sort((a, b) => a[1] - b[1]);
  const balance =
    more[1] >= 12 && more[1] >= less[1] * 2
      ? [{ type: "balance", title: `Much more ${more[0].toLowerCase()} than ${less[0].toLowerCase()}`, text: `${more[1]} sets against ${less[1]} in 4 weeks. A few more ${less[0].toLowerCase()} sets would even it out.` }]
      : [];

  return [...improving, ...stuck, ...skipped, ...balance];
};
