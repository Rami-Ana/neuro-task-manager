import { ChecklistItem } from './checklist-item-model';

export type TaskType = 'SIMPLE' | 'CHECKLIST';

export type TaskStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED' | 'TO_RESCHEDULE';

export interface Task {
  id: string;
  userId: string;
  tagId: string | null;
  title: string;
  notes: string | null;
  type: TaskType;
  dueDate: string | null;
  dueTime: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  status: TaskStatus;
  checklistItems: ChecklistItem[];
}
