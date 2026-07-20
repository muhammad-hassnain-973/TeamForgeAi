import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { generateTasks, getTasks, updateTaskStatus } from "../api/tasks";
import { apiClient } from "../api/client";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import type { Project } from "../types/project";
import type { Task, TaskStatus } from "../types/task";

const columns: { status: TaskStatus; title: string; empty: string }[] = [
  { status: "todo", title: "To Do", empty: "Generated tasks will appear here." },
  { status: "in_progress", title: "In Progress", empty: "Move a task here when work starts." },
  { status: "done", title: "Done", empty: "Completed work will appear here." },
];

function TaskCard({ task, onMove }: { task: Task; onMove: (status: TaskStatus) => void }) {
  const nextStatus: Record<TaskStatus, { label: string; status: TaskStatus } | null> = { todo: { label: "Start", status: "in_progress" }, in_progress: { label: "Complete", status: "done" }, done: null };
  const next = nextStatus[task.status];
  return <div draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)} className="cursor-grab rounded-xl border border-border bg-surface p-4 shadow-sm active:cursor-grabbing"><div className="flex items-start justify-between gap-3"><h3 className="font-heading text-sm font-semibold text-text-primary">{task.title}</h3><span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${task.priority === "high" ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary"}`}>{task.priority}</span></div><p className="mt-2 text-xs leading-relaxed text-text-muted">{task.description}</p><div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-text-muted"><span>{task.estimated_hours}h estimate</span>{task.suggested_skill && <span className="rounded bg-background px-2 py-1 text-primary">{task.suggested_skill}</span>}</div>{next && <Button variant="secondary" className="mt-4 w-full text-xs" onClick={() => onMove(next.status)}>{next.label}</Button>}</div>;
}

export default function TaskBoard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const projectQuery = useQuery<Project>({ queryKey: ["project", "me"], queryFn: async () => (await apiClient.get<Project>("/projects/me")).data, retry: false });
  const tasksQuery = useQuery<Task[]>({ queryKey: ["tasks"], queryFn: getTasks, retry: false, refetchInterval: 5000 });
  const generateMutation = useMutation({ mutationFn: generateTasks, onSuccess: (tasks) => queryClient.setQueryData(["tasks"], tasks) });
  const statusMutation = useMutation({ mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) => updateTaskStatus(taskId, status), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["tasks"] }) });
  const error = projectQuery.error || tasksQuery.error || generateMutation.error || statusMutation.error;
  const errorMessage = (error as any)?.response?.data?.detail || (error ? "Unable to update the task board. Please try again." : null);
  const project = projectQuery.data;
  const tasks = tasksQuery.data || [];
  if (projectQuery.isLoading || tasksQuery.isLoading) return <div className="flex min-h-screen items-center justify-center"><p className="text-sm text-text-muted">Loading task board...</p></div>;
  if (!project || !project.is_approved) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><Card title="Architecture approval required" accent><p className="text-sm text-text-muted">Approve your architecture before generating the task breakdown.</p><Button className="mt-5" onClick={() => navigate("/project/architecture")}>Review Architecture</Button></Card></div>;
  return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-500">AI-generated task breakdown</p><h1 className="mt-1 font-heading text-3xl font-bold text-text-primary">Project task board</h1><p className="mt-2 text-sm text-text-muted">{project.name} · Drag cards between columns; polls for updates every 5 seconds.</p></div><Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>{generateMutation.isPending ? "Generating tasks..." : tasks.length ? "Regenerate Tasks" : "Generate Tasks"}</Button></header>{errorMessage && <div className="mb-6 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">{errorMessage}</div>}<div className="grid gap-5 lg:grid-cols-3">{columns.map((column) => { const columnTasks = tasks.filter((task) => task.status === column.status); return <section key={column.status} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); statusMutation.mutate({ taskId: event.dataTransfer.getData("text/plain"), status: column.status }); }} className="min-h-48 rounded-2xl border border-border bg-background/50 p-4"><div className="mb-4 flex items-center justify-between"><h2 className="font-heading font-semibold text-text-primary">{column.title}</h2><span className="rounded-full bg-surface px-2 py-0.5 text-xs text-text-muted">{columnTasks.length}</span></div><div className="space-y-3">{columnTasks.length ? columnTasks.map((task) => <TaskCard key={task.id} task={task} onMove={(status) => statusMutation.mutate({ taskId: task.id, status })} />) : <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-text-muted">{column.empty}</p>}</div></section>; })}</div></div>;
}
