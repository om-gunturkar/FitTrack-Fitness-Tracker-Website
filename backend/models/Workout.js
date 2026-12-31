import mongoose from "mongoose";

const entrySchema = new mongoose.Schema(
  {
    exercise: { type: String, required: true },
    name: { type: String, required: true },
    muscle: { type: String, required: true },
    equipment: { type: String, required: true },
    sets: [{ _id: false, weight: { type: Number, required: true }, reps: { type: Number, required: true } }],
    setCount: { type: Number, required: true },
    volume: { type: Number, required: true },
    oneRepMax: { type: Number, required: true },
    topReps: { type: Number, required: true },
  },
  { _id: false }
);

const workoutSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    week: { type: String, required: true },
    minutes: { type: Number, required: true },
    notes: { type: String, default: "" },
    volume: { type: Number, required: true },
    entries: [entrySchema],
  },
  { timestamps: true }
);

workoutSchema.index({ user: 1, date: -1 });

export default mongoose.model("Workout", workoutSchema);
