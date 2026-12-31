import mongoose from "mongoose";

const routineSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    exercises: [{ _id: false, exercise: { type: String, required: true }, sets: { type: Number, required: true } }],
  },
  { timestamps: true }
);

export default mongoose.model("Routine", routineSchema);
