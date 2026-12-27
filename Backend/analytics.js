// Pure functions: raw GitHub data in, dashboard numbers out.

export function streaks(calendar) {
  let longest = 0;
  let run = 0;
  let activeDays = 0;
  let best = { date: null, count: 0 };

  for (const day of calendar) {
    if (day.count > 0) {
      run += 1;
      activeDays += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
    if (day.count > best.count) best = { date: day.date, count: day.count };
  }

  // A day with nothing yet (today) should not break the current streak.
  let i = calendar.length - 1;
  if (i >= 0 && calendar[i].count === 0) i -= 1;
  let current = 0;
  while (i >= 0 && calendar[i].count > 0) {
    current += 1;
    i -= 1;
  }

  return { current, longest, activeDays, best };
}

export function weekdayTotals(calendar) {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const totals = new Array(7).fill(0);
  for (const day of calendar) totals[new Date(`${day.date}T00:00:00Z`).getUTCDay()] += day.count;
  return names.map((name, i) => ({ name, count: totals[i] }));
}

export function monthTotals(calendar) {
  const totals = new Map();
  for (const day of calendar) {
    const month = day.date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + day.count);
  }
  return [...totals].map(([month, count]) => ({ month, count }));
}

/** Share of code by bytes, across the user's own (non-fork) repositories. */
export function languageShare(repos) {
  const totals = new Map();
  for (const repo of repos) {
    if (repo.isFork) continue;
    for (const { name, color, bytes } of repo.languages) {
      const entry = totals.get(name) ?? { name, color: color || "#8b949e", bytes: 0 };
      entry.bytes += bytes;
      totals.set(name, entry);
    }
  }
  const all = [...totals.values()].sort((a, b) => b.bytes - a.bytes);
  const sum = all.reduce((acc, l) => acc + l.bytes, 0);
  return all.map((l) => ({ ...l, percentage: sum ? +((l.bytes / sum) * 100).toFixed(1) : 0 }));
}

// Each part grows logarithmically: early progress counts, huge numbers do not dominate.
const SCORE_PARTS = [
  { label: "Contributions this year", key: "contributions", target: 1500, max: 35 },
  { label: "Longest streak", key: "longest", target: 100, max: 15 },
  { label: "Pull requests", key: "pullRequests", target: 200, max: 15 },
  { label: "Stars earned", key: "stars", target: 500, max: 15 },
  { label: "Followers", key: "followers", target: 500, max: 10 },
  { label: "Languages used", key: "languages", target: 10, max: 10 },
];
const LEVELS = [[80, "Legend"], [65, "Elite"], [50, "Pro"], [35, "Builder"], [18, "Explorer"], [0, "Rookie"]];

export function developerScore(metrics) {
  const parts = SCORE_PARTS.map(({ label, key, target, max }) => {
    const ratio = Math.min(1, Math.log1p(metrics[key]) / Math.log1p(target));
    return { label, points: Math.round(ratio * max), max };
  });
  const value = parts.reduce((acc, p) => acc + p.points, 0);
  return { value, level: LEVELS.find(([min]) => value >= min)[1], parts };
}

const BADGES = [
  ["streak7", "On Fire", "7 day streak", "flame", "longest", 7],
  ["streak30", "Unstoppable", "30 day streak", "zap", "longest", 30],
  ["contrib100", "Warming Up", "100 contributions in a year", "activity", "contributions", 100],
  ["contrib1000", "Machine", "1,000 contributions in a year", "rocket", "contributions", 1000],
  ["stars10", "Rising Star", "Earn 10 stars", "star", "stars", 10],
  ["stars100", "Superstar", "Earn 100 stars", "sparkles", "stars", 100],
  ["polyglot", "Polyglot", "Code in 5 languages", "languages", "languages", 5],
  ["pr10", "Collaborator", "Open 10 pull requests", "git-pull-request", "pullRequests", 10],
  ["pr100", "Merge Master", "Merge 100 pull requests", "git-merge", "mergedPullRequests", 100],
  ["repos20", "Builder", "20 public repositories", "boxes", "repos", 20],
  ["followers50", "Influencer", "50 followers", "users", "followers", 50],
  ["bigday", "Beast Mode", "20 contributions in one day", "trophy", "bestDay", 20],
];

export function buildProfile(data) {
  const streak = streaks(data.calendar);
  const languages = languageShare(data.repos);
  const stars = data.repos.reduce((acc, r) => acc + r.stars, 0);
  const forks = data.repos.reduce((acc, r) => acc + r.forks, 0);
  const totals = { ...data.counts, stars, forks };

  const metrics = {
    ...totals,
    longest: streak.longest,
    bestDay: streak.best.count,
    languages: languages.length,
    followers: data.user.followers,
  };

  return {
    user: data.user,
    totals,
    streak,
    calendar: data.calendar,
    weekdays: weekdayTotals(data.calendar),
    months: monthTotals(data.calendar),
    languages,
    repos: data.repos,
    commits: data.commits,
    score: developerScore(metrics),
    achievements: BADGES.map(([id, title, description, icon, key, target]) => ({
      id, title, description, icon, target,
      current: Math.min(metrics[key], target),
      unlocked: metrics[key] >= target,
    })),
    warnings: data.warnings,
    fetchedAt: new Date().toISOString(),
  };
}
