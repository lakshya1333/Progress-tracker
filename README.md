<div align="center">

# 📈 Progress Tracker

**See how far you've come.** A full-stack GitHub analytics dashboard with streaks, goals, achievements and side-by-side comparison.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PL%2FpgSQL-4169E1?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

<img src="docs/dashboard.png" alt="Dashboard showing the demo profile" width="850">

<sub>Screenshots use the built-in demo data.</sub>

</div>

## ✨ Features

| | |
|---|---|
| 🔥 **Streaks and heatmap** | A year of contributions, current and longest streak, best day |
| 📊 **Charts** | Month by month, favourite weekdays, languages by bytes of code |
| 🏆 **Score and achievements** | A 0–100 developer score and 12 unlockable badges |
| 🎯 **Goals** | Set targets and watch the progress bars fill |
| 🕰️ **History** | A daily snapshot of stars, followers, repositories and contributions |
| ⚔️ **Compare** | Any two developers, side by side |
| 📤 **Export** | Share card (PNG), PDF report (LaTeX), Markdown and JSON |
| 🌗 **Polish** | Dark and light themes, mobile friendly, press `/` to search |

<div align="center">
<img src="docs/insights.png" alt="Score, languages and achievements" width="850">
<br><br>
<img src="docs/share-card.png" alt="Downloadable share card" width="600">
</div>

## 🚀 Quick start

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/lakshya1333/Progress-tracker.git
cd Progress-tracker

cp Backend/example.env Backend/.env     # fill in what you need (see below)

cd Frontend && npm install && npm run build
cd ../Backend && npm install && npm start
```

Open <http://127.0.0.1:3000>. To try it with no setup at all, visit `/demo`.

## ⚙️ Configuration

Each feature only needs its own settings in `Backend/.env`.

| Feature | Settings |
|---|---|
| Demo page | none |
| Search and compare users | `GITHUB_TOKEN` |
| Sign in, goals, history | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `JWT_SECRET`, PostgreSQL (`user`, `host`, `database`, `password`, `port`) |
| PDF report | `pdflatex` (for example [MiKTeX](https://miktex.org)); set `PDFLATEX_PATH` if it is not found |

<details>
<summary><b>GitHub token</b></summary>

Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with access to **Public repositories** only. No extra permissions are needed.
</details>

<details>
<summary><b>GitHub OAuth app (for sign-in)</b></summary>

Under **Settings → Developer settings → OAuth Apps**, create an app with:

- Homepage URL: `http://127.0.0.1:3000`
- Callback URL: `http://127.0.0.1:3000/auth/github/callback`

Always open the site with `127.0.0.1`, not `localhost`.
</details>

<details>
<summary><b>Database</b></summary>

Create an empty PostgreSQL 14+ database and put its details in `.env`. Tables, functions and triggers are created when the server starts.
</details>

<details>
<summary><b>Port 3000 already in use</b></summary>

Set `APP_PORT=4000` in `.env`, and use port 4000 in the OAuth URLs above.
</details>

## 🧱 How it works

```mermaid
flowchart LR
    UI[React app] -->|/api| S[Express server]
    S -->|GraphQL and REST| GH[GitHub API]
    S --> DB[(PostgreSQL)]
    S --> TEX[pdflatex]
```

- Profiles are cached for 10 minutes to stay within GitHub's rate limits.
- Only public repositories are listed.
- When a signed-in user opens their dashboard, repositories, commits and a daily snapshot are saved.

### Developer score

Each signal grows logarithmically and is capped at its target.

| Signal | Target | Points |
|---|---:|---:|
| Contributions in the last year | 1,500 | 35 |
| Longest streak (days) | 100 | 15 |
| Pull requests | 200 | 15 |
| Stars earned | 500 | 15 |
| Followers | 500 | 10 |
| Languages used | 10 | 10 |

It is a bit of fun, not a measure of how good a developer is.

## 🔌 API

| Method | Route | Description | Sign-in |
|---|---|---|:---:|
| GET | `/api/config` | Enabled features and current user | |
| GET | `/api/demo` | Sample profile | |
| GET | `/api/users/:username` | Public profile | |
| GET | `/api/report/:username.pdf` | PDF report | |
| GET | `/api/me/profile` | Your profile (`?refresh=1` skips the cache) | ✅ |
| GET | `/api/me/history` | Daily snapshots | ✅ |
| GET, POST | `/api/me/goals` | List or create goals | ✅ |
| DELETE | `/api/me/goals/:id` | Delete a goal | ✅ |
| POST | `/api/logout` | Sign out | |

## 🗂️ Project structure

```
Backend/
  index.js       server, sign-in and API routes
  scrape.js      GitHub queries
  analytics.js   streaks, score and achievements
  db.js          schema, PL/pgSQL functions and triggers
  store.js       database queries
  latex.js       PDF report
  demo.js        sample data
Frontend/src/
  pages/         Home, Dashboard, User, Compare
  components/    heatmap, charts, goals, repositories, achievements
  lib/           API client, types and exports
```

## 🛠️ Development

```bash
cd Backend && npm start        # terminal 1
cd Frontend && npm run dev     # terminal 2, open http://127.0.0.1:8080
```

Set `FRONTEND_URL=http://127.0.0.1:8080` to return to the dev server after signing in. If you change the backend port, update the proxy in `Frontend/vite.config.ts`.

## 📄 License

[MIT](LICENSE)

---

<div align="center">Built by <a href="https://github.com/lakshya1333">Lakshya Jain</a></div>
