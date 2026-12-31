import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/env.js";
import { HttpError } from "./errors.js";

const readToken = (header = "") => {
  try {
    return jwt.verify(header.replace(/^Bearer /, ""), JWT_SECRET);
  } catch {
    throw new HttpError(401, "Please log in again");
  }
};

export const requireLogin = async (req, res, next) => {
  const { id, version } = readToken(req.headers.authorization);
  const user = await User.findById(id);
  if (!user || user.tokenVersion !== version) throw new HttpError(401, "Please log in again");
  req.user = user;
  next();
};
