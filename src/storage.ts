import type { Meeting } from "./types";

const KEY = "meeting-assistant:v1";

function safeParse(raw: string | null): Meeting[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return [];
    return data as Meeting[];
  } catch {
    return [];
  }
}

export function loadMeetings(): Meeting[] {
  return safeParse(localStorage.getItem(KEY));
}

export function saveMeetings(meetings: Meeting[]): void {
  localStorage.setItem(KEY, JSON.stringify(meetings));
}
