import "./env.js";
import crypto from "crypto";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import session from "express-session";
import cookieParser from "cookie-parser";
import passport from "passport";
import { Strategy as GitHubStrategy } from "passport-github2";
import jwt from "jsonwebtoken";
import { initializeDB, isDatabaseReady } from "./db.js";
import * as store from "./store.js";
import { fetchGitHubData, GitHubError } from "./scrape.js";
import { buildProfile } from "./analytics.js";
import { demoProfile } from "./demo.js";
import { compilePdf } from "./latex.js";

// Hosts such as Render set PORT. Windows ignores letter case, so there it would read the database `port`.
const port =
  Number(process.env.APP_PORT || (process.platform !== "win32" && process.env.PORT)) || 3000;
const host = process.env.APP_HOST || "127.0.0.1";
const appUrl = process.env.APP_URL || `http://127.0.0.1:${port}`;
const frontendUrl = process.env.FRONTEND_URL || appUrl;
const secureCookies = appUrl.startsWith("https://");

const randomSecret = () => crypto.randomBytes(32).toString("hex");
if (!process.env.JWT_SECRET) console.warn("JWT_SECRET is not set: logins end when the server restarts.");
const JWT_SECRET = process.env.JWT_SECRET || randomSecret();

await initializeDB();

const oauthReady = () =>
  Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && isDatabaseReady());

// GitHub access tokens of logged-in users, kept in memory only.
const userTokens = new Map();

// ---------- profile loading with a small cache ----------
const cache = new Map();
const CACHE_MS = 10 * 60 * 1000;

async function loadProfile(username, token, { fresh = false } = {}) {
  if (!token) throw new GitHubError("Set GITHUB_TOKEN in Backend/.env to look people up.", 503);
  const key = username.toLowerCase();
  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.profile;

  const profile = buildProfile(await fetchGitHubData(username, token));
  cache.delete(key);
  cache.set(key, { at: Date.now(), profile });
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  return profile;
}

// ---------- app ----------
const app = express();
app.disable("x-powered-by");
if (secureCookies) app.set("trust proxy", 1); // behind the host's HTTPS proxy
app.use(cookieParser());
app.use(express.json({ limit: "20kb" }));
app.use(session({
  secret: process.env.SESSION_SECRET || randomSecret(),
  resave: false,
  saveUninitialized: false,
  cookie: { secure: secureCookies, sameSite: "lax", maxAge: 10 * 60 * 1000 },
}));
app.use(passport.initialize());

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: `${appUrl}/auth/github/callback`,
      state: true,
    },
    async (accessToken, _refreshToken, profile, done) => {
      try {
        const json = profile._json;
        const user = await store.upsertUser({
          githubId: Number(profile.id),
          username: profile.username,
          avatarUrl: json.avatar_url,
          name: json.name || profile.username,
          bio: json.bio || "",
          location: json.location || "",
          company: json.company || "",
          blog: json.blog || "",
          followers: json.followers,
          following: json.following,
          createdAt: json.created_at,
        }, json.public_repos);
        userTokens.set(user.user_id, accessToken);
        done(null, user);
      } catch (error) {
        done(error);
      }
    }
  ));
}

app.get("/auth/github", (req, res, next) => {
  if (!oauthReady()) return res.redirect(`${frontendUrl}/?error=login-unavailable`);
  passport.authenticate("github", { scope: ["read:user"], session: false })(req, res, next);
});

app.get("/auth/github/callback", (req, res, next) => {
  if (!oauthReady()) return res.redirect(`${frontendUrl}/?error=login-unavailable`);
  passport.authenticate("github", { session: false }, (error, user) => {
    if (error || !user) {
      console.error("Login failed:", error?.message || "cancelled");
      return res.redirect(`${frontendUrl}/?error=login-failed`);
    }
    const token = jwt.sign({ userId: user.user_id }, JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, {
      httpOnly: true, secure: secureCookies, sameSite: "lax", maxAge: 7 * 24 * 3600 * 1000,
    });
    res.redirect(`${frontendUrl}/dashboard`);
  })(req, res, next);
});

// ---------- API ----------
const api = express.Router();

