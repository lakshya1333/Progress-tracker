import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GitCompareArrows } from "lucide-react";
import { api } from "../lib/api";
import Layout, { Loading, Problem } from "../components/Layout";
import Dashboard from "../components/Dashboard";

/** Any public profile, or the sample profile at /demo. */
export default function User({ demo = false }: { demo?: boolean }) {
  const { username = "" } = useParams();
  const { data, error } = useQuery({
    queryKey: ["user", demo ? "__demo" : username.toLowerCase()],
    queryFn: () => (demo ? api.demo() : api.user(username)),
  });

  return (
    <Layout>
      {error ? (
        <Problem message={error.message}><Link className="text-emerald-500 underline" to="/demo">See the demo instead</Link></Problem>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          {demo && (
            <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm">
              Demo mode: this is made-up sample data.
            </p>
          )}
          <Dashboard key={data.user.username} profile={data}
            actions={!demo && (
              <Link to={`/compare?a=${data.user.username}`} title="Compare" aria-label="Compare"
                className="flex items-center rounded-lg border px-3 hover:bg-muted">
                <GitCompareArrows className="h-4 w-4" />
              </Link>
            )}
          />
        </>
      )}
    </Layout>
  );
}
