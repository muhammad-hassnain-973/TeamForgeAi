import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { apiClient } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import type { Project } from "../types/project";

export default function ProjectNew() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [hackathonName, setHackathonName] = useState("");
  const [teamSize, setTeamSize] = useState(1);
  const [ideaText, setIdeaText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const loadingMessages = [
    "Analyzing your project brief...",
    "Designing a practical architecture...",
    "Selecting the MVP technology stack...",
    "Defining the core features...",
  ];

  const { data: project, isLoading } = useQuery<Project>({
    queryKey: ["project", "me"],
    queryFn: async () => (await apiClient.get<Project>("/projects/me")).data,
    retry: false,
  });

  useEffect(() => {
    if (!project) return;
    if (project.architecture) {
      navigate("/project/architecture");
      return;
    }
    setName(project.name);
    setHackathonName(project.hackathon_name);
    setTeamSize(project.team_size);
    setIdeaText(project.idea_text);
  }, [project, navigate]);

  useEffect(() => {
    if (!loadingStep) return;
    const interval = window.setInterval(() => setLoadingStep((step) => Math.min(step + 1, loadingMessages.length)), 2500);
    return () => window.clearInterval(interval);
  }, [loadingStep, loadingMessages.length]);

  const createProject = useMutation({
    mutationFn: async () => (await apiClient.post<Project>("/projects", {
      name, hackathon_name: hackathonName, team_size: teamSize, idea_text: ideaText,
    })).data,
  });
  const generateArchitecture = useMutation({
    mutationFn: async (projectId: string) => (await apiClient.post<Project>(`/projects/${projectId}/architect`)).data,
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(["project", "me"], updatedProject);
      navigate("/project/architecture");
    },
  });

  const isGenerating = createProject.isPending || generateArchitecture.isPending;
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (!name.trim() || !hackathonName.trim() || !ideaText.trim()) {
      setErrorMessage("Complete the project name, hackathon name, and project idea.");
      return;
    }
    try {
      setLoadingStep(1);
      const createdProject = await createProject.mutateAsync();
      await generateArchitecture.mutateAsync(createdProject.id);
    } catch (error: any) {
      setLoadingStep(0);
      setErrorMessage(error.response?.data?.detail || "Unable to generate the architecture. Please try again.");
    }
  };

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><p className="text-sm text-text-muted">Loading workspace...</p></div>;
  if (isGenerating) return (
    <div className="flex min-h-[80vh] items-center justify-center px-6">
      <div className="max-w-md space-y-5 rounded-2xl border border-border bg-surface p-8 text-center shadow-xl">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-500/20 border-t-amber-500" />
        <h1 className="font-heading text-xl font-bold text-amber-500">AI Architect is working</h1>
        <p className="text-sm text-text-primary">{loadingMessages[loadingStep - 1] || loadingMessages.at(-1)}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="text-center"><h1 className="font-heading text-3xl font-extrabold text-text-primary">Create your project brief</h1><p className="mt-2 text-sm text-text-muted">Tell TeamForge AI what you are leading at the hackathon.</p></header>
        {errorMessage && <div className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-center text-sm text-danger">{errorMessage}</div>}
        <Card title="Hackathon Project" accent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-text-primary">Project name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Campus Connect" className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm font-normal" /></label>
              <label className="space-y-1.5 text-sm font-medium text-text-primary">Hackathon name<input value={hackathonName} onChange={(event) => setHackathonName(event.target.value)} placeholder="e.g. Build for Good 2026" className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm font-normal" /></label>
            </div>
            <label className="space-y-1.5 text-sm font-medium text-text-primary">Expected number of team members<input type="number" min="1" max="50" value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm font-normal" /></label>
            <label className="space-y-1.5 text-sm font-medium text-text-primary">Project idea<textarea rows={6} value={ideaText} onChange={(event) => setIdeaText(event.target.value)} placeholder="Describe the problem, who it helps, and the core idea..." className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm font-normal" /></label>
            <Button type="submit" className="w-full bg-amber-500 font-bold text-white hover:bg-amber-600">Generate Software Architecture Plan</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
