import { Component, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { environment } from '../../../../../environments/environment';
import { TaskForm } from '../../components/task-form/task-form';
import { Task } from '../../models/task-model';
import { TaskCard } from '../../components/task-card/task-card';
import { TaskDetail } from '../../components/task-detail/task-detail';
import { SwitchButton } from '../../../../shared/components/switch-button/switch-button';
import { MatSelectModule } from '@angular/material/select';

type TaskPlanningFilter = 'ALL' | 'SCHEDULED' | 'UNSCHEDULED';
type TaskStatusFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';

@Component({
  imports: [MatBottomSheetModule, MatSelectModule, TaskCard, SwitchButton],
  selector: 'app-task-list-page',
  styleUrl: './task-list-page.scss',
  templateUrl: './task-list-page.html',
})
export class TaskListPage {
  private readonly bottomSheet = inject(MatBottomSheet);

  readonly showArchived = signal(false);
  readonly planningFilter = signal<TaskPlanningFilter>('ALL');
  readonly statusFilter = signal<TaskStatusFilter>('ACTIVE');

  readonly tasks = httpResource<Task[]>(
    () => `${environment.apiUrl}/tasks${this.showArchived() ? '?archived=true' : ''}`,
  );

  readonly filteredTasks = computed(() => {
    const planning = this.planningFilter();
    const status = this.statusFilter();

    if (!this.tasks.hasValue()) {
      return [];
    }

    return this.tasks.value().filter((task) => {
      const matchesPlanning =
        planning === 'ALL' ||
        (planning === 'SCHEDULED' && task.dueDate !== null) ||
        (planning === 'UNSCHEDULED' && task.dueDate === null);

      const matchesStatus =
        this.showArchived() ||
        status === 'ALL' ||
        task.status === status ||
        (status === 'ACTIVE' && task.status === 'TO_RESCHEDULE');

      return matchesPlanning && matchesStatus;
    });
  });

  setStatusFilter(value: string): void {
    if (value === 'ALL' || value === 'ACTIVE' || value === 'COMPLETED') {
      this.statusFilter.set(value);
    }
  }

  clearFilters(): void {
    this.planningFilter.set('ALL');

    if (!this.showArchived()) {
      this.statusFilter.set('ALL');
    }
  }

  openCreateTask(): void {
    const sheetRef = this.bottomSheet.open<TaskForm, void, Task>(TaskForm, {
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
}
