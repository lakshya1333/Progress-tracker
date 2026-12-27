import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Profile, Snapshot } from "../lib/types";

const tooltip = {
  contentStyle: {
    background: "hsl(var(--card))", border: "1px solid hsl(var(--border))",
    borderRadius: 8, fontSize: 12,
  },
  itemStyle: { color: "hsl(var(--foreground))" },
  cursor: { fill: "hsl(var(--muted))" },
};
const axis = { tickLine: false, axisLine: false, tick: { fontSize: 11, fill: "hsl(var(--muted-foreground))" } };
const month = (key: string) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

export function MonthlyChart({ months }: { months: Profile["months"] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={months.map((m) => ({ ...m, label: month(m.month) }))}>
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="label" {...axis} />
        <YAxis width={32} allowDecimals={false} {...axis} />
        <Tooltip {...tooltip} cursor={{ stroke: "hsl(var(--border))" }} />
        <Area dataKey="count" name="Contributions" type="monotone" stroke="#10b981" strokeWidth={2} fill="url(#fill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function WeekdayChart({ weekdays }: { weekdays: Profile["weekdays"] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={weekdays}>
        <XAxis dataKey="name" {...axis} />
        <Tooltip {...tooltip} />
        <Bar dataKey="count" name="Contributions" fill="#10b981" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LanguageDonut({ languages }: { languages: Profile["languages"] }) {
  if (!languages.length) return <p className="text-sm text-muted-foreground">No code found in public repositories.</p>;
  const top = languages.slice(0, 6);
  const rest = languages.slice(6).reduce((acc, l) => acc + l.percentage, 0);
  const data = rest > 0 ? [...top, { name: "Other", color: "#8b949e", bytes: 0, percentage: +rest.toFixed(1) }] : top;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="percentage" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
              {data.map((l) => <Cell key={l.name} fill={l.color} />)}
            </Pie>
            <Tooltip {...tooltip} formatter={(value) => `${value}%`} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((l) => (
          <li key={l.name} className="flex items-center gap-2">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />
            {l.name}<span className="ml-auto tabular-nums text-muted-foreground">{l.percentage}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HistoryChart({ history }: { history: Snapshot[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(["stars", "followers", "repos", "contributions"] as const).map((key) => (
        <div key={key}>
          <p className="mb-1 text-xs capitalize text-muted-foreground">{key}</p>
          <ResponsiveContainer width="100%" height={100}>
            <AreaChart data={history}>
              <XAxis dataKey="day" hide />
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Tooltip {...tooltip} />
              <Area dataKey={key} type="monotone" stroke="#10b981" fill="#10b98122" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ))}
    </div>
  );
}
