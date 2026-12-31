import { z } from "zod";
import { isDate } from "../services/dates.js";

export const date = z.string("Choose a date").refine(isDate, "Choose a valid date");

// The visitor's own date, because the server may be in another time zone
export const today = date;

export const todayQuery = z.object({ today });
