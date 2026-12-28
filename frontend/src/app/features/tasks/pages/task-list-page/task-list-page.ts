import { Component, inject } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TaskForm } from '../../components/task-form/task-form';

@Component({
  imports: [MatBottomSheetModule],
  selector: 'app-task-list-page',
  styleUrl: './task-list-page.scss',
  templateUrl: './task-list-page.html',
})
export class TaskListPage {
  private readonly bottomSheet = inject(MatBottomSheet);

  openCreateTask(): void {
    this.bottomSheet.open(TaskForm, {
      ariaLabel: 'Crear tarea',
      panelClass: 'app-bottom-sheet',
      autoFocus: 'dialog',
    });
  }
}
