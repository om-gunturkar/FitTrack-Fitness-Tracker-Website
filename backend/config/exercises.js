export const MUSCLES = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core"];
export const EQUIPMENT = ["Barbell", "Dumbbell", "Machine", "Bodyweight"];

const LIST = {
  Chest: [["Bench press", "Barbell"], ["Incline dumbbell press", "Dumbbell"], ["Chest fly machine", "Machine"], ["Push-up", "Bodyweight"], ["Dip", "Bodyweight"]],
  Back: [["Deadlift", "Barbell"], ["Barbell row", "Barbell"], ["Lat pulldown", "Machine"], ["Seated cable row", "Machine"], ["One-arm dumbbell row", "Dumbbell"], ["Pull-up", "Bodyweight"]],
  Legs: [["Squat", "Barbell"], ["Romanian deadlift", "Barbell"], ["Leg press", "Machine"], ["Leg curl", "Machine"], ["Leg extension", "Machine"], ["Walking lunge", "Dumbbell"], ["Calf raise", "Machine"]],
  Shoulders: [["Overhead press", "Barbell"], ["Dumbbell shoulder press", "Dumbbell"], ["Lateral raise", "Dumbbell"], ["Face pull", "Machine"]],
  Arms: [["Barbell curl", "Barbell"], ["Dumbbell curl", "Dumbbell"], ["Hammer curl", "Dumbbell"], ["Triceps pushdown", "Machine"], ["Skull crusher", "Barbell"]],
  Core: [["Hanging leg raise", "Bodyweight"], ["Cable crunch", "Machine"], ["Sit-up", "Bodyweight"], ["Russian twist", "Dumbbell"]],
};

export const EXERCISES = Object.entries(LIST).flatMap(([muscle, items]) =>
  items.map(([name, equipment]) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, "-"), name, muscle, equipment }))
);
