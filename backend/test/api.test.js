import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_SECRET ||= "test-secret";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/User.js");
const { default: Workout } = await import("../models/Workout.js");
const { addDays, weekStart } = await import("../services/dates.js");

const PASSWORD = "password1";
const TODAY = new Date().toISOString().slice(0, 10);
let memoryServer, server, baseUrl;
let counter = 0;

const call = async (method, path, token, body, headers) => {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
};

const makeUser = async () => {
  const user = await User.create({ name: "Asha", email: `asha${++counter}@example.com`, password: await bcrypt.hash(PASSWORD, 4) });
  return jwt.sign({ id: user._id, version: 0 }, process.env.JWT_SECRET);
};

const workout = (date, entries, extra) => ({
  name: "Session", date, minutes: 45,
  entries: Object.entries(entries).map(([exercise, sets]) => ({ exercise, sets: sets.map(([weight, reps]) => ({ weight, reps })) })),
  ...extra,
});

before(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: `fittrack_test_${Date.now()}` });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server?.close();
  await memoryServer?.stop();
});

test("sign up and log in", async () => {
  const body = { name: "Asha", email: "new@example.com", password: PASSWORD };
  const { status, data } = await call("POST", "/auth/register", null, { ...body, isDemo: true, weeklyGoal: 7 });
  assert.equal(status, 201);
  assert.deepEqual([data.user.isDemo, data.user.weeklyGoal, data.user.password], [false, 3, undefined]);
  assert.equal((await call("POST", "/auth/register", null, body)).status, 409);
  assert.equal((await call("POST", "/auth/login", null, { ...body, email: "NEW@example.com" })).status, 200);
  assert.equal((await call("POST", "/auth/login", null, { ...body, password: "wrong" })).status, 401);
  assert.equal((await call("POST", "/auth/login", null, { email: { $ne: null }, password: PASSWORD })).status, 400);
  assert.equal((await call("GET", "/stats")).status, 401);
});

test("saving a workout works out its numbers", async () => {
  const token = await makeUser();
  const { data } = await call("POST", "/workouts", token, workout(TODAY, { squat: [[100, 5], [100, 5]], "push-up": [[0, 20]] }));
  const { workout: saved } = (await call("GET", `/workouts/${data.id}`, token)).data;
  assert.deepEqual([saved.volume, saved.week, saved.entries[0].muscle], [1000, weekStart(TODAY), "Legs"]);
  assert.deepEqual(data.records, []);
});

test("bad workouts are refused", async () => {
  const token = await makeUser();
  const save = async (body) => (await call("POST", "/workouts", token, body)).status;
  assert.equal(await save(workout(TODAY, {})), 400);
  assert.equal(await save(workout(TODAY, { squat: [] })), 400);
  assert.equal(await save(workout(TODAY, { squat: [[-5, 5]] })), 400);
  assert.equal(await save(workout(TODAY, { squat: [[50, 2.5]] })), 400);
  assert.equal(await save(workout(TODAY, { nothing: [[50, 5]] })), 400);
  assert.equal(await save(workout(addDays(TODAY, 3), { squat: [[50, 5]] })), 400);
  assert.equal(await save(workout("2026-02-30", { squat: [[50, 5]] })), 400);
});

test("a new best is reported only when it beats an earlier one", async () => {
  const token = await makeUser();
  const save = async (days, weight) => (await call("POST", "/workouts", token, workout(addDays(TODAY, -days), { squat: [[weight, 5]] }))).data.records;
  assert.deepEqual(await save(10, 100), []);
  assert.equal((await save(5, 110))[0].name, "Squat");
  assert.deepEqual(await save(3, 105), []);
  assert.deepEqual(await save(20, 90), []);
});

test("next set comes from the latest session", async () => {
  const token = await makeUser();
  const next = async () => (await call("GET", `/exercises/bench-press/next?today=${TODAY}`, token)).data;
  assert.deepEqual(await next(), { last: null, next: null });
  await call("POST", "/workouts", token, workout(addDays(TODAY, -2), { "bench-press": [[60, 12], [60, 12]] }));
  await call("POST", "/workouts", token, workout(addDays(TODAY, -9), { "bench-press": [[80, 5]] }));
  const { last, next: suggestion } = await next();
  assert.equal(last.date, addDays(TODAY, -2));
  assert.deepEqual([suggestion.weight, suggestion.reps], [62.5, 8]);
});

