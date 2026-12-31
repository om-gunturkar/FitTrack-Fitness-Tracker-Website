const DAY = 24 * 60 * 60 * 1000;

const parse = (date) => new Date(`${date}T00:00:00Z`);

export const addDays = (date, days) => new Date(parse(date).getTime() + days * DAY).toISOString().slice(0, 10);

export const daysBetween = (from, to) => Math.round((parse(to) - parse(from)) / DAY);

export const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value).getTime()) && addDays(value, 0) === value;

export const weekStart = (date) => addDays(date, -((parse(date).getUTCDay() + 6) % 7));
