import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import type { Project } from "../types/project";

export default function ProjectArchitecture() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [hackathonName] = useState("TeamForge Hackathon");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch project
  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["project", "me", hackathonName],
    queryFn: async () => {
      const { data } = await apiClient.get<Project>("/projects/me");
      return data;
    },
    retry: false,
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const { data } = await apiClient.post<Project>(`/projects/${projectId}/approve`);
      return data;
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(["project", "me", hackathonName], updatedProject);
      void queryClient.invalidateQueries({ queryKey: ["project", "me", hackathonName] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to approve architecture.");
    },
  });

  if (projectLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <p className="font-body text-sm text-text-muted">Loading architecture...</p>
      </div>
    );
  }

  if (!project || !project.architecture) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center space-y-6">
        <div className="rounded-2xl border border-warning/20 bg-warning/5 p-6 space-y-4">
          <h3 className="font-heading text-lg font-bold text-warning">No Architecture Yet</h3>
          <p className="text-sm text-text-muted leading-relaxed">
            Your team hasn't generated a project architecture plan yet.
          </p>
          <Button onClick={() => navigate("/project/new")} variant="primary">Create Project Brief</Button>
        </div>
      </div>
    );
  }

  const { problem_statement = "", tech_stack = [], mvp_features = [] } = project.architecture;

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/50 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="font-heading text-3xl font-extrabold tracking-tight text-text-primary">
                Project Architecture
              </h1>
              {project.is_approved ? (
                <span className="inline-flex items-center rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success border border-success/30">
                  ✓ Approved & Locked
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-warning border border-warning/30 animate-pulse">
                  Draft
                </span>
              )}
            </div>
            <p className="text-sm text-text-muted">
              {project.name} · {project.hackathon_name} · Planned team: {project.team_size}
            </p>
          </div>
          
          {!project.is_approved && (
            <div className="flex gap-3">
              <Button
                onClick={() => navigate("/project/new")}
                variant="secondary"
                className="text-sm px-4 py-2 border-border/80 animate-fade-in"
              >
                Edit Idea / Regenerate
              </Button>
              <Button
                onClick={() => approveMutation.mutate(project.id)}
                disabled={approveMutation.isPending}
                variant="primary"
                className="text-sm px-5 py-2 bg-success hover:bg-success/80 border-success/30 text-white font-semibold shadow-lg shadow-success/15 hover:scale-[1.02] transition-all"
              >
                {approveMutation.isPending ? "Approving..." : "Approve Architecture"}
              </Button>
            </div>
          )}
        </header>

        {errorMessage && (
          <div className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-center text-sm text-danger">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          {/* Main Column */}
          <div className="md:col-span-2 space-y-6">
            {/* Project Idea */}
            <Card title="Submitted Concept" accent>
              <p className="text-sm text-text-primary leading-relaxed bg-surface/50 border border-border/40 p-4 rounded-xl italic">
                "{project.idea_text}"
              </p>
            </Card>

            {/* Problem Statement - AI Card (Amber border) */}
            <div className="rounded-2xl border-l-4 border-l-amber-500 border border-border/60 bg-surface shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-border/50">
                <h3 className="font-heading text-lg font-bold text-text-primary">Problem Statement & Target Audience</h3>
              </div>
              <div className="p-6">
                <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                  {problem_statement}
                </p>
              </div>
            </div>

            {/* MVP Features - AI Card (Amber border) */}
            <div className="rounded-2xl border-l-4 border-l-amber-500 border border-border/60 bg-surface shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-border/50">
                <h3 className="font-heading text-lg font-bold text-text-primary">Core MVP Feature List</h3>
              </div>
              <div className="p-6">
                <div className="space-y-6">
                  {mvp_features.map((feature, idx) => (
                    <div key={idx} className="flex gap-4 first:mt-0">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-600 border border-amber-500/20">
                        {idx + 1}
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-text-primary">{feature.title}</h4>
                        <p className="text-xs text-text-muted leading-relaxed">{feature.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Tech Stack Column */}
          <div className="md:col-span-1 space-y-6">
            {/* Tech Stack - AI Card (Amber border) */}
            <div className="rounded-2xl border-l-4 border-l-amber-500 border border-border/60 bg-surface shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-border/50">
                <h3 className="font-heading text-lg font-bold text-text-primary">Recommended Tech Stack</h3>
              </div>
              <div className="p-6 space-y-5">
                {tech_stack.map((tech, idx) => (
                  <div key={idx} className="space-y-1.5 pb-4 border-b border-border/50 last:border-b-0 last:pb-0">
                    <h4 className="text-sm font-extrabold text-primary">{tech.name}</h4>
                    <p className="text-xs text-text-muted leading-relaxed">{tech.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
