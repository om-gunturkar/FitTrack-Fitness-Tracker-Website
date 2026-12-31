import Exercise from "../models/Exercise.js";
import Routine from "../models/Routine.js";
import User from "../models/User.js";
import Workout from "../models/Workout.js";

export const removeAccount = async (user) => {
  await Promise.all([Workout.deleteMany({ user }), Routine.deleteMany({ user }), Exercise.deleteMany({ user })]);
  await User.deleteOne({ _id: user });
};
