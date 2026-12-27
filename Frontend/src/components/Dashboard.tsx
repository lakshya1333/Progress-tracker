import { useState, type ReactNode } from "react";
import { Building2, Calendar, Download, FileCode, FileImage, FileText, Flame, GitCommit, GitPullRequest, Link as LinkIcon, MapPin, Star, Trophy, CircleDot, FolderGit2 } from "lucide-react";
import { toast } from "sonner";
import type { Profile } from "../lib/types";
import { download, downloadCard, markdown, number, safeUrl, shortDate, timeAgo } from "../lib/format";
import Card from "./Card";
import Heatmap from "./Heatmap";
import { LanguageDonut, MonthlyChart, WeekdayChart } from "./Charts";
import Repos from "./Repos";
import Achievements from "./Achievements";

function Stat({ icon, label, value, note }: { icon: ReactNode; label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border bg-card/80 p-4 transition hover:-translate-y-0.5 hover:border-emerald-500/50">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        {label}<span className="text-emerald-500">{icon}</span>
      </div>
      <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function Score({ score }: { score: Profile["score"] }) {
  const radius = 52;
  const length = 2 * Math.PI * radius;
  return (
    <Card title="Developer score" subtitle="Six public signals, growing logarithmically">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 120 120" className="-rotate-90" aria-hidden>
            <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" className="stroke-muted" />
            <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" strokeLinecap="round"
              className="stroke-emerald-500" strokeDasharray={length} strokeDashoffset={length * (1 - score.value / 100)} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold">{score.value}</span>
            <span className="text-xs font-medium text-emerald-500">{score.level}</span>
          </div>
        </div>
        <ul className="min-w-[200px] flex-1 space-y-1.5 text-xs">
          {score.parts.map((p) => (
            <li key={p.label}>
              <div className="flex justify-between"><span>{p.label}</span><span className="text-muted-foreground">{p.points}/{p.max}</span></div>
              <div className="h-1 rounded bg-muted"><div className="h-1 rounded bg-emerald-500" style={{ width: `${(p.points / p.max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function ExportMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const { username } = profile.user;

  const pdf = async () => {
    const id = toast.loading("Building PDF…");
    try {
      const response = await fetch(`/api/report/${username}.pdf`);
      if (!response.ok) throw new Error((await response.json()).error);
      const url = URL.createObjectURL(await response.blob());
      Object.assign(document.createElement("a"), { href: url, download: `${username}-report.pdf` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("PDF downloaded", { id });
    } catch (error) {
      toast.error((error as Error).message || "Could not build the PDF", { id });
    }
  };

  const items = [
    { label: "Share card (PNG)", icon: FileImage, run: () => downloadCard(profile) },
    { label: "PDF report (LaTeX)", icon: FileText, run: pdf },
    { label: "Markdown", icon: FileText, run: () => download(`${username}.md`, markdown(profile), "text/markdown") },
    { label: "Raw data (JSON)", icon: FileCode, run: () => download(`${username}.json`, JSON.stringify(profile, null, 2), "application/json") },
  ];

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
        <Download className="h-4 w-4" /> Export
      </button>
      {open && (
        <div className="absolute left-0 z-20 mt-2 w-52 rounded-xl border bg-popover p-1 shadow-xl sm:left-auto sm:right-0">
          {items.map(({ label, icon: Icon, run }) => (
            <button key={label} onClick={() => { setOpen(false); run(); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ profile, actions, extra }: { profile: Profile; actions?: ReactNode; extra?: ReactNode }) {
  const { user, totals, streak, commits } = profile;
  const blog = safeUrl(user.blog);
  return (
    <div className="space-y-5 animate-fade-in">
      <section className="flex flex-col gap-5 rounded-2xl border bg-gradient-to-br from-emerald-500/15 via-card to-card p-6 sm:flex-row sm:items-center">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="h-24 w-24 rounded-full ring-2 ring-emerald-500/60" />
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-3xl font-bold text-white">
            {user.name.slice(0, 1)}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{user.name}</h1>
            <a href={user.url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-emerald-500">@{user.username}</a>
          </div>
          {user.bio && <p className="max-w-xl text-sm">{user.bio}</p>}
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span><b className="text-foreground">{number(user.followers)}</b> followers · <b className="text-foreground">{number(user.following)}</b> following</span>
            {user.location && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{user.location}</span>}
            {user.company && <span className="flex items-center gap-1"><Building2 className="h-4 w-4" />{user.company}</span>}
            {blog && <a className="flex items-center gap-1 hover:text-emerald-500" href={blog} target="_blank" rel="noreferrer"><LinkIcon className="h-4 w-4" />Website</a>}
            <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />Joined {shortDate(user.createdAt)}</span>
          </p>
        </div>
        <div className="flex gap-2 self-start">{actions}<ExportMenu profile={profile} /></div>
      </section>

      {profile.warnings.map((w) => (
        <p key={w} className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm">{w}</p>
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={<GitCommit className="h-4 w-4" />} label="Contributions" value={number(totals.contributions)} note={`last 12 months · ${streak.activeDays} active days`} />
        <Stat icon={<Flame className="h-4 w-4" />} label="Current streak" value={`${streak.current}d`} note={`longest this year: ${streak.longest} days`} />
        <Stat icon={<Trophy className="h-4 w-4" />} label="Best day" value={number(streak.best.count)} note={streak.best.date ? shortDate(streak.best.date) : "no activity yet"} />
        <Stat icon={<Star className="h-4 w-4" />} label="Stars earned" value={number(totals.stars)} note={`${number(totals.forks)} forks · ${number(totals.starred)} starred by them`} />
        <Stat icon={<GitPullRequest className="h-4 w-4" />} label="Pull requests" value={number(totals.pullRequests)} note={`${number(totals.mergedPullRequests)} merged · all time`} />
        <Stat icon={<CircleDot className="h-4 w-4" />} label="Issues opened" value={number(totals.issues)} note="all time" />
        <Stat icon={<GitCommit className="h-4 w-4" />} label="Commits" value={number(totals.commits)} note={`last 12 months · ${number(totals.reviews)} reviews`} />
        <Stat icon={<FolderGit2 className="h-4 w-4" />} label="Public repos" value={number(totals.repos)} note="owned by them" />
      </div>

      <Card title="Contribution calendar"><Heatmap calendar={profile.calendar} /></Card>
      {extra}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Month by month" className="lg:col-span-2"><MonthlyChart months={profile.months} /></Card>
        <Card title="Favourite days"><WeekdayChart weekdays={profile.weekdays} /></Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Score score={profile.score} />
        <Card title="Languages" subtitle="By bytes of code, forks excluded"><LanguageDonut languages={profile.languages} /></Card>
      </div>

      <Achievements items={profile.achievements} />
      <Repos repos={profile.repos} />

      <Card title="Recent commits">
        <ul className="max-h-96 divide-y overflow-y-auto">
          {commits.map((c) => (
            <li key={c.sha} className="py-2.5">
              <a href={c.url} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:text-emerald-500">{c.message}</a>
              <p className="text-xs text-muted-foreground">{c.repo} · {timeAgo(c.date)}</p>
            </li>
          ))}
        </ul>
        {!commits.length && <p className="text-sm text-muted-foreground">No public commits found.</p>}
      </Card>
    </div>
  );
}