/** Wraps async handlers so that every error becomes a JSON reply. */
const route = (handler) => (req, res, next) => handler(req, res).catch(next);

const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();
const limit = (req, res, next) => {
  const count = (hits.get(req.ip) ?? 0) + 1;
  hits.set(req.ip, count);
  if (count > 40) return res.status(429).json({ error: "Too many requests. Wait a minute." });
  next();
};

async function currentUser(req) {
  if (!req.cookies.token || !isDatabaseReady()) return null;
  try {
    const { userId } = jwt.verify(req.cookies.token, JWT_SECRET);
    return (await store.findUser(userId)) ?? null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) return null;
    throw error;
  }
}

const requireUser = (req, res, next) =>
  currentUser(req)
    .then((user) => {
      if (!user) return res.status(401).json({ error: "Please sign in." });
      req.user = user;
      next();
    })
    .catch(next);

const USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

api.get("/config", route(async (req, res) => {
  res.json({
    login: oauthReady(),
    lookup: Boolean(process.env.GITHUB_TOKEN),
    user: await currentUser(req),
  });
}));

api.get("/demo", (_req, res) => res.json(demoProfile()));

api.get("/users/:username", limit, route(async (req, res) => {
  const { username } = req.params;
  if (!USERNAME.test(username)) return res.status(400).json({ error: "That is not a GitHub username." });
  const profile = await loadProfile(username, process.env.GITHUB_TOKEN);
  console.log(`Lookup: ${profile.user.username}`);
  res.json(profile);
}));

api.get("/me/profile", limit, requireUser, route(async (req, res) => {
  const fresh = req.query.refresh === "1";
  const token = userTokens.get(req.user.user_id) || process.env.GITHUB_TOKEN;
  const profile = await loadProfile(req.user.username, token, { fresh });
  try {
    await store.saveProfile(req.user.user_id, profile);
  } catch (error) {
    console.error("Could not save profile:", error.message);
  }
  res.json(profile);
}));

api.get("/me/history", requireUser, route(async (req, res) => {
  res.json(await store.history(req.user.user_id));
}));

api.get("/me/goals", requireUser, route(async (req, res) => {
  res.json(await store.listGoals(req.user.user_id));
}));

const METRICS = ["week", "month", "year", "streak", "stars", "followers", "repos"];

api.post("/me/goals", requireUser, route(async (req, res) => {
  const title = String(req.body.title ?? "").trim().slice(0, 120);
  const target = Number(req.body.target);
  const { metric } = req.body;
  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(req.body.dueDate) ? req.body.dueDate : null;
  if (!title || !METRICS.includes(metric) || !Number.isInteger(target) || target < 1 || target > 1e6) {
    return res.status(400).json({ error: "A goal needs a title, a metric and a whole-number target." });
  }
  res.status(201).json({ id: await store.createGoal(req.user.user_id, { title, metric, target, dueDate }) });
}));

api.delete("/me/goals/:id", requireUser, route(async (req, res) => {
  const id = Number(req.params.id);
  const removed = Number.isInteger(id) && (await store.deleteGoal(req.user.user_id, id));
  res.status(removed ? 204 : 404).end();
}));

api.get("/report/:who.pdf", limit, route(async (req, res) => {
  const { who } = req.params;
  if (!USERNAME.test(who)) return res.status(400).json({ error: "That is not a GitHub username." });
  const profile = who === "demo-dev" ? demoProfile() : await loadProfile(who, process.env.GITHUB_TOKEN);
  try {
    const pdf = await compilePdf(profile);
    res.attachment(`${who}-report.pdf`).send(pdf);
  } catch (error) {
    console.error("LaTeX failed:", error.message);
    res.status(501).json({ error: "Could not build the PDF. Is pdflatex (MiKTeX) installed?" });
  }
}));

api.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.status(204).end();
});

api.use((_req, res) => res.status(404).json({ error: "Not found" }));
api.use((error, _req, res, _next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error.message);
  res.status(status).json({ error: status === 500 ? "Something went wrong on the server." : error.message });
});
app.use("/api", api);

// ---------- built frontend ----------
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../Frontend/dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(port, host, () => console.log(`Server running on ${appUrl}`));
