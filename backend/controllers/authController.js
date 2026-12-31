import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/env.js";
import { HttpError } from "../middleware/errors.js";
import { removeAccount } from "../services/accounts.js";
import { createDemoUser } from "../services/demo.js";
import { today } from "./schemas.js";

const name = z.string("Name is required").trim().min(1, "Name is required").max(60, "Name is too long");
const email = z.string("Email is required").trim().toLowerCase().pipe(z.email("Enter a valid email"));
const password = z
  .string("Password is required")
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long");
const typedPassword = z.string("Password is required").min(1, "Password is required");

const createToken = (user) => jwt.sign({ id: user._id, version: user.tokenVersion }, JWT_SECRET, { expiresIn: "7d" });

const toProfile = ({ _id, name, email, weeklyGoal, isDemo }) => ({ _id, name, email, weeklyGoal, isDemo });

const toSession = (user) => ({ token: createToken(user), user: toProfile(user) });

const checkPassword = async (id, value, message) => {
  const user = await User.findById(id).select("+password");
  if (!(await bcrypt.compare(value, user.password))) throw new HttpError(400, message);
  return user;
};

const blockDemo = ({ isDemo }) => {
  if (isDemo) throw new HttpError(403, "This isn't available in the demo. Create a free account to use it.");
};

export const register = async (req, res) => {
  const data = z.object({ name, email, password }).parse(req.body);
  const taken = new HttpError(409, "An account with this email already exists");
  if (await User.exists({ email: data.email })) throw taken;
  try {
    res.status(201).json(toSession(await User.create({ ...data, password: await bcrypt.hash(data.password, 10) })));
  } catch (err) {
    throw err.code === 11000 ? taken : err;
  }
};

export const login = async (req, res) => {
  const data = z.object({ email, password: typedPassword }).parse(req.body);
  const user = await User.findOne({ email: data.email }).select("+password");
  if (!user || !(await bcrypt.compare(data.password, user.password))) {
    throw new HttpError(401, "Email or password is incorrect");
  }
  res.json(toSession(user));
};

export const startDemo = async (req, res) => {
  const data = z.object({ today }).parse(req.body);
  res.status(201).json(toSession(await createDemoUser(data.today)));
};

export const getMe = async (req, res) => res.json({ user: toProfile(req.user) });

export const updateProfile = async (req, res) => {
  const goal = z.number("Choose a weekly goal").int().min(1, "Choose 1 to 7 workouts").max(7, "Choose 1 to 7 workouts");
  req.user.set(z.object({ name, weeklyGoal: goal }).parse(req.body));
  await req.user.save();
  res.json({ user: toProfile(req.user) });
};

export const changePassword = async (req, res) => {
  blockDemo(req.user);
  const data = z.object({ current: typedPassword, next: password }).parse(req.body);
  const user = await checkPassword(req.user._id, data.current, "Current password is incorrect");
  user.password = await bcrypt.hash(data.next, 10);
  user.tokenVersion += 1;
  await user.save();
  res.json({ token: createToken(user) });
};

export const deleteAccount = async (req, res) => {
  blockDemo(req.user);
  const data = z.object({ password: typedPassword }).parse(req.body);
  await checkPassword(req.user._id, data.password, "Password is incorrect");
  await removeAccount(req.user._id);
  res.json({ message: "Your account was deleted" });
};
