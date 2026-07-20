import { apiClient } from "./client";
import type { PitchDocument } from "../types/pitch";

export const getPitch = async () => (await apiClient.get<PitchDocument>("/pitch")).data;
export const generatePitch = async () => (await apiClient.post<PitchDocument>("/pitch/generate")).data;
export const regenerateSlide = async (index: number, instruction: string) => (await apiClient.patch<PitchDocument>(`/pitch/slides/${index}`, { instruction })).data;
