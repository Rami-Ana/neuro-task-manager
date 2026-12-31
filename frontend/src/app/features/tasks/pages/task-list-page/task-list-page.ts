import { Component, computed, inject, signal } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TaskForm, type TaskFormData } from '../../components/task-form/task-form';
import { Task } from '../../models/task-model';
import { TaskCard } from '../../components/task-card/task-card';
import { TaskDetail } from '../../components/task-detail/task-detail';
import { SwitchButton } from '../../../../shared/components/switch-button/switch-button';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom, type Observable } from 'rxjs';
import { Api } from '../../../../core/services/api';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import {
  ConfirmDialog,
  ConfirmDialogData,
  CONFIRM_DIALOG_CONFIG,
} from '../../../../shared/components/confirm-dialog/confirm-dialog';

type TaskPlanningFilter = 'ALL' | 'SCHEDULED' | 'UNSCHEDULED';
type TaskStatusFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

@Component({
  imports: [MatBottomSheetModule, MatSelectModule, MatDialogModule, TaskCard, SwitchButton],
  selector: 'app-task-list-page',
  styleUrl: './task-list-page.scss',
  templateUrl: './task-list-page.html',
})
export class TaskListPage {
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly api = inject(Api);
  private readonly dialog = inject(MatDialog);

  readonly actionPending = signal(false);
  readonly actionError = signal('');

  readonly showArchived = signal(false);
  readonly planningFilter = signal<TaskPlanningFilter>('ALL');
  readonly statusFilter = signal<TaskStatusFilter>('ACTIVE');
  readonly selectedTagIds = signal<string[]>([]);

  readonly tasks = this.api.getTasksResource(this.showArchived);
  readonly tags = this.api.getTagsResource();

  readonly tagsById = computed(
    () => new Map((this.tags.hasValue() ? this.tags.value() : []).map((tag) => [tag.id, tag])),
  );

  readonly filteredTasks = computed(() => {
    const planning = this.planningFilter();
    const status = this.statusFilter();
    const selectedTags = this.selectedTagIds();

    if (!this.tasks.hasValue()) {
      return [];
    }

    return this.tasks
      .value()
      .filter((task) => {
        const matchesPlanning =
          planning === 'ALL' ||
          (planning === 'SCHEDULED' && task.dueDate !== null) ||
          (planning === 'UNSCHEDULED' && task.dueDate === null);

        const matchesStatus =
          this.showArchived() ||
          status === 'ALL' ||
          task.status === status ||
          (status === 'ACTIVE' && task.status === 'TO_RESCHEDULE');

        const matchesTags =
          selectedTags.length === 0 || (task.tagId !== null && selectedTags.includes(task.tagId));

        return matchesPlanning && matchesStatus && matchesTags;
      })
      .sort((a, b) => {
        const compareCreatedAt = Date.parse(b.createdAt) - Date.parse(a.createdAt);

        if (planning === 'SCHEDULED' && a.dueDate && b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate) || compareCreatedAt;
        }

        return compareCreatedAt;
      });
  });

  toggleTagFilter(tagId: string): void {
    this.selectedTagIds.update((ids) =>
      ids.includes(tagId) ? ids.filter((id) => id !== tagId) : [...ids, tagId],
    );
  }

  setStatusFilter(value: string): void {
    if (value === 'ALL' || value === 'ACTIVE' || value === 'COMPLETED') {
      this.statusFilter.set(value);
    }
  }

  clearFilters(): void {
    this.planningFilter.set('ALL');
    this.selectedTagIds.set([]);

    if (!this.showArchived()) {
      this.statusFilter.set('ALL');
    }
  }

  openCreateTask(): void {
    const sheetRef = this.bottomSheet.open<TaskForm, TaskFormData, Task>(TaskForm, {
      data: {
        task: null,
        tags: this.tags.hasValue() ? this.tags.value() : null,
      },
      ariaLabel: 'Crear tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((task) => {
      if (task) {
        this.tasks.reload();
      }
    });
  }

  openTaskDetail(task: Task): void {
    this.bottomSheet.open(TaskDetail, {
      data: task,
      ariaLabel: 'Detalle de tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  }

  openEditTask(task: Task): void {
    const sheetRef = this.bottomSheet.open<TaskForm, TaskFormData, Task>(TaskForm, {
      data: {
        task,
        tags: this.tags.hasValue() ? this.tags.value() : null,
      },
      ariaLabel: 'Editar tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });

    sheetRef.afterDismissed().subscribe((updatedTask) => {
      if (updatedTask) {
        this.tasks.reload();
      }
    });
  }

  async changeArchiveState(task: Task, archived: boolean): Promise<void> {
    if (this.actionPending()) {
      return;
    }

    if (archived) {
      const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        ...CONFIRM_DIALOG_CONFIG,
        data: {
          title: '¿Quieres poner la tarea en pausa?',
          message: 'No todo tiene que hacerse ahora.\nPodrás retomar esta tarea cuando quieras.',
          confirmLabel: 'Pausar',
        },
      });

      const confirmed = await firstValueFrom(dialogRef.afterClosed());

      if (!confirmed) {
        return;
      }
    }

    await this.runTaskAction(
      () => (archived ? this.api.archiveTask(task.id) : this.api.resumeTask(task.id)),
      archived
        ? 'No hemos podido poner la tarea en pausa. Inténtalo de nuevo.'
        : 'No hemos podido retomar la tarea. Inténtalo de nuevo.',
    );
  }

  changeCompletionState(task: Task): Promise<void> {
    const completed = task.status === 'COMPLETED';

    return this.runTaskAction(
      () => (completed ? this.api.reopenTask(task.id) : this.api.completeTask(task.id)),
      completed
        ? 'No hemos podido deshacer la tarea. Inténtalo de nuevo.'
        : 'No hemos podido completar la tarea. Inténtalo de nuevo.',
      'update',
    );
  }

  changeChecklistItemState(task: Task, itemId: string, isDone: boolean): Promise<void> {
    return this.runTaskAction(
      () => this.api.setChecklistItemDone(task.id, itemId, isDone),
      'No hemos podido actualizar el ítem. Inténtalo de nuevo.',
      'update',
    );
  }

  private async runTaskAction(
    request: () => Observable<Task>,
    errorMessage: string,
    refreshMode: 'reload' | 'update' = 'reload',
  ): Promise<void> {
    if (this.actionPending()) {
      return;
    }

    this.actionError.set('');
    this.actionPending.set(true);

    try {
      const updatedTask = await firstValueFrom(request());

      if (refreshMode === 'update') {
        this.tasks.update((tasks) =>
          tasks?.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
        );
      } else {
        this.tasks.reload();
      }
    } catch {
      this.actionError.set(errorMessage);
    } finally {
      this.actionPending.set(false);
    }
  }
}
