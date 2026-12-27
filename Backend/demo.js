// Made-up data so the dashboard can be tried without any GitHub or database setup.
import { buildProfile } from "./analytics.js";

export function demoProfile() {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const day = 86400000;
  const today = new Date();
  const start = today.getTime() - 364 * day;
  const iso = (t) => new Date(t).toISOString();

  const calendar = Array.from({ length: 365 }, (_, i) => {
    const date = iso(start + i * day).slice(0, 10);
    const busy = i > 340 || random() > 0.34;
    return { date, count: busy ? 1 + Math.floor(random() ** 3 * 22) : 0 };
  });

  const langs = {
    TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Java: "#b07219",
    "C++": "#f34b7d", CSS: "#563d7c",
  };
  const names = ["progress-tracker", "pixel-engine", "chat-rooms", "algo-visualizer", "campus-maps",
    "ml-playground", "dotfiles", "snake-ai", "notes-api"];
  const repos = names.map((name, i) => {
    const language = Object.keys(langs)[i % 6];
    return {
      githubId: i + 1, name, url: "https://github.com", isFork: i === 6,
      description: `Sample project number ${i + 1}, here to show how a repository looks.`,
      stars: Math.floor(random() ** 2 * 80), forks: Math.floor(random() * 12),
      openIssues: Math.floor(random() * 5), size: 1000, language, color: langs[language],
      languages: [{ name: language, color: langs[language], bytes: Math.floor(random() * 90000) + 5000 }],
      createdAt: iso(start), updatedAt: iso(today - i * 6 * day), pushedAt: iso(today - i * 6 * day),
    };
  });

  const messages = ["Add dark mode", "Fix login redirect", "Speed up dashboard query",
    "Write tests for streaks", "Refactor API layer", "Update README"];
  const commits = Array.from({ length: 24 }, (_, i) => ({
    sha: String(i), message: messages[i % messages.length], repo: `demo-dev/${names[i % 4]}`,
    url: "https://github.com", date: iso(today - i * 0.8 * day),
  }));

  const contributions = calendar.reduce((acc, d) => acc + d.count, 0);
  return buildProfile({
    user: {
      githubId: 0, username: "demo-dev", name: "Demo Developer",
      avatarUrl: "", bio: "Sample profile. Every number on this page is made up.",
      location: "Internet", company: "", blog: "", url: "https://github.com",
      createdAt: "2021-08-01T00:00:00Z", followers: 64, following: 31,
    },
    counts: { contributions, commits: Math.round(contributions * 0.8), reviews: 23,
      pullRequests: 87, mergedPullRequests: 71, issues: 34, starred: 190, repos: repos.length },
    calendar, repos, commits, warnings: [],
  });
}
