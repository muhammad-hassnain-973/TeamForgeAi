import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const demoMutation = useMutation({
    mutationFn: async () => (await apiClient.post("/demo/seed")).data,
    onSuccess: (project) => {
      queryClient.setQueryData(["project", "me"], project);
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["pitch"] });
      navigate("/project/architecture");
    },
  });

  if (!user) {
    return null; // Route protection handled in App.tsx
  }


  return (
    <div className="mx-auto max-w-5xl px-6 py-12 space-y-8">

        <header className="space-y-2">
          <h1 className="font-heading text-[32px] font-semibold leading-tight text-text-primary">
            Hacker Dashboard
          </h1>
          <p className="text-sm text-text-muted">
            Your profile is ready. Create your project brief and let the AI Architect turn it into a build-ready plan.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Profile Details Card */}
          <div className="md:col-span-2 space-y-6">
            <Card title="Your Developer Profile" accent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-text-muted font-medium uppercase tracking-wider">
                    Experience Level:
                  </span>
                  <span className="inline-flex items-center rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
                    {user.profile?.experience_level || "Not Specified"}
                  </span>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs text-text-muted font-medium uppercase tracking-wider">
                    Bio:
                  </h4>
                  <p className="text-sm italic text-text-primary leading-relaxed bg-background/50 border border-border/50 rounded-lg p-3">
                    {user.profile?.bio || "No biography added yet."}
                  </p>
                </div>
              </div>
            </Card>

            <Card title="Start Your Hackathon Project" accent>
              <p className="text-sm text-text-muted leading-relaxed">
                As the hackathon lead, define your project name, event, expected team size, and idea. TeamForge AI will generate the architecture first, then support project division, sprint planning, and pitch generation in the following phases.
              </p>
              <Button className="mt-5" onClick={() => navigate("/project/new")}>
                Create Project Brief
              </Button>
              <Button
                className="ml-3 mt-5"
                variant="secondary"
                disabled={demoMutation.isPending}
                onClick={() => {
                  if (window.confirm("Load the demo project? This replaces your current project workspace.")) demoMutation.mutate();
                }}
              >
                {demoMutation.isPending ? "Loading demo..." : "Load Demo Project"}
              </Button>
              {demoMutation.error && <p className="mt-3 text-xs text-danger">Unable to load the demo project. Please try again.</p>}
            </Card>
          </div>

          {/* Skills Checklist Card */}
          <div className="md:col-span-1">
            <Card title="Skills Inventory" accent>
              <div className="flex flex-wrap gap-2">
                {user.skills && user.skills.length > 0 ? (
                  user.skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary"
                    >
                      {skill.name}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-text-muted italic">
                    No skills selected.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>
    </div>
  );
}
