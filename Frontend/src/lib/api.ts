import type { Config, Goal, Profile, Snapshot } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Cannot reach the server. Is the backend running?");
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const api = {
  config: () => request<Config>("/config"),
  demo: () => request<Profile>("/demo"),
  user: (name: string) => request<Profile>(`/users/${encodeURIComponent(name)}`),
  me: (fresh = false) => request<Profile>(`/me/profile${fresh ? "?refresh=1" : ""}`),
  history: () => request<Snapshot[]>("/me/history"),
  goals: () => request<Goal[]>("/me/goals"),
  addGoal: (goal: Omit<Goal, "id">) => request("/me/goals", { method: "POST", body: JSON.stringify(goal) }),
  removeGoal: (id: number) => request(`/me/goals/${id}`, { method: "DELETE" }),
  logout: () => request("/logout", { method: "POST" }),
};
