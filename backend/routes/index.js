import express from "express";
import { requireLogin } from "../middleware/auth.js";
import { demoLimit, loginLimit, registerLimit } from "../middleware/limits.js";
import * as auth from "../controllers/authController.js";
import * as exercises from "../controllers/exerciseController.js";
import * as routines from "../controllers/routineController.js";
import * as workouts from "../controllers/workoutController.js";
import { getStats } from "../controllers/statsController.js";

const router = express.Router();

router.post("/auth/register", registerLimit, auth.register);
router.post("/auth/login", loginLimit, auth.login);
router.post("/auth/demo", demoLimit, auth.startDemo);

router.use(requireLogin);

router.route("/auth/me").get(auth.getMe).put(auth.updateProfile).delete(loginLimit, auth.deleteAccount);
router.put("/auth/password", loginLimit, auth.changePassword);

router.route("/exercises").get(exercises.listExercises).post(exercises.createExercise);
router.route("/exercises/:id").get(exercises.getExercise).delete(exercises.deleteExercise);
router.get("/exercises/:id/next", exercises.getNextSet);

router.route("/routines").get(routines.listRoutines).post(routines.createRoutine);
router.route("/routines/:id").put(routines.updateRoutine).delete(routines.deleteRoutine);

router.get("/workouts/export", workouts.exportWorkouts);
router.route("/workouts").get(workouts.listWorkouts).post(workouts.createWorkout);
router.route("/workouts/:id").get(workouts.getWorkout).put(workouts.updateWorkout).delete(workouts.deleteWorkout);

router.get("/stats", getStats);

export default router;
