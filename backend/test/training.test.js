import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, isDate, weekStart } from "../services/dates.js";
import { buildInsights, countGoalStreak, oneRepMax, suggestNext, summarizeSets } from "../services/training.js";

const sets = (...items) => items.map(([weight, reps]) => ({ weight, reps }));

test("dates and weeks", () => {
  assert.equal(weekStart("2026-12-31"), "2026-12-28");
  assert.equal(weekStart("2026-12-28"), "2026-12-28");
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.deepEqual(["2026-02-30", "2026-2-3", "2026-02-28"].map(isDate), [false, false, true]);
});

test("estimated one-rep max", () => {
  assert.equal(oneRepMax({ weight: 100, reps: 1 }), 100);
  assert.equal(oneRepMax({ weight: 90, reps: 10 }), 120);
  assert.equal(oneRepMax({ weight: 50, reps: 30 }), oneRepMax({ weight: 50, reps: 12 }));
});

test("set summary", () => {
  assert.deepEqual(summarizeSets(sets([60, 10], [70, 5])), { setCount: 2, volume: 950, oneRepMax: 81.7, topReps: 10 });
});

test("next set suggestions", () => {
  const next = (items, equipment, days = 3) => {
    const { weight, reps } = suggestNext({ sets: sets(...items), equipment }, days);
    return [weight, reps];
  };
  assert.deepEqual(next([[60, 10], [60, 9]], "Barbell"), [60, 10]);
  assert.deepEqual(next([[60, 12], [60, 12]], "Barbell"), [62.5, 8]);
  assert.deepEqual(next([[40, 12], [60, 8]], "Barbell"), [60, 9]);
  assert.deepEqual(next([[0, 12]], "Bodyweight"), [0, 13]);
  assert.deepEqual(next([[100, 10]], "Barbell", 30), [90, 8]);
  assert.deepEqual(next([[20, 10]], "Barbell", 30), [20, 8]);
});

test("the streak counts weeks that met the goal", () => {
  const weeks = [["2026-12-07", 1], ["2026-12-14", 3], ["2026-12-21", 4]].map(([week, workouts]) => ({ week, workouts }));
  assert.equal(countGoalStreak(weeks, 3, "2026-12-31"), 2);
  assert.equal(countGoalStreak([...weeks, { week: "2026-12-28", workouts: 3 }], 3, "2026-12-31"), 3);
  assert.equal(countGoalStreak([], 3, "2026-12-31"), 0);
});

test("insights", () => {
  const lift = (exercise, recent, best, sessions = 4) => ({ exercise, name: exercise, recent, best, sessions });
  const found = buildInsights({
    lifts: [lift("Squat", false, 100), lift("Squat", true, 110), lift("Bench", false, 80), lift("Bench", true, 80), lift("New", true, 50)],
    muscles: [{ muscle: "Legs", lastDate: "2026-12-10", sets: 0 }, { muscle: "Chest", lastDate: "2026-12-30", sets: 20 }, { muscle: "Back", lastDate: "2026-12-29", sets: 6 }],
    today: "2026-12-31",
  });
  assert.deepEqual(found.map(({ type }) => type), ["up", "flat", "gap", "balance"]);
  assert.match(found[0].title, /Squat is up 10%/);
  assert.match(found[2].title, /legs training for 21 days/);
  assert.deepEqual(buildInsights({ lifts: [], muscles: [], today: "2026-12-31" }), []);
});