test("statistics add up", async () => {
  const token = await makeUser();
  for (const [days, weight] of [[40, 100], [33, 100], [5, 120], [0, 110]]) {
    await call("POST", "/workouts", token, workout(addDays(TODAY, -days), { squat: [[weight, 5], [weight, 5]], "pull-up": [[0, 8]] }));
  }
  const { data } = await call("GET", `/stats?today=${TODAY}`, token);
  assert.equal(data.weeks.length, 12);
  assert.equal(data.weeks.reduce((sum, { volume }) => sum + volume, 0), 4300);
  assert.deepEqual(data.muscles.find(({ muscle }) => muscle === "Legs"), { muscle: "Legs", sets: 4 });
  assert.deepEqual(data.records.map(({ exercise, oneRepMax, date, sessions }) => [exercise, oneRepMax, date, sessions]), [["squat", 140, addDays(TODAY, -5), 4]]);
  assert.equal(data.calendar.days.length, 4);
  assert.match(data.insights[0].title, /Squat is up 20%/);

  const { progress } = (await call("GET", `/exercises/squat?today=${TODAY}`, token)).data;
  assert.deepEqual(progress.map(({ date }) => date), [40, 33, 5, 0].map((days) => addDays(TODAY, -days)));
});

test("custom exercises, and past workouts that outlive them", async () => {
  const token = await makeUser();
  const body = { name: "Sled push", muscle: "Legs", equipment: "Machine" };
  const { id } = (await call("POST", "/exercises", token, body)).data.exercise;
  assert.equal((await call("POST", "/exercises", token, { ...body, name: "SQUAT" })).status, 409);
  const saved = (await call("POST", "/workouts", token, workout(TODAY, { [id]: [[80, 10]] }))).data;
  assert.equal((await call("DELETE", `/exercises/${id}`, token)).status, 200);
  assert.equal((await call("PUT", `/workouts/${saved.id}`, token, workout(TODAY, { [id]: [[90, 10]] }))).status, 200);
  assert.equal((await call("GET", `/workouts/${saved.id}`, token)).data.workout.volume, 900);
});

test("people cannot reach each other's data", async () => {
  const [a, b] = [await makeUser(), await makeUser()];
  const { id } = (await call("POST", "/workouts", a, workout(TODAY, { squat: [[100, 5]] }))).data;
  const exercise = (await call("POST", "/exercises", a, { name: "Mine", muscle: "Core", equipment: "Machine" })).data.exercise.id;
  await call("POST", "/routines", a, { name: "Legs", exercises: [{ exercise: "squat", sets: 3 }] });
  const routine = (await call("GET", "/routines", a)).data.routines[0]._id;

  assert.equal((await call("GET", `/workouts/${id}`, b)).status, 404);
  assert.equal((await call("PUT", `/workouts/${id}`, b, workout(TODAY, { squat: [[1, 1]] }))).status, 404);
  assert.equal((await call("DELETE", `/workouts/${id}`, b)).status, 404);
  assert.equal((await call("DELETE", `/exercises/${exercise}`, b)).status, 404);
  assert.equal((await call("DELETE", `/routines/${routine}`, b)).status, 404);
  assert.equal((await call("PUT", `/routines/${routine}`, b, { name: "x", exercises: [{ exercise: "squat", sets: 1 }] })).status, 404);
  assert.equal((await call("POST", "/workouts", b, workout(TODAY, { [exercise]: [[1, 1]] }))).status, 400);
  assert.equal((await call("GET", "/workouts", b)).data.workouts.length, 0);
});

test("the demo has history, limits and an expiry", async () => {
  const { data } = await call("POST", "/auth/demo", null, { today: TODAY });
  const { token, user } = data;
  const stats = (await call("GET", `/stats?today=${TODAY}`, token)).data;
  assert.ok(stats.streak >= 9);
  assert.ok(stats.insights.length >= 2);
  assert.equal((await call("PUT", "/auth/password", token, { current: "x", next: "password2" })).status, 403);
  await mongoose.connection.collection("users").updateOne({ _id: new mongoose.Types.ObjectId(user._id) }, { $set: { createdAt: new Date(Date.now() - 2 * 86400000) } });
  await call("POST", "/auth/demo", null, { today: TODAY });
  assert.equal(await Workout.countDocuments({ user: user._id }), 0);
});

test("changing the password ends other sessions, and deleting removes everything", async () => {
  const token = await makeUser();
  await call("POST", "/workouts", token, workout(TODAY, { squat: [[100, 5]] }));
  const { data } = await call("PUT", "/auth/password", token, { current: PASSWORD, next: "password2" });
  assert.equal((await call("GET", "/auth/me", token)).status, 401);
  const { user } = (await call("GET", "/auth/me", data.token)).data;
  assert.equal((await call("DELETE", "/auth/me", data.token, { password: "wrong" })).status, 400);
  assert.equal((await call("DELETE", "/auth/me", data.token, { password: "password2" })).status, 200);
  assert.equal(await Workout.countDocuments({ user: user._id }), 0);
});

test("other websites are refused and repeated failed logins are blocked", async () => {
  const res = await call("GET", "/auth/me", null, undefined, { Origin: "https://evil.example" });
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  let status;
  for (let i = 0; i < 12; i++) ({ status } = await call("POST", "/auth/login", null, { email: "no@example.com", password: "wrong" }));
  assert.equal(status, 429);
});
