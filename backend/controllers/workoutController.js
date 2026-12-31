import { z } from "zod";
import Workout from "../models/Workout.js";
import { HttpError } from "../middleware/errors.js";
import { addDays, weekStart } from "../services/dates.js";
import { getExercises } from "../services/exercises.js";
import { summarizeSets } from "../services/training.js";
import { date } from "./schemas.js";

const PAGE_SIZE = 20;

const setSchema = z.object({
  weight: z.number("Enter a weight").min(0, "Weight can't be negative").max(1000, "Check the weight"),
  reps: z.number("Enter the reps").int("Use whole reps").min(1, "Enter at least 1 rep").max(200, "Check the reps"),
});

const workoutSchema = z.object({
  name: z.string("Name is required").trim().min(1, "Name is required").max(60, "Name is too long"),
  date,
  minutes: z.number("Enter the minutes").int().min(1, "Enter at least 1 minute").max(600, "Check the minutes"),
  notes: z.string().trim().max(500, "Notes are too long").default(""),
  entries: z
    .array(z.object({ exercise: z.string(), sets: z.array(setSchema).min(1, "Every exercise needs a set").max(20, "Use up to 20 sets") }))
    .min(1, "Add at least one exercise")
    .max(20, "Add up to 20 exercises"),
});

const readWorkout = async (req, saved = []) => {
  const data = workoutSchema.parse(req.body);
  // One day of slack, because the visitor's date can be ahead of the server's
  if (data.date > addDays(new Date().toISOString().slice(0, 10), 1)) throw new HttpError(400, "The date can't be in the future");
  if (new Set(data.entries.map(({ exercise }) => exercise)).size !== data.entries.length) {
    throw new HttpError(400, "Each exercise can only be added once");
  }

  const known = [...(await getExercises(req.user._id)), ...saved.map((entry) => ({ ...entry, id: entry.exercise }))];
  const entries = data.entries.map(({ exercise, sets }) => {
    const found = known.find(({ id }) => id === exercise);
    if (!found) throw new HttpError(400, "Choose exercises from your list");
    const { name, muscle, equipment } = found;
    return { exercise, name, muscle, equipment, sets, ...summarizeSets(sets) };
  });
  return { ...data, entries, week: weekStart(data.date), volume: entries.reduce((sum, { volume }) => sum + volume, 0) };
};

const findRecords = async (user, { date, entries }) => {
  const records = [];
  for (const { exercise, name, oneRepMax } of entries) {
    const past = await Workout.find({ user, "entries.exercise": exercise, date: { $lte: date } }).select("entries").lean();
    const best = Math.max(0, ...past.map((workout) => workout.entries.find((entry) => entry.exercise === exercise).oneRepMax));
    if (best > 0 && oneRepMax > best) records.push({ name, oneRepMax });
  }
  return records;
};

const findWorkout = async (req) => {
  const workout = await Workout.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!workout) throw new HttpError(404, "Workout not found");
  return workout;
};

export const listWorkouts = async (req, res) => {
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(req.query.page);
  const workouts = await Workout.find({ user: req.user._id })
    .sort({ date: -1, createdAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE + 1)
    .lean();
  res.json({ workouts: workouts.slice(0, PAGE_SIZE), hasMore: workouts.length > PAGE_SIZE });
};

export const exportWorkouts = async (req, res) => {
  res.json({ workouts: await Workout.find({ user: req.user._id }).sort({ date: 1 }).lean() });
};

export const getWorkout = async (req, res) => res.json({ workout: await findWorkout(req) });

export const createWorkout = async (req, res) => {
  const data = await readWorkout(req);
  const records = await findRecords(req.user._id, data);
  const { _id } = await Workout.create({ ...data, user: req.user._id });
  res.status(201).json({ id: _id, records });
};

export const updateWorkout = async (req, res) => {
  const { entries } = await findWorkout(req);
  const data = await readWorkout(req, entries);
  await Workout.updateOne({ _id: req.params.id, user: req.user._id }, { $set: data });
  res.json({ id: req.params.id, records: [] });
};

export const deleteWorkout = async (req, res) => {
  const { deletedCount } = await Workout.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new HttpError(404, "Workout not found");
  res.json({ message: "Workout deleted" });
};
