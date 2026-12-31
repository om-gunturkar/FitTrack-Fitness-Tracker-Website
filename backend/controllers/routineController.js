import { z } from "zod";
import Routine from "../models/Routine.js";
import { HttpError } from "../middleware/errors.js";
import { getExercises } from "../services/exercises.js";

const routineSchema = z.object({
  name: z.string("Name is required").trim().min(1, "Name is required").max(60, "Name is too long"),
  exercises: z
    .array(z.object({ exercise: z.string(), sets: z.number("Choose the sets").int().min(1, "Use 1 to 10 sets").max(10, "Use 1 to 10 sets") }))
    .min(1, "Add at least one exercise")
    .max(20, "Add up to 20 exercises"),
});

const readRoutine = async (req) => {
  const data = routineSchema.parse(req.body);
  const ids = (await getExercises(req.user._id)).map(({ id }) => id);
  if (data.exercises.some(({ exercise }) => !ids.includes(exercise))) throw new HttpError(400, "Choose exercises from your list");
  return data;
};

export const listRoutines = async (req, res) => {
  res.json({ routines: await Routine.find({ user: req.user._id }).sort({ createdAt: 1 }).lean() });
};

export const createRoutine = async (req, res) => {
  const data = await readRoutine(req);
  if ((await Routine.countDocuments({ user: req.user._id })) >= 30) throw new HttpError(400, "You can have up to 30 routines");
  await Routine.create({ ...data, user: req.user._id });
  res.status(201).json({ message: "Routine saved" });
};

export const updateRoutine = async (req, res) => {
  const { matchedCount } = await Routine.updateOne({ _id: req.params.id, user: req.user._id }, { $set: await readRoutine(req) });
  if (!matchedCount) throw new HttpError(404, "Routine not found");
  res.json({ message: "Routine saved" });
};

export const deleteRoutine = async (req, res) => {
  const { deletedCount } = await Routine.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new HttpError(404, "Routine not found");
  res.json({ message: "Routine deleted" });
};
