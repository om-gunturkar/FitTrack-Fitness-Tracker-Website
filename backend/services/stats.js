import Workout from "../models/Workout.js";

export const getWeeks = (user, from) =>
  Workout.aggregate([
    { $match: { user, week: { $gte: from } } },
    { $group: { _id: "$week", workouts: { $sum: 1 }, volume: { $sum: "$volume" }, minutes: { $sum: "$minutes" } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, week: "$_id", workouts: 1, volume: 1, minutes: 1 } },
  ]);

export const getMuscles = (user, from) =>
  Workout.aggregate([
    { $match: { user } },
    { $unwind: "$entries" },
    {
      $group: {
        _id: "$entries.muscle",
        lastDate: { $max: "$date" },
        sets: { $sum: { $cond: [{ $gte: ["$date", from] }, "$entries.setCount", 0] } },
      },
    },
    { $project: { _id: 0, muscle: "$_id", lastDate: 1, sets: 1 } },
  ]);

export const getRecords = (user) =>
  Workout.aggregate([
    { $match: { user } },
    { $unwind: "$entries" },
    { $match: { "entries.oneRepMax": { $gt: 0 } } },
    { $sort: { "entries.oneRepMax": -1, date: 1 } },
    {
      $group: {
        _id: "$entries.exercise",
        name: { $first: "$entries.name" },
        oneRepMax: { $first: "$entries.oneRepMax" },
        date: { $first: "$date" },
        sessions: { $sum: 1 },
      },
    },
    { $sort: { sessions: -1, oneRepMax: -1 } },
    { $limit: 6 },
    { $project: { _id: 0, exercise: "$_id", name: 1, oneRepMax: 1, date: 1, sessions: 1 } },
  ]);

export const getLifts = (user, from, recentFrom) =>
  Workout.aggregate([
    { $match: { user, date: { $gte: from } } },
    { $unwind: "$entries" },
    { $match: { "entries.oneRepMax": { $gt: 0 } } },
    {
      $group: {
        _id: { exercise: "$entries.exercise", recent: { $gte: ["$date", recentFrom] } },
        name: { $first: "$entries.name" },
        best: { $max: "$entries.oneRepMax" },
        sessions: { $sum: 1 },
      },
    },
    { $project: { _id: 0, exercise: "$_id.exercise", recent: "$_id.recent", name: 1, best: 1, sessions: 1 } },
  ]);

export const getProgress = (user, exercise) =>
  Workout.aggregate([
    { $match: { user, "entries.exercise": exercise } },
    { $unwind: "$entries" },
    { $match: { "entries.exercise": exercise } },
    {
      $group: {
        _id: "$date",
        oneRepMax: { $max: "$entries.oneRepMax" },
        topReps: { $max: "$entries.topReps" },
        volume: { $sum: "$entries.volume" },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: "$_id", oneRepMax: 1, topReps: 1, volume: 1 } },
  ]);
