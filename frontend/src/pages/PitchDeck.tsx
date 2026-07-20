import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { generatePitch, getPitch, regenerateSlide } from "../api/pitch";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import type { Project } from "../types/project";
import type { PitchDocument } from "../types/pitch";

export default function PitchDeck() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [instruction, setInstruction] = useState("");
  const projectQuery = useQuery<Project>({ queryKey: ["project", "me"], queryFn: async () => (await apiClient.get<Project>("/projects/me")).data, retry: false });
  const pitchQuery = useQuery<PitchDocument>({ queryKey: ["pitch"], queryFn: getPitch, retry: false });
  const generateMutation = useMutation({ mutationFn: generatePitch, onSuccess: (pitch) => queryClient.setQueryData(["pitch"], pitch) });
  const slideMutation = useMutation({ mutationFn: ({ index, text }: { index: number; text: string }) => regenerateSlide(index, text), onSuccess: (pitch) => queryClient.setQueryData(["pitch"], pitch) });
  const project = projectQuery.data;
  const pitch = pitchQuery.data;
  const error = projectQuery.error || (pitchQuery.error && (pitchQuery.error as any)?.response?.status !== 404 ? pitchQuery.error : null) || generateMutation.error || slideMutation.error;
  const message = (error as any)?.response?.data?.detail || (error ? "Unable to prepare the pitch. Please try again." : null);
  if (projectQuery.isLoading || pitchQuery.isLoading) return <div className="flex min-h-screen items-center justify-center"><p className="text-sm text-text-muted">Loading pitch workspace...</p></div>;
  if (!project || !project.is_approved) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><Card title="Architecture approval required" accent><p className="text-sm text-text-muted">Approve your architecture before generating a pitch.</p><Button className="mt-5" onClick={() => navigate("/project/architecture")}>Review Architecture</Button></Card></div>;
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-500">AI pitch coach</p><h1 className="mt-1 font-heading text-3xl font-bold text-text-primary">Pitch & submission</h1><p className="mt-2 text-sm text-text-muted">Create a fact-based Devpost write-up and presentation outline for {project.name}.</p></div><div className="flex gap-3"><Button variant="secondary" onClick={() => window.print()} disabled={!pitch}>Export / Save PDF</Button><Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>{generateMutation.isPending ? "Generating..." : pitch ? "Regenerate Pitch" : "Generate Pitch"}</Button></div></header>{message && <div className="mb-6 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">{message}</div>}{!pitch ? <Card title="Your pitch is ready to create" accent><p className="text-sm text-text-muted">TeamForge will use your approved architecture and current task status. It will not add unsupported claims.</p></Card> : <div className="space-y-8"><section className="print:hidden"><label className="text-sm font-medium text-text-primary">Slide revision direction<input value={instruction} onChange={(event) => setInstruction(event.target.value)} placeholder="e.g. Make it more technical for judges" className="mt-2 block w-full rounded-xl border border-border bg-background px-4 py-3 text-sm" /></label><p className="mt-2 text-xs text-text-muted">Enter a direction, then use “Regenerate this slide” on the slide you want to revise.</p></section><section><h2 className="mb-4 font-heading text-xl font-bold text-text-primary">Slide deck outline</h2><div className="grid gap-5 md:grid-cols-2">{pitch.deck_json.slides.map((slide, index) => <div key={`${slide.title}-${index}`} className="break-inside-avoid rounded-2xl border-l-4 border-l-amber-500 border border-border bg-surface p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-widest text-amber-500">Slide {index + 1}</p><h3 className="mt-2 font-heading text-xl font-bold text-text-primary">{slide.title}</h3><ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-text-muted">{slide.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul><Button className="print:hidden mt-5" variant="secondary" disabled={!instruction.trim() || slideMutation.isPending} onClick={() => slideMutation.mutate({ index, text: instruction })}>{slideMutation.isPending ? "Revising..." : "Regenerate this slide"}</Button></div>)}</div></section><section className="break-before-page"><h2 className="mb-4 font-heading text-xl font-bold text-text-primary">Devpost write-up</h2><pre className="whitespace-pre-wrap rounded-2xl border border-border bg-surface p-6 font-body text-sm leading-relaxed text-text-primary">{pitch.devpost_markdown}</pre></section></div>}</div>;
}
