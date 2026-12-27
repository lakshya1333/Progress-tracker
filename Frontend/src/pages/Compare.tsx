import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Profile } from "../lib/types";
import { number } from "../lib/format";
import Layout, { Loading, Problem } from "../components/Layout";
import Card from "../components/Card";

const ROWS: [string, (p: Profile) => number][] = [
  ["Developer score", (p) => p.score.value],
  ["Contributions (12 months)", (p) => p.totals.contributions],
  ["Longest streak", (p) => p.streak.longest],
  ["Current streak", (p) => p.streak.current],
  ["Active days", (p) => p.streak.activeDays],
  ["Stars earned", (p) => p.totals.stars],
  ["Pull requests", (p) => p.totals.pullRequests],
  ["Issues", (p) => p.totals.issues],
  ["Public repos", (p) => p.totals.repos],
  ["Followers", (p) => p.user.followers],
  ["Languages", (p) => p.languages.length],
];

const useUser = (name: string) =>
  useQuery({ queryKey: ["user", name.toLowerCase()], queryFn: () => api.user(name), enabled: Boolean(name) });

function Person({ profile }: { profile: Profile }) {
  return (
    <div className="text-center">
      <img src={profile.user.avatarUrl} alt="" className="mx-auto h-20 w-20 rounded-full ring-2 ring-emerald-500/60" />
      <p className="mt-2 font-semibold">{profile.user.name}</p>
      <p className="text-sm text-muted-foreground">@{profile.user.username}</p>
    </div>
  );
}

export default function Compare() {
  const [params, setParams] = useSearchParams();
  const a = params.get("a") ?? "";
  const b = params.get("b") ?? "";
  const [form, setForm] = useState({ a, b });
  useEffect(() => setForm({ a, b }), [a, b]);
  const left = useUser(a);
  const right = useUser(b);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setParams({ a: form.a.trim().replace(/^@/, ""), b: form.b.trim().replace(/^@/, "") });
  };
  const field = "min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500";
  const error = left.error ?? right.error;

  return (
    <Layout>
      <h1 className="mb-4 text-2xl font-bold">Compare developers</h1>
      <form onSubmit={submit} className="mb-6 flex flex-col gap-2 sm:flex-row">
        <input required className={field} placeholder="First username" aria-label="First username"
          value={form.a} onChange={(e) => setForm({ ...form, a: e.target.value })} />
        <input required className={field} placeholder="Second username" aria-label="Second username"
          value={form.b} onChange={(e) => setForm({ ...form, b: e.target.value })} />
        <button className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white">Compare</button>
      </form>

      {error ? <Problem message={error.message} />
        : left.data && right.data ? (
          <Card>
            <div className="mb-6 grid grid-cols-2 gap-4"><Person profile={left.data} /><Person profile={right.data} /></div>
            <ul className="space-y-3">
              {ROWS.map(([label, value]) => {
                const x = value(left.data!);
                const y = value(right.data!);
                const max = Math.max(x, y, 1);
                const bar = (mine: number, other: number) =>
                  `h-2 rounded-full ${mine >= other && mine > 0 ? "bg-emerald-500" : "bg-muted-foreground/40"}`;
                return (
                  <li key={label}>
                    <div className="flex justify-between text-sm">
                      <b className="tabular-nums">{number(x)}</b>
                      <span className="text-muted-foreground">{label}</span>
                      <b className="tabular-nums">{number(y)}</b>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <div className="flex justify-end"><div className={bar(x, y)} style={{ width: `${(x / max) * 100}%` }} /></div>
                      <div><div className={bar(y, x)} style={{ width: `${(y / max) * 100}%` }} /></div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : a && b ? <Loading /> : <p className="text-muted-foreground">Enter two GitHub usernames to see who's ahead.</p>}
    </Layout>
  );
}
