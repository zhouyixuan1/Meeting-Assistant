export const ROLE_OPTIONS = [
  "主持人",
  "汇报人",
  "记录人",
  "决策人",
  "参会人",
  "知会人",
] as const;

export type Role = (typeof ROLE_OPTIONS)[number];

export interface Participant {
  id: string;
  name: string;
  roles: Role[];
}

export interface MaterialItem {
  id: string;
  title: string;
  url: string;
}

export interface TodoItem {
  id: string;
  text: string;
  assignee: string;
  dueDate: string;
  done: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  link: string;
  participants: Participant[];
  agenda: string;
  materials: MaterialItem[];
  questions: string;
  rawNotes: string;
  discussion: string;
  decisions: string;
  risks: string;
  nextMeeting: string;
  todos: TodoItem[];
}

export type MeetingDraft = Omit<Meeting, "id">;
