import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api";
import type { GoalMetric, Profile } from "../lib/types";
import { shortDate } from "../lib/format";
import Card from "./Card";

const lastDays = (profile: Profile, days: number) =>
  profile.calendar.slice(-days).reduce((acc, d) => acc + d.count, 0);

const METRICS: Record<GoalMetric, { label: string; value: (p: Profile) => number }> = {
  week: { label: "Contributions in the last 7 days", value: (p) => lastDays(p, 7) },
  month: { label: "Contributions in the last 30 days", value: (p) => lastDays(p, 30) },
  year: { label: "Contributions in the last year", value: (p) => p.totals.contributions },
  streak: { label: "Current streak (days)", value: (p) => p.streak.current },
  stars: { label: "Stars earned", value: (p) => p.totals.stars },
  followers: { label: "Followers", value: (p) => p.user.followers },
  repos: { label: "Public repositories", value: (p) => p.totals.repos },
};

export default function Goals({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const { data: goals = [] } = useQuery({ queryKey: ["goals"], queryFn: api.goals });
  const [form, setForm] = useState({ title: "", metric: "week" as GoalMetric, target: "20", dueDate: "" });

  const settle = {
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["goals"] }),
    onError: (error: Error) => toast.error(error.message),
  };
  const add = useMutation({ mutationFn: api.addGoal, ...settle });
  const remove = useMutation({ mutationFn: api.removeGoal, ...settle });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate(
      { title: form.title.trim(), metric: form.metric, target: Number(form.target), dueDate: form.dueDate || null },
      { onSuccess: () => setForm({ ...form, title: "" }) }
    );
  };
  const field = "rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <Card title="Goals" subtitle="Set a target and watch it fill up">
      <form onSubmit={submit} className="mb-4 grid gap-2 sm:grid-cols-[2fr_2fr_90px_auto_auto]">
        <input required maxLength={120} className={field} placeholder="e.g. Ship something every week"
          aria-label="Goal title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <select className={field} aria-label="Measure" value={form.metric}
          onChange={(e) => setForm({ ...form, metric: e.target.value as GoalMetric })}>
          {Object.entries(METRICS).map(([key, m]) => <option key={key} value={key}>{m.label}</option>)}
        </select>
        <input required type="number" min={1} max={1000000} className={field} aria-label="Target"
          value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
        <input type="date" className={field} aria-label="Due date"
          value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        <button disabled={add.isPending} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50">
          Add
        </button>
      </form>
      <ul className="space-y-3">
        {goals.map((goal) => {
          const current = METRICS[goal.metric]?.value(profile) ?? 0;
          const done = current >= goal.target;
          return (
            <li key={goal.id} className="rounded-xl border p-3">
              <div className="mb-2 flex items-center gap-2 text-sm">
                {done && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                <span className="font-medium">{goal.title}</span>
                <span className="ml-auto tabular-nums text-muted-foreground">{current} / {goal.target}</span>
                <button onClick={() => remove.mutate(goal.id)} aria-label={`Delete goal ${goal.title}`}>
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-red-500" />
                </button>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                  style={{ width: `${Math.min(100, (current / goal.target) * 100)}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {METRICS[goal.metric]?.label}{goal.dueDate && ` · due ${shortDate(goal.dueDate)}`}
              </p>
            </li>
          );
        })}
      </ul>
      {!goals.length && <p className="text-sm text-muted-foreground">No goals yet. Add your first one above.</p>}
    </Card>
  );
}
