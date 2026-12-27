export interface Repo {
  githubId: number; name: string; url: string; description: string; isFork: boolean;
  stars: number; forks: number; openIssues: number; language: string | null;
  color: string | null; updatedAt: string; pushedAt: string;
}

export interface Profile {
  user: {
    username: string; name: string; avatarUrl: string; bio: string; location: string;
    company: string; blog: string; url: string; createdAt: string; followers: number; following: number;
  };
  totals: {
    contributions: number; commits: number; reviews: number; pullRequests: number;
    mergedPullRequests: number; issues: number; starred: number; repos: number;
    stars: number; forks: number;
  };
  streak: { current: number; longest: number; activeDays: number; best: { date: string | null; count: number } };
  calendar: { date: string; count: number }[];
  weekdays: { name: string; count: number }[];
  months: { month: string; count: number }[];
  languages: { name: string; color: string; bytes: number; percentage: number }[];
  repos: Repo[];
  commits: { sha: string; message: string; repo: string; url: string; date: string }[];
  score: { value: number; level: string; parts: { label: string; points: number; max: number }[] };
  achievements: {
    id: string; title: string; description: string; icon: string;
    current: number; target: number; unlocked: boolean;
  }[];
  warnings: string[];
  fetchedAt: string;
}

export interface Config {
  login: boolean;
  lookup: boolean;
  user: { user_id: number; username: string } | null;
}

export type GoalMetric = "week" | "month" | "year" | "streak" | "stars" | "followers" | "repos";

export interface Goal { id: number; title: string; metric: GoalMetric; target: number; dueDate: string | null }

export interface Snapshot { day: string; contributions: number; stars: number; followers: number; repos: number }
