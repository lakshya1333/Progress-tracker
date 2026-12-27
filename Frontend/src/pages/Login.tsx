import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Flame, GitCompareArrows, Github, Target, Trophy } from "lucide-react";
import { api } from "../lib/api";
import Layout from "../components/Layout";

const FEATURES = [
  [Flame, "Streaks and heatmap", "A full year of activity at a glance."],
  [Trophy, "Score and badges", "Twelve achievements to unlock."],
  [Target, "Goals", "Set targets and track them. Needs sign-in."],
  [GitCompareArrows, "Compare", "Put two developers side by side."],
] as const;

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState("");
  const { data: config, isError } = useQuery({ queryKey: ["config"], queryFn: api.config });

  const look = (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim().replace(/^@/, "");
    if (value) navigate(`/u/${encodeURIComponent(value)}`);
  };

  const problem = isError
    ? "Cannot reach the server. Start the backend first."
    : params.get("error") === "login-failed"
      ? "GitHub sign-in did not finish. Please try again."
      : params.get("error") === "login-unavailable"
        ? "Sign-in needs the GitHub OAuth keys and the database. Check Backend/.env."
        : "";
  const button = "flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition hover:-translate-y-0.5";

  return (
    <Layout>
      <div className="mx-auto max-w-2xl py-12 text-center animate-fade-in">
        <h1 className="bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-6xl">
          See how far you've come.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">Your GitHub progress: streaks, languages, goals and more.</p>
        {problem && <p role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">{problem}</p>}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {config?.user ? (
            <Link to="/dashboard" className={`${button} bg-emerald-600 text-white`}>Open my dashboard</Link>
          ) : (
            <a href="/auth/github" className={`${button} bg-foreground text-background`}>
              <Github className="h-5 w-5" /> Continue with GitHub
            </a>
          )}
          <Link to="/demo" className={`${button} border`}>Try the demo</Link>
        </div>

        <form onSubmit={look} className="mx-auto mt-6 flex max-w-md gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="GitHub username"
            placeholder="or look up any username"
            className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500" />
          <button className={`${button} bg-emerald-600 text-white`}>Go</button>
        </form>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([Icon, title, text]) => (
          <li key={title} className="rounded-2xl border p-5">
            <Icon className="mb-3 h-6 w-6 text-emerald-500" />
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </Layout>
  );
}
