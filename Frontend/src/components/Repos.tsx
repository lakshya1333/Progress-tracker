import { useState } from "react";
import { CircleDot, GitFork, Star } from "lucide-react";
import type { Repo } from "../lib/types";
import { timeAgo } from "../lib/format";
import Card from "./Card";

const SORTS = {
  stars: (a: Repo, b: Repo) => b.stars - a.stars,
  recent: (a: Repo, b: Repo) => b.pushedAt.localeCompare(a.pushedAt),
  name: (a: Repo, b: Repo) => a.name.localeCompare(b.name),
};

export default function Repos({ repos }: { repos: Repo[] }) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("stars");
  const [shown, setShown] = useState(9);

  const languages = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort() as string[];
  const found = repos
    .filter((r) => !language || r.language === language)
    .filter((r) => `${r.name} ${r.description}`.toLowerCase().includes(query.toLowerCase()))
    .sort(SORTS[sort]);
  const control = "rounded-lg border bg-background px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <Card
      title="Repositories" subtitle={`${found.length} shown of ${repos.length}`}
      action={
        <div className="flex flex-wrap gap-2">
          <input className={control} placeholder="Filter…" aria-label="Filter repositories"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className={control} aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">All languages</option>
            {languages.map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className={control} aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}>
            <option value="stars">Most stars</option>
            <option value="recent">Recently pushed</option>
            <option value="name">Name</option>
          </select>
        </div>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {found.slice(0, shown).map((repo) => (
          <li key={repo.githubId}>
            <a href={repo.url} target="_blank" rel="noreferrer"
              className="flex h-full flex-col gap-2 rounded-xl border p-4 transition hover:-translate-y-0.5 hover:border-emerald-500/60">
              <span className="truncate font-medium">
                {repo.name}
                {repo.isFork && <span className="ml-2 text-xs text-muted-foreground">fork</span>}
              </span>
              <span className="line-clamp-2 flex-1 text-sm text-muted-foreground">{repo.description || "No description"}</span>
              <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {repo.language && (
                  <span className="flex items-center gap-1">
                    <i className="h-2 w-2 rounded-full" style={{ background: repo.color ?? "#8b949e" }} />{repo.language}
                  </span>
                )}
                <span className="flex items-center gap-1"><Star className="h-3 w-3" />{repo.stars}</span>
                <span className="flex items-center gap-1"><GitFork className="h-3 w-3" />{repo.forks}</span>
                <span className="flex items-center gap-1"><CircleDot className="h-3 w-3" />{repo.openIssues}</span>
                <span className="ml-auto">{timeAgo(repo.pushedAt)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      {!found.length && <p className="text-sm text-muted-foreground">Nothing matches.</p>}
      {found.length > shown && (
        <button className="mt-4 w-full rounded-lg border py-2 text-sm hover:bg-muted" onClick={() => setShown(shown + 9)}>
          Show more
        </button>
      )}
    </Card>
  );
}
