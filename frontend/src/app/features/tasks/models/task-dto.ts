import { TaskType } from './task-model';

export interface CreateChecklistItemDto {
  title: string;
}

export interface CreateTaskDto {
  title: string;
  type: TaskType;
  notes?: string | null;
  tagId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  checklistItems?: CreateChecklistItemDto[];
}

export interface UpdateTaskDto {
  title?: string;
  notes?: string | null;
  tagId?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  checklistItems?: {
    id?: string;
    title: string;
  }[];
}
