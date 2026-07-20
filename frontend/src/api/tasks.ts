import { apiClient } from "./client";
import type { Task, TaskStatus } from "../types/task";

export async function getTasks(): Promise<Task[]> {
  return (await apiClient.get<Task[]>("/tasks")).data;
}

export async function generateTasks(): Promise<Task[]> {
  return (await apiClient.post<Task[]>("/tasks/generate")).data;
}

export async function updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task> {
  return (await apiClient.patch<Task>(`/tasks/${taskId}`, { status })).data;
}
