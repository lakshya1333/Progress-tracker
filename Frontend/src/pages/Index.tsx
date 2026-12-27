import { Link, Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api";
import Layout, { Loading, Problem } from "../components/Layout";
import Dashboard from "../components/Dashboard";
import Goals from "../components/Goals";
import Card from "../components/Card";
import { HistoryChart } from "../components/Charts";

/** The signed-in user's own dashboard. */
export default function Index() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const config = useQuery({ queryKey: ["config"], queryFn: api.config });
  const signedIn = Boolean(config.data?.user);
  const profile = useQuery({ queryKey: ["me"], queryFn: () => api.me(), enabled: signedIn });
  const history = useQuery({
    queryKey: ["history", profile.data?.fetchedAt], queryFn: api.history, enabled: Boolean(profile.data),
  });

  if (config.data && !signedIn) return <Navigate to="/" replace />;

  const refresh = async () => {
    setRefreshing(true);
    try {
      queryClient.setQueryData(["me"], await api.me(true));
      toast.success("Up to date");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setRefreshing(false);
    }
  };
  const error = config.error ?? profile.error;

  return (
    <Layout>
      {error ? (
        <Problem message={error.message}><Link className="text-emerald-500 underline" to="/">Back home</Link></Problem>
      ) : !profile.data ? (
        <Loading />
      ) : (
        <Dashboard
          profile={profile.data}
          actions={
            <button onClick={refresh} disabled={refreshing} title="Fetch latest from GitHub" aria-label="Refresh"
              className="rounded-lg border px-3 hover:bg-muted">
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          }
          extra={
            <>
              <Goals profile={profile.data} />
              {(history.data?.length ?? 0) > 1 && (
                <Card title="Your progress over time" subtitle="One snapshot for each day you visit">
                  <HistoryChart history={history.data!} />
                </Card>
              )}
            </>
          }
        />
      )}
    </Layout>
  );
}
