import { useState } from "react";
import type { Profile } from "../lib/types";
import { shortDate } from "../lib/format";

const SHADES = ["bg-muted", "bg-emerald-500/30", "bg-emerald-500/50", "bg-emerald-500/75", "bg-emerald-500"];

export default function Heatmap({ calendar }: { calendar: Profile["calendar"] }) {
  const [hovered, setHovered] = useState<Profile["calendar"][number] | null>(null);
  if (!calendar.length) return <p className="text-sm text-muted-foreground">No activity data.</p>;

  // Shade by quartile of active days, so one huge day does not flatten the rest.
  const active = calendar.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const quartile = (q: number) => active[Math.floor(q * (active.length - 1))] ?? 0;
  const cuts = [quartile(0.25), quartile(0.5), quartile(0.75)];
  const level = (count: number) => (count ? 1 + cuts.filter((c) => count > c).length : 0);
  const offset = new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay();

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" onMouseLeave={() => setHovered(null)}>
          {Array.from({ length: offset }, (_, i) => <span key={`pad${i}`} className="h-3.5 w-3.5" />)}
          {calendar.map((day) => (
            <span
              key={day.date} onMouseEnter={() => setHovered(day)}
              title={`${day.count} on ${shortDate(day.date)}`}
              className={`h-3.5 w-3.5 rounded-[3px] hover:ring-2 hover:ring-foreground/50 ${SHADES[level(day.count)]}`}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite">
          {hovered
            ? `${hovered.count} contribution${hovered.count === 1 ? "" : "s"} on ${shortDate(hovered.date)}`
            : `${shortDate(calendar[0].date)} to ${shortDate(calendar[calendar.length - 1].date)}`}
        </span>
        <span className="flex items-center gap-1">
          Less {SHADES.map((s) => <i key={s} className={`h-3 w-3 rounded-[3px] ${s}`} />)} More
        </span>
      </div>
    </div>
  );
}
