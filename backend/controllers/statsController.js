import Workout from "../models/Workout.js";
import { MUSCLES } from "../config/exercises.js";
import { addDays, weekStart } from "../services/dates.js";
import { getLifts, getMuscles, getRecords, getWeeks } from "../services/stats.js";
import { buildInsights, countGoalStreak } from "../services/training.js";
import { todayQuery } from "./schemas.js";

const CHART_WEEKS = 12;
const CALENDAR_WEEKS = 26;

export const getStats = async (req, res) => {
  const { today } = todayQuery.parse(req.query);
  const user = req.user._id;
  const thisWeek = weekStart(today);
  const monthAgo = addDays(today, -28);

  const [weeks, muscles, records, lifts, days] = await Promise.all([
    getWeeks(user, addDays(thisWeek, -7 * 104)),
    getMuscles(user, monthAgo),
    getRecords(user),
    getLifts(user, addDays(today, -56), monthAgo),
    Workout.distinct("date", { user, date: { $gte: addDays(thisWeek, -7 * (CALENDAR_WEEKS - 1)) } }),
  ]);

  const findWeek = (week) => weeks.find((item) => item.week === week) || { week, workouts: 0, volume: 0, minutes: 0 };

  res.json({
    thisWeek: findWeek(thisWeek),
    lastWeek: findWeek(addDays(thisWeek, -7)),
    streak: countGoalStreak(weeks, req.user.weeklyGoal, today),
    weeks: Array.from({ length: CHART_WEEKS }, (_, index) => findWeek(addDays(thisWeek, -7 * (CHART_WEEKS - 1 - index)))),
    muscles: MUSCLES.map((muscle) => ({ muscle, sets: muscles.find((item) => item.muscle === muscle)?.sets || 0 })),
    calendar: { start: addDays(thisWeek, -7 * (CALENDAR_WEEKS - 1)), weeks: CALENDAR_WEEKS, days },
    records,
    insights: buildInsights({ lifts, muscles, today }),
  });
};
