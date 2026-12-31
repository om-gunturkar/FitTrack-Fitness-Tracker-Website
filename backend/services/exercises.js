import Exercise from "../models/Exercise.js";
import { EXERCISES } from "../config/exercises.js";

export const getExercises = async (userId) => {
  const custom = await Exercise.find({ user: userId }).sort({ name: 1 }).lean();
  return [
    ...EXERCISES,
    ...custom.map(({ _id, name, muscle, equipment }) => ({ id: String(_id), name, muscle, equipment, isCustom: true })),
  ];
};
