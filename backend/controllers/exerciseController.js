import { z } from "zod";
import Exercise from "../models/Exercise.js";
import Workout from "../models/Workout.js";
import { EQUIPMENT, MUSCLES } from "../config/exercises.js";
import { HttpError } from "../middleware/errors.js";
import { daysBetween } from "../services/dates.js";
import { getExercises } from "../services/exercises.js";
import { getProgress } from "../services/stats.js";
import { suggestNext } from "../services/training.js";
import { todayQuery } from "./schemas.js";

const exerciseSchema = z.object({
  name: z.string("Name is required").trim().min(2, "Name is required").max(60, "Name is too long"),
  muscle: z.enum(MUSCLES, "Choose a muscle group"),
  equipment: z.enum(EQUIPMENT, "Choose the equipment"),
});

const findLast = async (user, exercise) => {
  const workout = await Workout.findOne({ user, "entries.exercise": exercise }).sort({ date: -1, createdAt: -1 }).lean();
  return workout && { date: workout.date, ...workout.entries.find((entry) => entry.exercise === exercise) };
};

const withNext = (last, today) => ({
  last: last && { date: last.date, sets: last.sets },
  next: last ? suggestNext(last, daysBetween(last.date, today)) : null,
});

export const listExercises = async (req, res) => res.json({ exercises: await getExercises(req.user._id) });

export const createExercise = async (req, res) => {
  const data = exerciseSchema.parse(req.body);
  const existing = await getExercises(req.user._id);
  if (existing.some(({ name }) => name.toLowerCase() === data.name.toLowerCase())) {
    throw new HttpError(409, "You already have an exercise with this name");
  }
  if (existing.filter(({ isCustom }) => isCustom).length >= 100) throw new HttpError(400, "You can add up to 100 exercises");
  const { _id } = await Exercise.create({ ...data, user: req.user._id });
  res.status(201).json({ exercise: { ...data, id: String(_id), isCustom: true } });
};

export const deleteExercise = async (req, res) => {
  const { deletedCount } = await Exercise.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new HttpError(404, "Exercise not found");
  res.json({ message: "Exercise deleted. Past workouts keep it." });
};

export const getExercise = async (req, res) => {
  const { today } = todayQuery.parse(req.query);
  const { id } = req.params;
  const exercise = (await getExercises(req.user._id)).find((item) => item.id === id);
  if (!exercise) throw new HttpError(404, "Exercise not found");
  const [last, progress] = await Promise.all([findLast(req.user._id, id), getProgress(req.user._id, id)]);
  res.json({ exercise, progress, ...withNext(last, today) });
};

export const getNextSet = async (req, res) => {
  const { today } = todayQuery.parse(req.query);
  res.json(withNext(await findLast(req.user._id, req.params.id), today));
};
