# Progress Tracker

Track your GitHub progress: contribution heatmap, streaks, developer score, achievements,
languages, goals, progress history, side-by-side comparison and exports.

## Run it

```bash
# 1. Backend settings (skip if Backend/.env already exists)
cp Backend/example.env Backend/.env     # then fill it in

# 2. Build the web app
cd Frontend && npm install && npm run build

# 3. Start the server
cd ../Backend && npm install && npm start
```

Open http://127.0.0.1:3000 (use `127.0.0.1`, not `localhost`, so sign-in cookies work).

| You want | You need in `Backend/.env` |
|---|---|
| Demo page (`/demo`) | nothing |
| Look up and compare any username | `GITHUB_TOKEN` |
| Sign in, goals, history | OAuth client ID and secret, plus PostgreSQL |
| PDF report | MiKTeX or another `pdflatex` |

GitHub OAuth app callback URL: `http://127.0.0.1:3000/auth/github/callback`

## Developing

Run `npm start` in `Backend` and `npm run dev` in `Frontend`, then open http://127.0.0.1:8080.
To land back on the dev server after signing in, set `FRONTEND_URL=http://127.0.0.1:8080`.

## Layout

- `Backend/scrape.js` GitHub queries
- `Backend/analytics.js` streaks, score and achievements
- `Backend/db.js`, `store.js` PostgreSQL schema, functions, triggers and queries
- `Frontend/src` React, Tailwind and Recharts
