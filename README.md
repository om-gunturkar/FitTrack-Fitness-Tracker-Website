# FitTrack

A workout tracker that tells you what to lift next. Log your sets, and FitTrack suggests the next weight, finds lifts that are stuck and charts your progress. Built with the MERN stack.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Next set suggestions** based on your last session, lighter after a long break
- **Barbell view** that shows which plates to load on each side
- **Insights:** lifts that improved, lifts that are stuck and muscles you've skipped
- **Workout log** with a rest timer, and a draft that survives a page refresh
- **Progress charts**, best lifts, a training calendar and a weekly goal streak
- **Routines** you can start in one tap, plus your own exercises
- **CSV export** of every set
- **One-click demo** with 16 weeks of sample data
- **Light and dark mode**, designed for phones and computers

| Logging a workout | Exercise progress |
|---|---|
| ![Workout log](docs/screenshots/log.png) | ![Exercise progress](docs/screenshots/exercise.png) |

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Recharts
- **Backend:** Node.js, Express, MongoDB, Mongoose, Zod, JSON Web Tokens
- **Tests:** Node's built-in test runner

## How the numbers work

- **Estimated one-rep max:** the Epley formula, `weight × (1 + reps / 30)`, using at most 12 reps
- **Next set:** add a rep each session. At 12 reps, add weight and go back to 8
- **Insights:** the best estimate from the last 4 weeks, compared with the 4 weeks before
- **Statistics:** worked out in the database with MongoDB aggregation pipelines, in `backend/services/stats.js`

Suggestions are a general guide, not medical or coaching advice.

## Run it on your computer

You need Node.js 22 or newer and a MongoDB database.

**Backend**

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, fill in `MONGO_URI` and `JWT_SECRET`, then run:

```bash
npm run dev
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open the address it shows and choose **Try the demo**.

## Put it online

- **Backend:** set `MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production` and `FRONTEND_URL`.
- **Frontend:** set `VITE_API_URL` to the backend's address.

## Tests

```bash
cd backend
npm test
```

The first run downloads a temporary MongoDB. The tests never touch your real database.

## License

Copyright © 2026 Om Gunturkar. All rights reserved.

You may view this code, but you may not use, copy, change or share it without written permission. See [LICENSE](LICENSE).
