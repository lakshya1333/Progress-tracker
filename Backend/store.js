// All SQL lives here.
import pool from "./db.js";

async function withClient(work) {
  const client = await pool.connect();
  try {
    return await work(client);
  } finally {
    client.release();
  }
}

async function transaction(work) {
  return withClient(async (client) => {
    await client.query("BEGIN");
    try {
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}

export function upsertUser(user, publicRepos = null) {
  return withClient(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO Users (github_id, username, avatar_url, name, bio, location, company, blog,
                          public_repos, followers, following, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (github_id) DO UPDATE SET
         username = EXCLUDED.username, avatar_url = EXCLUDED.avatar_url, name = EXCLUDED.name,
         bio = EXCLUDED.bio, location = EXCLUDED.location, company = EXCLUDED.company,
         blog = EXCLUDED.blog, public_repos = COALESCE(EXCLUDED.public_repos, Users.public_repos),
         followers = EXCLUDED.followers, following = EXCLUDED.following
       RETURNING user_id, username`,
      [user.githubId, user.username, user.avatarUrl, user.name, user.bio, user.location,
       user.company, user.blog, publicRepos, user.followers, user.following, user.createdAt]
    );
    return rows[0];
  });
}

export async function findUser(userId) {
  const { rows } = await pool.query("SELECT user_id, username FROM Users WHERE user_id = $1", [userId]);
  return rows[0];
}

/** Saves repositories, commits and today's snapshot for a logged-in user. */
export async function saveProfile(userId, profile) {
  await upsertUser(profile.user, profile.totals.repos);
  await transaction(async (client) => {
    for (const repo of profile.repos) {
      const { rows } = await client.query(
        `INSERT INTO Repositories (user_id, github_repo_id, name, description, stargazers_count,
           forks_count, open_issues_count, language, size, created_at, updated_at, pushed_at, url)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (github_repo_id) DO UPDATE SET
           name = EXCLUDED.name, description = EXCLUDED.description,
           stargazers_count = EXCLUDED.stargazers_count, forks_count = EXCLUDED.forks_count,
           open_issues_count = EXCLUDED.open_issues_count, language = EXCLUDED.language,
           size = EXCLUDED.size, pushed_at = EXCLUDED.pushed_at, url = EXCLUDED.url
         RETURNING repo_id`,
        [userId, repo.githubId, repo.name, repo.description, repo.stars, repo.forks,
         repo.openIssues, repo.language, repo.size, repo.createdAt, repo.updatedAt,
         repo.pushedAt, repo.url]
      );
      const total = repo.languages.reduce((acc, l) => acc + l.bytes, 0);
      for (const language of repo.languages) {
        await client.query(
          `INSERT INTO RepositoryLanguages (repo_id, language, percentage) VALUES ($1,$2,$3)
           ON CONFLICT (repo_id, language) DO UPDATE SET percentage = EXCLUDED.percentage`,
          [rows[0].repo_id, language.name, total ? (language.bytes / total) * 100 : 0]
        );
      }
    }

    for (const commit of profile.commits) {
      await client.query(
        `INSERT INTO Commits (repo, user_id, message, url, datee)
         SELECT $1::varchar, $2::int, $3::text, $4::varchar, $5::timestamp
         WHERE NOT EXISTS (SELECT 1 FROM Commits WHERE user_id = $2::int AND url = $4::varchar)`,
        [commit.repo, userId, commit.message, commit.url, commit.date]
      );
    }

    await client.query(
      `INSERT INTO Snapshots (user_id, contributions, stars, followers, repos)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (user_id, day) DO UPDATE SET contributions = EXCLUDED.contributions,
         stars = EXCLUDED.stars, followers = EXCLUDED.followers, repos = EXCLUDED.repos`,
      [userId, profile.totals.contributions, profile.totals.stars,
       profile.user.followers, profile.totals.repos]
    );
  });
}

export async function history(userId) {
  const { rows } = await pool.query(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day, contributions, stars, followers, repos
     FROM Snapshots WHERE user_id = $1 ORDER BY day DESC LIMIT 180`,
    [userId]
  );
  return rows.reverse();
}

export async function listGoals(userId) {
  const { rows } = await pool.query(
    `SELECT m.milestone_id AS id, m.title, d.metric, d.target,
            to_char(d.due_date, 'YYYY-MM-DD') AS "dueDate"
     FROM Milestones m JOIN Milestone_Details d USING (milestone_id)
     WHERE m.user_id = $1 AND d.metric IS NOT NULL
     ORDER BY m.created_at DESC`,
    [userId]
  );
  return rows;
}

export function createGoal(userId, { title, metric, target, dueDate }) {
  return transaction(async (client) => {
    const { rows } = await client.query(
      "INSERT INTO Milestones (user_id, title) VALUES ($1,$2) RETURNING milestone_id",
      [userId, title]
    );
    await client.query(
      `INSERT INTO Milestone_Details (milestone_id, metric, target, due_date, state)
       VALUES ($1,$2,$3,$4,'open')`,
      [rows[0].milestone_id, metric, target, dueDate]
    );
    return rows[0].milestone_id;
  });
}

export async function deleteGoal(userId, goalId) {
  const result = await pool.query(
    "DELETE FROM Milestones WHERE milestone_id = $1 AND user_id = $2",
    [goalId, userId]
  );
  return result.rowCount > 0;
}
