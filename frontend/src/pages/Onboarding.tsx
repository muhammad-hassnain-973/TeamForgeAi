import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { apiClient } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import type { Skill, User } from "../types/user";

export default function Onboarding() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [bio, setBio] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Intermediate");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [interestsInput, setInterestsInput] = useState("");
  const [customSkillsInput, setCustomSkillsInput] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch all available skills from backend
  const { data: availableSkills = [], isLoading: skillsLoading } = useQuery<Skill[]>({
    queryKey: ["skills"],
    queryFn: async () => {
      const { data } = await apiClient.get<Skill[]>("/users/skills");
      return data;
    },
  });

  // Redirect if already onboarded
  useEffect(() => {
    if (user && user.profile && user.skills.length > 0) {
      navigate("/dashboard");
    } else if (user) {
      // Prepopulate fields if profile already exists
      if (user.profile) {
        setBio(user.profile.bio || "");
        setExperienceLevel(user.profile.experience_level || "Intermediate");
        setInterestsInput(user.profile.interests || "");
      }
      if (user.skills && availableSkills.length > 0) {
        const seedIds = availableSkills.map((s) => s.id);
        setSelectedSkills(user.skills.filter((s) => seedIds.includes(s.id)).map((s) => s.id));
        
        const custom = user.skills.filter((s) => !seedIds.includes(s.id)).map((s) => s.name);
        setCustomSkillsInput(custom.join(", "));
      }
    }
  }, [user, navigate, availableSkills]);

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async (payload: { bio: string; experience_level: string; skills: string[]; interests: string[]; custom_skills: string[] }) => {
      const { data } = await apiClient.post<User>("/users/profile", payload);
      return data;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["user", "me"], updatedUser);
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      navigate("/dashboard");
    },
  });

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (selectedSkills.length === 0 && !customSkillsInput.trim()) {
      setSubmitError("Please select at least one skill or type a custom skill.");
      return;
    }

    const interests = interestsInput
      .split(",")
      .map((i) => i.trim())
      .filter((i) => i.length > 0);

    const customSkills = customSkillsInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    try {
      await profileMutation.mutateAsync({
        bio,
        experience_level: experienceLevel,
        skills: selectedSkills,
        interests,
        custom_skills: customSkills,
      });
    } catch (err: any) {
      setSubmitError(err.response?.data?.detail || "Failed to update profile.");
    }
  };

  if (authLoading || skillsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <p className="font-body text-sm text-text-muted">Loading profile details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Step 2 of 2
          </p>
          <h1 className="mt-2 font-heading text-4xl font-bold text-text-primary">
            Complete your profile
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Tell other hackers about your background and what tools you master.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card title="Experience Level" accent>
            <div className="grid grid-cols-3 gap-4">
              {["Beginner", "Intermediate", "Advanced"].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setExperienceLevel(level)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center transition-all ${
                    experienceLevel === level
                      ? "border-primary bg-primary/10 text-text-primary shadow-lg"
                      : "border-border bg-surface text-text-muted hover:border-text-muted hover:text-text-primary"
                  }`}
                >
                  <span className="font-heading text-sm font-semibold">{level}</span>
                  <span className="mt-1 text-[10px] opacity-75">
                    {level === "Beginner" && "Fresh to hackathons"}
                    {level === "Intermediate" && "Ready to build features"}
                    {level === "Advanced" && "System architect / Lead"}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card title="Interests & Focus Areas" accent>
            <div>
              <label htmlFor="interests" className="sr-only">
                Interests (comma separated)
              </label>
              <input
                id="interests"
                type="text"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                placeholder="e.g. AI Agents, Web3, DeFi, FinTech, Mobile Apps"
                className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
              />
              <p className="mt-2 text-xs text-text-muted">
                Enter focus topics or domains you want to build (comma separated).
              </p>
            </div>
          </Card>


          <Card title="Biography" accent>
            <div>
              <label htmlFor="bio" className="sr-only">
                About Yourself
              </label>
              <textarea
                id="bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="I am a backend developer interested in building distributed agents and real-time systems. Excited to build with LLMs at this hackathon!"
                className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
              />
            </div>
          </Card>

          <Card title="Skills Inventory (Pick at least 1)" accent>
            <div className="flex flex-wrap gap-2">
              {availableSkills.map((skill) => {
                const isSelected = selectedSkills.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`inline-flex items-center rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                      isSelected
                        ? "border-primary bg-primary text-white shadow-md scale-105"
                        : "border-border bg-surface text-text-primary hover:border-primary/50"
                    }`}
                  >
                    {skill.name}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="Add Custom Skills" accent>
            <div>
              <label htmlFor="customSkills" className="sr-only">
                Custom Skills (comma separated)
              </label>
              <input
                id="customSkills"
                type="text"
                value={customSkillsInput}
                onChange={(e) => setCustomSkillsInput(e.target.value)}
                placeholder="e.g. Docker, Kubernetes, AWS, Svelte, Rust, Go"
                className="block w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
              />
              <p className="mt-2 text-xs text-text-muted">
                Can't find your tool in the seed list? Type other technical skills you have here (comma separated).
              </p>
            </div>
          </Card>

          {submitError && (
            <div className="rounded-lg border border-danger/20 bg-danger/10 p-3 text-center text-sm text-danger">
              {submitError}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={profileMutation.isPending}
              variant="primary"
            >
              {profileMutation.isPending ? "Saving Profile..." : "Save and Continue"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
