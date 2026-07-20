import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { apiClient } from "../api/client";
import type { Team, TeamInvite, AvailableTeam, JoinRequest } from "../types/team";
import type { User } from "../types/user";


export default function TeamDashboard() {
  const queryClient = useQueryClient();
  const [teamName, setTeamName] = useState("");
  const [hackathonName, setHackathonName] = useState("TeamForge Hackathon");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [requestedTeamIds, setRequestedTeamIds] = useState<string[]>([]);

  // 1. Fetch current user
  const { data: currentUser } = useQuery<User>({
    queryKey: ["user", "me"],
    queryFn: async () => {
      const { data } = await apiClient.get<User>("/users/me");
      return data;
    },
  });

  // 2. Fetch my team (will return 404 if user has no team)
  const { data: myTeam, isLoading: teamLoading } = useQuery<Team>({
    queryKey: ["team", "me", hackathonName],
    queryFn: async () => {
      const { data } = await apiClient.get<Team>(`/teams/me?hackathon_name=${encodeURIComponent(hackathonName)}`);
      return data;
    },
    retry: false, // Don't retry since 404 is a valid "no team" state
  });


  // 3. Fetch incoming invites (only needed if user has no team)
  const hasTeam = !!myTeam;
  const { data: incomingInvites = [], isLoading: invitesLoading } = useQuery<TeamInvite[]>({
    queryKey: ["invites", "received"],
    queryFn: async () => {
      const { data } = await apiClient.get<TeamInvite[]>("/teams/invites");
      return data;
    },
    enabled: !hasTeam, // only query if they don't have a team
  });

  // 4. Fetch available teams
  const { data: availableTeams = [] } = useQuery<AvailableTeam[]>({
    queryKey: ["teams", "available", hackathonName],
    queryFn: async () => {
      const { data } = await apiClient.get<AvailableTeam[]>(`/teams/available?hackathon_name=${encodeURIComponent(hackathonName)}`);
      return data;
    },
    enabled: !hasTeam,
  });

  // 5. Fetch incoming join requests (only if leader)
  const isLeader = myTeam?.members?.some((m) => m.user_id === currentUser?.id && m.role === "leader");
  const { data: incomingRequests = [] } = useQuery<JoinRequest[]>({
    queryKey: ["requests", "incoming", hackathonName],
    queryFn: async () => {
      const { data } = await apiClient.get<JoinRequest[]>("/teams/requests/incoming");
      return data;
    },
    enabled: hasTeam && isLeader,
  });

  // 6. Create team mutation
  const createTeamMutation = useMutation({
    mutationFn: async (payload: { name: string; hackathon_name: string }) => {
      const { data } = await apiClient.post<Team>("/teams", payload);
      return data;
    },
    onSuccess: (newTeam) => {
      queryClient.setQueryData(["team", "me", hackathonName], newTeam);
      void queryClient.invalidateQueries({ queryKey: ["team", "me", hackathonName] });
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to create team.");
    },
  });

  // 7. Accept invite mutation
  const acceptInviteMutation = useMutation({
    mutationFn: async (inviteId: string) => {
      const { data } = await apiClient.post<Team>(`/teams/invites/${inviteId}/accept`);
      return data;
    },
    onSuccess: (joinedTeam) => {
      queryClient.setQueryData(["team", "me", hackathonName], joinedTeam);
      void queryClient.invalidateQueries({ queryKey: ["team", "me", hackathonName] });
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
      void queryClient.invalidateQueries({ queryKey: ["invites", "received"] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to accept invite.");
    },
  });

  // 8. Decline invite mutation
  const declineInviteMutation = useMutation({
    mutationFn: async (inviteId: string) => {
      const { data } = await apiClient.post(`/teams/invites/${inviteId}/decline`);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invites", "received"] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to decline invite.");
    },
  });

  // 9. Request to join team mutation
  const joinRequestMutation = useMutation({
    mutationFn: async (teamId: string) => {
      const { data } = await apiClient.post<JoinRequest>("/teams/requests", {
        team_id: teamId,
      });
      return data;
    },
    onSuccess: (newReq) => {
      setRequestedTeamIds((prev) => [...prev, newReq.team_id]);
      void queryClient.invalidateQueries({ queryKey: ["teams", "available", hackathonName] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to request joining team.");
    },
  });

  // 10. Confirm join request mutation
  const confirmRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { data } = await apiClient.post<Team>(`/teams/requests/${requestId}/confirm`);
      return data;
    },
    onSuccess: (updatedTeam) => {
      queryClient.setQueryData(["team", "me", hackathonName], updatedTeam);
      void queryClient.invalidateQueries({ queryKey: ["team", "me", hackathonName] });
      void queryClient.invalidateQueries({ queryKey: ["requests", "incoming", hackathonName] });
      void queryClient.invalidateQueries({ queryKey: ["user", "me"] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to confirm request.");
    },
  });

  // 11. Decline join request mutation
  const declineRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { data } = await apiClient.post<JoinRequest>(`/teams/requests/${requestId}/decline`);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["requests", "incoming", hackathonName] });
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.detail || "Failed to decline request.");
    },
  });

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!teamName.trim()) {
      setErrorMessage("Please enter a team name.");
      return;
    }
    await createTeamMutation.mutateAsync({
      name: teamName,
      hackathon_name: hackathonName,
    });
  };

  if (teamLoading || (invitesLoading && !hasTeam)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-text-primary">
        <p className="font-body text-sm text-text-muted">Loading team state...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <header>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-text-primary">
            Team Workspace
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your hackathon team and collaborate with other developers.
          </p>
        </header>

        {errorMessage && (
          <div className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-center text-sm text-danger">
            {errorMessage}
          </div>
        )}

        {hasTeam ? (
          /* IN A TEAM VIEW */
          <div className="grid gap-6 md:grid-cols-3">
            {/* Team details */}
            <div className="md:col-span-2 space-y-6">
              <Card title="Team Profile" accent>
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Team Name</span>
                    <h2 className="font-heading text-2xl font-extrabold text-text-primary mt-0.5">{myTeam.name}</h2>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Hackathon</span>
                    <p className="text-sm text-text-primary mt-0.5">{myTeam.hackathon_name}</p>
                  </div>
                </div>
              </Card>

              {/* Members List */}
              <Card title={`Team Members (${myTeam.members.length})`} accent>
                <div className="divide-y divide-border">
                  {myTeam.members.map((member) => (
                    <div key={member.user_id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{member.full_name}</p>
                        <p className="text-xs text-text-muted">User ID: {member.user_id}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          member.role === "leader"
                            ? "bg-primary/20 text-primary border border-primary/30"
                            : "bg-surface text-text-muted border border-border"
                        }`}
                      >
                        {member.role === "leader" ? "Team Leader" : "Member"}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              {isLeader && (
                <Card title={`Pending Join Requests (${incomingRequests.length})`} accent>
                  {incomingRequests.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 text-center text-text-muted">
                      <p className="text-sm">No pending join requests.</p>
                      <p className="text-xs mt-1 text-text-muted/80">Solo hackers' applications will show up here.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {incomingRequests.map((req) => (
                        <div key={req.id} className="py-4 first:pt-0 last:pb-0 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              <div>
                                <h4 className="text-sm font-bold text-text-primary">{req.user_name}</h4>
                                <span className="inline-block mt-1 rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                                  {req.user_experience || "Intermediate"}
                                </span>
                              </div>
                              
                              {req.user_bio && (
                                <p className="text-xs text-text-muted italic bg-surface/50 border border-border/40 p-2 rounded-lg">
                                  "{req.user_bio}"
                                </p>
                              )}

                              {req.user_skills && req.user_skills.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {req.user_skills.map((skill) => (
                                    <span key={skill} className="rounded bg-primary/5 px-2 py-0.5 text-[10px] text-primary border border-primary/10">
                                      {skill}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            
                            <div className="flex gap-2 sm:self-center">
                              <Button
                                variant="primary"
                                disabled={confirmRequestMutation.isPending}
                                onClick={() => confirmRequestMutation.mutate(req.id)}
                                className="text-xs px-3 py-1"
                              >
                                Confirm
                              </Button>
                              <Button
                                variant="secondary"
                                disabled={declineRequestMutation.isPending}
                                onClick={() => declineRequestMutation.mutate(req.id)}
                                className="text-xs px-3 py-1"
                              >
                                Decline
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}
            </div>

            {/* Quick Actions */}
            <div className="space-y-6">
              <Card title="Workspace Tools" accent>
                <div className="space-y-3">
                  <Link to="/team-find" className="block w-full">
                    <Button variant="primary" className="w-full">
                      Find Teammates
                    </Button>
                  </Link>
                  <p className="text-xs text-text-muted text-center">
                    Look for complementary solo hackers and send them an invite.
                  </p>
                </div>
              </Card>

              <Card title="Your Joined Hackathons" accent>
                <div className="space-y-3">
                  {currentUser?.teams && currentUser.teams.length > 0 ? (
                    currentUser.teams.map((t) => (
                      <div key={t.id} className="border-b border-border/50 pb-2 last:border-b-0 last:pb-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          {t.hackathon_name}
                        </span>
                        <h4 className="text-sm font-semibold text-text-primary mt-0.5">{t.name}</h4>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-text-muted italic">You haven't joined any hackathons yet.</p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        ) : (
          /* NO TEAM VIEW */
          <div className="grid gap-6 md:grid-cols-3 md:col-span-3">
            {/* Create Team Form */}
            <Card title="Create a Team" accent>
              <form onSubmit={handleCreateTeam} className="space-y-4">
                <div>
                  <label htmlFor="teamName" className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Team Name
                  </label>
                  <input
                    id="teamName"
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Lambda Force"
                    className="mt-1.5 block w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label htmlFor="hackathonName" className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Hackathon Name
                  </label>
                  <input
                    id="hackathonName"
                    type="text"
                    value={hackathonName}
                    onChange={(e) => setHackathonName(e.target.value)}
                    placeholder="e.g. TeamForge Hackathon"
                    className="mt-1.5 block w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="pt-2">
                  <Button type="submit" variant="primary" className="w-full" disabled={createTeamMutation.isPending}>
                    {createTeamMutation.isPending ? "Creating Team..." : "Create Team"}
                  </Button>
                </div>
              </form>
            </Card>

            {/* Available Teams Card */}
            <Card title={`Available Teams (${availableTeams.length})`} accent>
              {availableTeams.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-text-muted">
                  <p className="text-sm">No teams formed yet for this hackathon.</p>
                  <p className="text-xs mt-1 text-text-muted/80">Be the first to create one!</p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {availableTeams.map((team) => {
                    const isRequested = requestedTeamIds.includes(team.id);
                    return (
                      <div key={team.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div>
                          <h4 className="text-sm font-bold text-text-primary">{team.name}</h4>
                          <div className="flex flex-col gap-0.5 mt-1">
                            <span className="text-[10px] text-text-muted">Leader: {team.leader_name || "Unknown"}</span>
                            <span className="inline-flex items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary w-fit mt-0.5">
                              {team.member_count} {team.member_count === 1 ? "member" : "members"}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant={isRequested ? "secondary" : "primary"}
                          disabled={isRequested || joinRequestMutation.isPending}
                          onClick={() => joinRequestMutation.mutate(team.id)}
                          className="px-3 py-1.5 text-xs"
                        >
                          {isRequested ? "Requested" : "Join"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <div className="space-y-6">
              {/* Incoming Invites */}
              <Card title={`Pending Invitations (${incomingInvites.length})`} accent>
                {incomingInvites.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-text-muted">
                    <p className="text-sm">You don't have any pending invites.</p>
                    <p className="text-xs mt-1 text-text-muted/80">Other teams' invitations will show up here.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {incomingInvites.map((invite) => (
                      <div key={invite.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-sm font-bold text-text-primary">
                              {invite.team_name || "Unknown Team"}
                            </h4>
                            <p className="text-xs text-text-muted mt-0.5">Invited you to join their crew.</p>
                          </div>
                        </div>
                        <div className="flex gap-2.5">
                          <Button
                            variant="primary"
                            className="flex-1"
                            disabled={acceptInviteMutation.isPending}
                            onClick={() => acceptInviteMutation.mutate(invite.id)}
                          >
                            Accept
                          </Button>
                          <Button
                            variant="secondary"
                            className="flex-1"
                            disabled={declineInviteMutation.isPending}
                            onClick={() => declineInviteMutation.mutate(invite.id)}
                          >
                            Decline
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Joined Hackathons Summary Card */}
              <Card title="Your Joined Hackathons" accent>
                <div className="space-y-3">
                  {currentUser?.teams && currentUser.teams.length > 0 ? (
                    currentUser.teams.map((t) => (
                      <div key={t.id} className="border-b border-border/50 pb-2 last:border-b-0 last:pb-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          {t.hackathon_name}
                        </span>
                        <h4 className="text-sm font-semibold text-text-primary mt-0.5">{t.name}</h4>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-text-muted italic">You haven't joined any hackathons yet.</p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
