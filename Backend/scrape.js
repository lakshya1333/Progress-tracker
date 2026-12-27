// Everything that talks to GitHub lives here.
import "./env.js";
import { Octokit } from "@octokit/rest";

const PROFILE_QUERY = `
query ($login: String!, $cursor: String) {
  user(login: $login) {
    databaseId login name avatarUrl bio location company websiteUrl createdAt url
    followers { totalCount }
    following { totalCount }
    starredRepositories { totalCount }
    pullRequests { totalCount }
    mergedPullRequests: pullRequests(states: MERGED) { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, privacy: PUBLIC,
                 orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        databaseId name url description isFork stargazerCount forkCount diskUsage
        createdAt updatedAt pushedAt
        issues(states: OPEN) { totalCount }
        primaryLanguage { name color }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

export class GitHubError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

const clientFor = (token) => new Octokit({ auth: token, request: { timeout: 20000 } });

async function queryUser(octokit, login, cursor, warnings) {
  try {
    const { user } = await octokit.graphql(PROFILE_QUERY, { login, cursor });
    return user;
  } catch (error) {
    // Some token types may not read every field. Keep whatever did come back.
    if (error.data?.user?.repositories && error.data.user.contributionsCollection) {
      warnings.add("GitHub did not share every field with this token.");
      return error.data.user;
    }
    const type = error.errors?.[0]?.type;
    if (type === "NOT_FOUND") throw new GitHubError(`No GitHub user called "${login}".`, 404);
    if (type === "RATE_LIMITED" || error.status === 429) {
      throw new GitHubError("GitHub rate limit reached. Try again in a few minutes.", 429);
    }
    if (error.status === 401) throw new GitHubError("GitHub rejected the access token.", 502);
    throw new GitHubError(`GitHub request failed: ${error.message}`);
  }
}

async function fetchCommits(octokit, login, warnings) {
  try {
    const { data } = await octokit.rest.search.commits({
      q: `author:${login}`,
      sort: "author-date",
      order: "desc",
      per_page: 50,
    });
    return data.items
      .filter((item) => !item.repository.private)
      .map((item) => ({
        sha: item.sha,
        message: item.commit.message.split("\n")[0],
        repo: item.repository.full_name,
        url: item.html_url,
        date: item.commit.author.date,
      }));
  } catch (error) {
    warnings.add("Recent commits could not be loaded.");
    console.error("Commit search failed:", error.message);
    return [];
  }
}

/** Raw, normalised data for one GitHub user (public repositories only). */
export async function fetchGitHubData(login, token) {
  const octokit = clientFor(token);
  const warnings = new Set();

  const first = await queryUser(octokit, login, null, warnings);
  if (!first) throw new GitHubError(`No GitHub user called "${login}".`, 404);

  const nodes = [...first.repositories.nodes];
  let page = first.repositories.pageInfo;
  for (let i = 1; i < 3 && page.hasNextPage; i++) {
    const next = await queryUser(octokit, login, page.endCursor, warnings);
    nodes.push(...next.repositories.nodes);
    page = next.repositories.pageInfo;
  }
  if (page.hasNextPage) warnings.add("Only the 300 most starred repositories are counted.");

  const contributions = first.contributionsCollection;

  return {
    user: {
      githubId: first.databaseId,
      username: first.login,
      name: first.name || first.login,
      avatarUrl: first.avatarUrl,
      bio: first.bio || "",
      location: first.location || "",
      company: first.company || "",
      blog: first.websiteUrl || "",
      url: first.url,
      createdAt: first.createdAt,
      followers: first.followers?.totalCount ?? 0,
      following: first.following?.totalCount ?? 0,
    },
    counts: {
      contributions: contributions.contributionCalendar.totalContributions,
      commits: contributions.totalCommitContributions,
      reviews: contributions.totalPullRequestReviewContributions,
      pullRequests: first.pullRequests?.totalCount ?? 0,
      mergedPullRequests: first.mergedPullRequests?.totalCount ?? 0,
      issues: first.issues?.totalCount ?? 0,
      starred: first.starredRepositories?.totalCount ?? 0,
      repos: first.repositories.totalCount,
    },
    calendar: contributions.contributionCalendar.weeks.flatMap((week) =>
      week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount }))
    ),
    repos: nodes.filter(Boolean).map((repo) => ({
      githubId: repo.databaseId,
      name: repo.name,
      url: repo.url,
      description: repo.description || "",
      isFork: repo.isFork,
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      openIssues: repo.issues?.totalCount ?? 0,
      size: repo.diskUsage ?? 0,
      language: repo.primaryLanguage?.name ?? null,
      color: repo.primaryLanguage?.color ?? null,
      languages: (repo.languages?.edges ?? []).map((edge) => ({
        name: edge.node.name,
        color: edge.node.color,
        bytes: edge.size,
      })),
      createdAt: repo.createdAt,
      updatedAt: repo.updatedAt,
      pushedAt: repo.pushedAt,
    })),
    commits: await fetchCommits(octokit, first.login, warnings),
    warnings: [...warnings],
  };
}
