import { Component, inject } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';

import { environment } from '../../../../../environments/environment';
import { TaskForm } from '../../components/task-form/task-form';
import { Task } from '../../models/task-model';

@Component({
  imports: [MatBottomSheetModule],
  selector: 'app-task-list-page',
  styleUrl: './task-list-page.scss',
  templateUrl: './task-list-page.html',
})
export class TaskListPage {
  private readonly bottomSheet = inject(MatBottomSheet);

  readonly tasks = httpResource<Task[]>(() => `${environment.apiUrl}/tasks`);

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
}
