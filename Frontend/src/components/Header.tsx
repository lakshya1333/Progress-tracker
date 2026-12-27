import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { GitCompareArrows, LogOut, Moon, Search, Sun, TrendingUp } from "lucide-react";
import { api } from "../lib/api";

export default function Header() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { resolvedTheme, setTheme } = useTheme();
  const { data: config } = useQuery({ queryKey: ["config"], queryFn: api.config });
  const [name, setName] = useState("");

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || /INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement).tagName)) return;
      event.preventDefault();
      document.getElementById("user-search")?.focus();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const search = (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim().replace(/^@/, "");
    if (value) navigate(`/u/${encodeURIComponent(value)}`);
    setName("");
  };

  const logout = async () => {
    await api.logout();
    queryClient.clear();
    navigate("/");
  };

  const icon = "rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
          <TrendingUp className="h-5 w-5 text-emerald-500" />
          <span className="hidden sm:inline">Progress Tracker</span>
        </Link>
        <form onSubmit={search} className="relative ml-auto w-full max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            id="user-search" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Search a username  ( / )" aria-label="GitHub username"
            className="w-full rounded-lg border bg-muted/50 py-1.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </form>
        <Link to="/compare" className={icon} title="Compare two developers" aria-label="Compare">
          <GitCompareArrows className="h-5 w-5" />
        </Link>
        <button className={icon} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          title="Switch theme" aria-label="Switch theme">
          {resolvedTheme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        {config?.user && (
          <>
            <Link to="/dashboard" className="whitespace-nowrap text-sm font-medium hover:text-emerald-500">
              My stats
            </Link>
            <button className={icon} onClick={logout} title="Sign out" aria-label="Sign out">
              <LogOut className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
