import mongoose from "mongoose";
import { EQUIPMENT, MUSCLES } from "../config/exercises.js";

const exerciseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  muscle: { type: String, enum: MUSCLES, required: true },
  equipment: { type: String, enum: EQUIPMENT, required: true },
});

export default mongoose.model("Exercise", exerciseSchema);
