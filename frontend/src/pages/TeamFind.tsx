import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { apiClient } from "../api/client";
import type { MatchingHacker } from "../types/team";
import type { User } from "../types/user";

export default function TeamFind() {
  const [searchQuery, setSearchQuery] = useState("");
  const [hackathonName, setHackathonName] = useState("TeamForge Hackathon");
  const [invitedUserIds, setInvitedUserIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Fetch current user and team state
  const { data: currentUser } = useQuery<User>({
    queryKey: ["user", "me"],
    queryFn: async () => {
      const { data } = await apiClient.get<User>("/users/me");
      return data;
    },
  });

  const hasTeam = !!currentUser?.teams?.some((t) => t.hackathon_name === hackathonName);

  // 2. Fetch solo hackers matching list
  const { data: matchingHackers = [], isLoading } = useQuery<MatchingHacker[]>({
    queryKey: ["hackers", "matching", hackathonName],
    queryFn: async () => {
      const { data } = await apiClient.get<MatchingHacker[]>(`/teams/matching?hackathon_name=${encodeURIComponent(hackathonName)}`);
      return data;
    },
  });

  // 3. Invite mutation
  const inviteMutation = useMutation({
    mutationFn: async (invitedUserId: string) => {
      const { data } = await apiClient.post("/teams/invites", {
        invited_user_id: invitedUserId,
        hackathon_name: hackathonName,
      });
      return data;
    },
    onSuccess: (_, invitedUserId) => {
      setInvitedUserIds((prev) => [...prev, invitedUserId]);
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to send invitation.");
    },
  });

  const handleInvite = async (userId: string) => {
    setErrorMessage(null);
    await inviteMutation.mutateAsync(userId);
  };

  const filteredHackers = matchingHackers.filter((hacker) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesName = hacker.full_name.toLowerCase().includes(searchLower);
    const matchesSkill = hacker.skills.some((skill) =>
      skill.toLowerCase().includes(searchLower)
    );
    const matchesInterest = hacker.interests.some((interest) =>
      interest.toLowerCase().includes(searchLower)
    );
    return matchesName || matchesSkill || matchesInterest;
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <p className="font-body text-sm text-text-muted">Analyzing potential hacker matches...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-text-primary">
              Find Team Members
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Connect with solo hackers whose skills complement your profile and interests.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="w-full sm:w-60">
              <input
                type="text"
                value={hackathonName}
                onChange={(e) => setHackathonName(e.target.value)}
                placeholder="Hackathon Name..."
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="w-full sm:w-60">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, skill, or interest..."
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>
        </header>

        {/* Warning banner if user has no team */}
        {!hasTeam && (
          <div className="rounded-2xl border border-warning/20 bg-warning/5 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-heading text-sm font-semibold text-warning">Team Required</h3>
              <p className="text-xs text-text-muted">
                You must create a team first on your dashboard before you can invite other hackers to join.
              </p>
            </div>
            <Link to="/team-dashboard">
              <Button variant="secondary" className="border-warning/30 hover:bg-warning/10 text-warning">
                Go to Team Dashboard
              </Button>
            </Link>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-center text-sm text-danger">
            {errorMessage}
          </div>
        )}

        {filteredHackers.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-border bg-surface/50">
            <p className="text-sm text-text-muted">No solo hackers found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredHackers.map((hacker) => {
              const isInvited = invitedUserIds.includes(hacker.user_id);
              return (
                <Card key={hacker.user_id} title="" className="relative flex flex-col justify-between" accent>
                  <div className="space-y-4">
                    {/* Header: Name, Experience, Compatibility Ring */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-heading text-lg font-bold text-text-primary">
                          {hacker.full_name}
                        </h3>
                        <span className="inline-block mt-1.5 rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                          {hacker.experience_level}
                        </span>
                      </div>

                      {/* Compatibility Score Circle */}
                      <div className="relative flex items-center justify-center w-14 h-14">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="28"
                            cy="28"
                            r="24"
                            className="stroke-border fill-none"
                            strokeWidth="4"
                          />
                          <circle
                            cx="28"
                            cy="28"
                            r="24"
                            className="stroke-primary fill-none transition-all duration-500"
                            strokeWidth="4"
                            strokeDasharray={2 * Math.PI * 24}
                            strokeDashoffset={2 * Math.PI * 24 * (1 - hacker.compatibility_score / 100)}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute font-heading text-xs font-bold text-text-primary">
                          {hacker.compatibility_score}%
                        </span>
                      </div>
                    </div>

                    {/* Compatibility Rationale */}
                    <p className="text-xs italic text-text-muted border-l-2 border-primary/40 pl-3 py-0.5">
                      {hacker.compatibility_rationale}
                    </p>

                    {/* Skills Tags */}
                    <div className="space-y-1.5">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Skills</h4>
                      <div className="flex flex-wrap gap-1">
                        {hacker.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded bg-surface px-2 py-0.5 text-xs text-text-primary border border-border"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Interests Tags */}
                    {hacker.interests.length > 0 && (
                      <div className="space-y-1.5">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Interests</h4>
                        <div className="flex flex-wrap gap-1">
                          {hacker.interests.map((interest) => (
                            <span
                              key={interest}
                              className="rounded bg-primary/5 px-2 py-0.5 text-xs text-primary border border-primary/20"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-6 flex justify-end">
                    <Button
                      variant={isInvited ? "secondary" : "primary"}
                      disabled={!hasTeam || isInvited || inviteMutation.isPending}
                      onClick={() => handleInvite(hacker.user_id)}
                      className="w-full sm:w-auto"
                    >
                      {isInvited ? "Invited" : "Invite to Team"}
                    </Button>

                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
