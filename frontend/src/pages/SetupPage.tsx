import { useQueryClient } from "@tanstack/react-query";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  useDatabaseCheck,
  useHealthCheck,
  useOpenAICheck,
} from "../hooks/useHealth";

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
        ok
          ? "bg-success/15 text-success"
          : "bg-danger/15 text-danger"
      }`}
    >
      {label}
    </span>
  );
}

function CheckRow({
  title,
  loading,
  ok,
  message,
  details,
}: {
  title: string;
  loading: boolean;
  ok?: boolean;
  message?: string;
  details?: Record<string, string>;
}) {
  return (
    <Card title={title} accent>
      {loading ? (
        <p className="text-sm text-text-muted">Checking…</p>
      ) : (
        <div className="space-y-3">
          <StatusBadge
            ok={Boolean(ok)}
            label={ok ? "Connected" : "Failed"}
          />
          {message && (
            <p className="text-sm text-text-primary">{message}</p>
          )}
          {details && (
            <dl className="space-y-2 rounded-lg border border-border bg-background p-3 font-mono text-xs text-text-muted">
              {Object.entries(details).map(([key, value]) => (
                <div key={key} className="flex gap-2">
                  <dt className="text-text-primary">{key}:</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </Card>
  );
}

export default function SetupPage() {
  const queryClient = useQueryClient();
  const health = useHealthCheck();
  const database = useDatabaseCheck();
  const openai = useOpenAICheck();

  const rerunChecks = () => {
    void queryClient.invalidateQueries({ queryKey: ["health"] });
  };

  return (
    <div className="min-h-screen bg-background px-6 py-12 text-text-primary">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <header className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-wide text-accent">
            Phase 0
          </p>
          <h1 className="font-heading text-[32px] font-semibold">
            TeamForge AI Setup
          </h1>
          <p className="max-w-2xl text-sm text-text-muted">
            Foundation check — confirms the API, Postgres (Supabase), and OpenAI
            are wired correctly before building auth and features.
          </p>
        </header>

        <CheckRow
          title="API Server"
          loading={health.isLoading}
          ok={health.isSuccess}
          message={
            health.data
              ? `${health.data.service} — ${health.data.status}`
              : health.error?.message
          }
        />

        <CheckRow
          title="Database (Supabase Postgres)"
          loading={database.isLoading}
          ok={database.isSuccess && database.data?.ok}
          message={database.data?.message ?? database.error?.message}
          details={database.data?.details}
        />

        <CheckRow
          title="OpenAI API"
          loading={openai.isLoading}
          ok={openai.isSuccess && openai.data?.ok}
          message={openai.data?.message ?? openai.error?.message}
          details={openai.data?.details}
        />

        <div>
          <Button onClick={rerunChecks}>Re-run checks</Button>
        </div>
      </div>
    </div>
  );
}
