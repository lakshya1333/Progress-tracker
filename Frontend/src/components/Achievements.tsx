import { Activity, Boxes, Flame, GitMerge, GitPullRequest, Languages, Rocket, Sparkles, Star, Trophy, Users, Zap } from "lucide-react";
import type { Profile } from "../lib/types";
import Card from "./Card";

const ICONS = {
  flame: Flame, zap: Zap, activity: Activity, rocket: Rocket, star: Star, sparkles: Sparkles,
  languages: Languages, "git-pull-request": GitPullRequest, "git-merge": GitMerge,
  boxes: Boxes, users: Users, trophy: Trophy,
};

export default function Achievements({ items }: { items: Profile["achievements"] }) {
  const unlocked = items.filter((a) => a.unlocked).length;
  return (
    <Card title="Achievements" subtitle={`${unlocked} of ${items.length} unlocked`}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[...items].sort((a, b) => Number(b.unlocked) - Number(a.unlocked)).map((a) => {
          const Icon = ICONS[a.icon as keyof typeof ICONS] ?? Trophy;
          return (
            <li key={a.id}
              className={`rounded-xl border p-3 text-center ${a.unlocked ? "border-emerald-500/40 bg-emerald-500/10" : "opacity-60"}`}>
              <Icon className={`mx-auto mb-2 h-6 w-6 ${a.unlocked ? "text-emerald-500" : "text-muted-foreground"}`} />
              <p className="text-sm font-semibold">{a.title}</p>
              <p className="text-xs text-muted-foreground">{a.description}</p>
              {!a.unlocked && (
                <>
                  <div className="mt-2 h-1 rounded bg-muted">
                    <div className="h-1 rounded bg-emerald-500" style={{ width: `${(a.current / a.target) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{a.current} / {a.target}</p>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
