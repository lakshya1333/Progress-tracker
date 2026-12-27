import type { Profile } from "./types";

export const number = (n: number) =>
  n >= 10000 ? `${(n / 1000).toFixed(1)}k` : n.toLocaleString("en-US");

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function timeAgo(iso: string) {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60],
  ];
  const [unit, size] = units.find(([, s]) => seconds >= s) ?? ["minute", 60];
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(seconds / size), unit);
}

/** Only http(s) links are ever rendered from profile data. */
export function safeUrl(url: string) {
  if (!url) return "";
  const full = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  return /^https?:\/\//i.test(full) ? full : "";
}

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function markdown({ user, totals, streak, score, languages, repos }: Profile) {
  const top = [...repos].sort((a, b) => b.stars - a.stars).slice(0, 5);
  return `# ${user.name} (@${user.username})

${user.bio}

**Developer score:** ${score.value}/100 (${score.level})

| Metric | Value |
|---|---:|
| Contributions (12 months) | ${totals.contributions} |
| Current streak | ${streak.current} days |
| Longest streak | ${streak.longest} days |
| Pull requests | ${totals.pullRequests} |
| Issues | ${totals.issues} |
| Stars earned | ${totals.stars} |
| Public repositories | ${totals.repos} |
| Followers | ${user.followers} |

## Languages
${languages.slice(0, 6).map((l) => `- ${l.name}: ${l.percentage}%`).join("\n")}

## Top repositories
${top.map((r) => `- [${r.name}](${r.url}) (${r.stars} stars) ${r.description}`).join("\n")}
`;
}

/** Draws a 1200x630 share image directly on a canvas. */
export function downloadCard({ user, totals, streak, score, languages, calendar }: Profile) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d")!;
  const font = (size: number, weight = 400) => {
    ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  };
  const text = (value: string, x: number, y: number, color = "#e6edf3") => {
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, 1060);
  };

  ctx.fillStyle = "#0d1117";
  ctx.fillRect(0, 0, 1200, 630);
  const glow = ctx.createRadialGradient(1050, 0, 0, 1050, 0, 700);
  glow.addColorStop(0, "rgba(46,160,67,0.35)");
  glow.addColorStop(1, "rgba(46,160,67,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  font(58, 800); text(user.name, 70, 105);
  font(28); text(`@${user.username}`, 70, 148, "#8b949e");
  ctx.textAlign = "right";
  font(96, 800); text(String(score.value), 1130, 125, "#3fb950");
  font(26, 600); text(`${score.level.toUpperCase()} · DEV SCORE`, 1130, 165, "#8b949e");
  ctx.textAlign = "left";

  [[totals.contributions, "contributions"], [streak.longest, "longest streak"],
   [totals.stars, "stars"], [totals.pullRequests, "pull requests"]].forEach(([value, label], i) => {
    font(56, 800); text(number(value as number), 70 + i * 275, 265);
    font(22); text(label as string, 70 + i * 275, 302, "#8b949e");
  });

  const max = Math.max(1, ...calendar.map((d) => d.count));
  const offset = calendar.length ? new Date(`${calendar[0].date}T00:00:00Z`).getUTCDay() : 0;
  calendar.forEach((day, i) => {
    const cell = i + offset;
    ctx.fillStyle = day.count
      ? `rgba(63,185,80,${0.3 + 0.7 * Math.min(1, Math.sqrt(day.count / max))})`
      : "#161b22";
    ctx.fillRect(70 + Math.floor(cell / 7) * 20, 350 + (cell % 7) * 20, 16, 16);
  });

  let x = 70;
  font(24, 600);
  languages.slice(0, 4).forEach((l) => {
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.arc(x + 8, 560, 8, 0, Math.PI * 2); ctx.fill();
    const label = `${l.name} ${l.percentage}%`;
    text(label, x + 24, 568);
    x += ctx.measureText(label).width + 62;
  });

  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${user.username}-card.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
}
